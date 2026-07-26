import { Router, Request } from 'express';
import { logger } from '../logger';
import { Account, findAllCharacters, findAllVisibleAuths } from '../db';
import { offline, hash, handleJSON, limit, notFound } from '../requestUtils';
import { createEntityMapper, createGetAccountData } from '../api/account';
import { includes } from '../../common/utils';
import { AccountData } from '../../common/interfaces/interfaces';
import { parseLanguage } from '../playerUtils';
import { DefinedLocalization } from '../../common/localization';
import { createReporter, createFromRequest } from '../reporter';
import fs from 'fs';
import { pathTo } from '../paths';
import { lUnauthorizedApp } from '../localization/langMisc';
import { isMod } from '../../common/accountUtils';
import { cipherPonyObjects } from '../../common/entities/entityUtils';
import { getMapCacheInfos, getMapInfos } from '../serverMap';
import { IAccount } from '../../common/interfaces/dbInterfaces';
import { ServerConfig, Settings } from '../../common/interfaces/settingsInterfaces';

// TODO: Move to config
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

	async function handleAccountRequest(req: Request, account: IAccount, userAgent?: string, browserId?: string) {
		if (requests < MAX_CONCURRENT_REQUESTS) {
			requests++;

			try {
				const lastUserAgent = userAgent || account.lastUserAgent;
				const lastBrowserId = browserId || account.lastBrowserId;

				if ((lastUserAgent && account.lastUserAgent !== lastUserAgent) ||
					(lastBrowserId && account.lastBrowserId !== lastBrowserId)) {
					account.lastUserAgent = lastUserAgent;
					account.lastBrowserId = lastBrowserId;
					Account.updateOne({ _id: account._id }, { lastUserAgent, lastBrowserId }).exec().catch(logger.error);
				}

				return await getAccountData(req, account);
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
					.map(([headerName, headerValue]) => `${headerName}: ${headerValue && Array.isArray(headerValue) ? headerValue.join('\n') : headerValue}`)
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
			handleAccountRequest(req, account, userAgent, browserId).then(accountData => {
				if ('limit' in accountData && accountData.limit) {
					handleJSON(server, req, res, accountData);
				} else {
					const data = accountData as AccountData;

					data.ponies = data.ponies ? cipherPonyObjects(data.ponies) : data.ponies;
					const language = parseLanguage(req.header('accept-language'));
					const definedLocalization = new DefinedLocalization(language);
					data.warningAlert = definedLocalization.get(lUnauthorizedApp);
				}
				handleJSON(server, req, res, accountData);
			});
		} else {
			handleAccountRequest(req, account, userAgent, browserId).then(accountData => {
				if (!('limit' in accountData)) {
					accountData.ponies = accountData.ponies ? cipherPonyObjects(accountData.ponies) : accountData.ponies;
				}
				handleJSON(server, req, res, accountData);
			});
		}
	});
	if ((BETA || EXPERIMENTAL)) {
		const entitiesMapper = createEntityMapper();
		app.post('/editor', offline(settings), (req, res) => {
			const account = req.user as IAccount | undefined;
			if (account && isMod(account)) {
				handleJSON(server, req, res, entitiesMapper);
			} else {
				createFromRequest(server, req).warn('Unauthorized editor fetch', req.originalUrl);
				res.status(400);
				handleJSON(server, req, res, { error: 'Missing permissions' });
			}
		});

		app.post('/world-maps', offline(settings), (req, res) => {
			const account = req.user as IAccount | undefined;
			if (account && isMod(account)) {
				handleJSON(server, req, res, getMapInfos());
			} else {
				createFromRequest(server, req).warn('Unauthorized world map fetch', req.originalUrl);
				res.status(400);
				handleJSON(server, req, res, { error: 'Missing permissions' });
			}
		});
		app.post('/world-editor-cache', offline(settings), (req, res) => {
			const account = req.user as IAccount | undefined;
			if (account && isMod(account)) {
				handleJSON(server, req, res, getMapCacheInfos());
			} else {
				createFromRequest(server, req).warn('Unauthorized editor cache fetch', req.originalUrl);
				res.status(400);
				handleJSON(server, req, res, { error: 'Missing permissions' });
			}
		});
	}


	const changelog = createChangelogs();
	app.post('/changelog', offline(settings), limit(60, 5 * 60), async (req, res, next) => {
		const lang = typeof req.query.lang === 'string' ? req.query.lang : 'default';
		const fallback = !!req.query.fallback;
		try {
			if (lang.length > 50) throw new Error('Lang to long to query');

			const changelogData = await changelog(lang, fallback);
			return handleJSON(server, req, res, changelogData);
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
