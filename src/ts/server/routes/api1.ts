import { Router } from 'express';
import { isArray, noop } from 'lodash';
import { findAllCharacters, findAllVisibleAuths, IAccount, Account } from '../db';
import { offline, hash, handleJSON, limit, notFound } from '../requestUtils';
import { createGetAccountData } from '../api/account';
import { Settings, ServerConfig } from '../../common/adminInterfaces';
import { includes } from '../../common/utils';
import { AccountData } from '../../common/interfaces';
import { parseLanguage } from '../playerUtils';
import { DefinedLocalization } from '../../common/localization';
import { createReporter } from '../reporter';
import * as fs from 'fs';
import { pathTo } from '../paths';

const source = DefinedLocalization.define({
	default: [
		`Warning! You are using an unauthorized app!`,
		`This app cannot be trusted, may track your activity,`,
		`have malicious code, and show you unwanted advertisements`,
		`that prevent you from playing comfortably.`,
		`Access to the game using this app is restricted.`,
		`Please use your browser instead.`,
	].join('\n'),
	ru: [
		`Вы используете постороннее приложение для игры!`,
		`Данному приложению нельзя доверять,`,
		`оно может отслеживать ваши действия, а также`,
		`может показывать нежелательную рекламу.`,
		`Вход в игру через данное приложение заблокирован.`,
		`Пожалуйста, используйте браузер.`,
	].join('\n'),
});


const blockApps: string[] = [
	'ru.etysoft.ponytown', //  "3.1v" app version
	'ru.etysoft.ponytownre', // "3.4v" app version
	'com.my.ponytownserser', // misspelled
	'io.cdjiefptservers',
	'ru.vare.ponytownworlds',
];
const showAlertOnApps: string[] = [
	'ru.etysoft.ponytown', //  "3.1v" app version
	'ru.etysoft.ponytownre', // "3.4v" app version
	'com.my.ponytownserser', // misspelled
	'io.cdjiefptservers',
	'ru.vare.ponytownworlds',
];
const alreadyReportedStrings = new Set<string>();

const MAX_CONCURRENT_REQUESTS = 100;
let requests = 0;

export default function (server: ServerConfig, settings: Settings) {
	const app = Router();

	const getAccountData = createGetAccountData(findAllCharacters, findAllVisibleAuths);

	async function handleAccountRequest(account: IAccount, userAgent?: string, browserId?: string) {
		if (requests < MAX_CONCURRENT_REQUESTS) {
			requests++;

			try {
				const lastUserAgent = userAgent || account.lastUserAgent;
				const lastBrowserId = browserId || account.lastBrowserId;

				if ((lastUserAgent && account.lastUserAgent !== lastUserAgent) ||
					(lastBrowserId && account.lastBrowserId !== lastBrowserId)) {
					account.lastUserAgent = lastUserAgent;
					account.lastBrowserId = lastBrowserId;
					Account.updateOne({ _id: account._id }, { lastUserAgent, lastBrowserId }, noop);
				}

				return await getAccountData(account);
			} finally {
				requests--;
			}
		} else {
			return { limit: true };
		}
	}

	app.post('/account', offline(settings), hash, (req, res) => {
		req.session!.touch();

		let account = req.user as IAccount | undefined;
		const browserId = req.get('Api-Bid');
		const userAgent = req.get('User-Agent') || '';
		const requestedWith = req.get('X-Requested-With');
		const isWebViewUserAgent = /Chrome\/\d+\.0\.0\.0 Mobile|; wv\)/.test(userAgent);
		const isWebView = requestedWith || isWebViewUserAgent;

		if (settings.reportSuspiciousApps) {
			if (requestedWith) {
				if (!alreadyReportedStrings.has(requestedWith)) {
					alreadyReportedStrings.add(requestedWith);
					const reporter = createReporter(server, account?.id, undefined, undefined);
					reporter.warn('Suspicious app', `Suspicious X-Requested-With header: ${requestedWith}`);
				}
			} else if (!/mozilla/i.test(userAgent)) {
				if (userAgent && alreadyReportedStrings.has(userAgent))
					return;

				const reporter = createReporter(server, account?.id, undefined, undefined);
				// Every browser app should contain mozilla in their user agent if it doesn't it probably isn't browser
				const headers = Object.entries(req.headers);
				const headersString = headers
										.map(([headerName, headerValue]) => `${headerName}: ${headerValue && isArray(headerValue) ? headerValue.join('\n') : headerValue}`)
										.join('\n');
				if (userAgent) {
					alreadyReportedStrings.add(userAgent);
					reporter.warn('Suspicious app', `Suspicious user-agent: ${userAgent}\nHeaders dump:\n${headersString}`, false);
				} else {
					reporter.warn('Suspicious app', `Missing user agent:\nHeaders dump:\n${headersString}`, false);
				}
			}
		}
		if (alreadyReportedStrings.size > 1000 || !settings.reportSuspiciousApps) {
			alreadyReportedStrings.clear();
		}

		if (!account || (settings.blockWebView && isWebView && includes(blockApps, requestedWith))) {
			handleJSON(server, req, res, null);
		} else if (includes(showAlertOnApps, requestedWith) || !userAgent || /^[0-9]+connection$/.test(userAgent) || userAgent === 'random' ) {
			handleAccountRequest(account, userAgent, browserId).then(accountData => {
				if ((accountData as { limit: boolean }).limit !== undefined) {
					handleJSON(server, req, res, accountData);
				} else {
				const data = accountData as AccountData;
				const language = parseLanguage({headers: {'accept-language': req.header('accept-language')}});
					const definedLocalization = new DefinedLocalization({ language, country: 'US' });
					data.warningAlert = definedLocalization.get(source);
				}
				handleJSON(server, req, res, accountData);
			});
		} else {
			handleJSON(server, req, res, handleAccountRequest(account, userAgent, browserId));
		}
	});
	const changelog = createChangelogs();
	app.post('/changelog', offline(settings), limit(60, 5 * 60), async (req, res, next) => {
		const lang = req.query.lang || 'default';
		const fallback = !!req.query.fallback;
		try {
			if (lang.length > 50) throw new Error('Lang to long to query');

			const changelogData = await changelog(lang, fallback);
			handleJSON(server, req, res, changelogData);
		} catch (error) {
			return notFound(req, res, next);
		}
	});

	return app;
}

function createChangelogs() {
	const changelogsDir = pathTo('src', 'ts', 'generated', 'changelog');
	const map = new Map<string, string>();
	const availableChangelogs = fs.readdirSync(changelogsDir);

	for (const file of availableChangelogs) {
		if (file.endsWith('.json')) {
			const lastDotJson = file.lastIndexOf('.json');
			const lang = file.slice(0, lastDotJson);
			map.set(lang.toLowerCase(), pathTo('src', 'ts', 'generated', 'changelog', file));
		}
	}

	return async (lang: string, fallbackToDefault: boolean) => {
		return new Promise((resolve, reject) => {
			lang = lang.toLowerCase();
			let key: string | undefined;
			if (lang === 'en' || lang === 'en-us') {
				key = 'default';
			} else {
				const possible = [lang, lang.split('-')[0]];
				for (const l of possible) {
					if (map.has(l)) {
						key = l;
						break;
					}
				}
			}
			if (!key && fallbackToDefault) {
				key = 'default';
			}
			if (!key || !map.has(key)) {
				return reject(new Error('Changelog does not exist!'));
			}
			fs.readFile(map.get(key)!, {encoding: 'utf8'}, (err, data) => {
				if (err) {
					reject(err);
				} else {
					try {
						const jsoninifed = JSON.parse(data);
						resolve(jsoninifed);
					} catch (error) {
						reject(error);
					}
				}
			});
		});
	};
}
