import { Router } from 'express';
import { noop } from 'lodash';
import { findAllCharacters, findAllVisibleAuths, IAccount, Account } from '../db';
import { offline, hash, handleJSON } from '../requestUtils';
import { createGetAccountData } from '../api/account';
import { Settings, ServerConfig } from '../../common/adminInterfaces';
import { includes } from '../../common/utils';
import { AccountData } from '../../common/interfaces';
import { parseLanguage } from '../playerUtils';
import { DefinedLocalization } from '../../common/localization';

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
	'io.cdjiefptservers',
	'ru.etysoft.ponytown',
	'com.my.ponytownserser', // yes it is misspelled
];
const showAlertOnApps: string[] = [
	'io.cdjiefptservers',
	'ru.etysoft.ponytown',
	'com.my.ponytownserser', // yes it is misspelled
];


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
		if (!account || (settings.blockWebView && isWebView && includes(blockApps, requestedWith))) {
			handleJSON(server, req, res, null);
		} else if (includes(showAlertOnApps, requestedWith)) {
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

	return app;
}
