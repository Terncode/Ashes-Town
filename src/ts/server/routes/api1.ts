import { Router } from 'express';
import { noop } from 'lodash';
import { findAllCharacters, findAllVisibleAuths, IAccount, Account } from '../db';
import { offline, hash, handleJSON } from '../requestUtils';
import { createGetAccountData } from '../api/account';
import { Settings, ServerConfig } from '../../common/adminInterfaces';
import { includes } from '../../common/utils';
import { AccountData } from '../../common/interfaces';
import { createFromRequest } from '../reporter';

const blockApps: string[] = [
	'io.cdjiefptservers'
];
const showAlertOnApps: string[] = [
	'ru.etysoft.ponytown',
	'com.my.ponytownserser', // yes it is misspelled
];


const MAX_CONCURRENT_REQUESTS = 100;
let requests = 0;

export default function (server: ServerConfig, settings: Settings) {
	const app = Router();

	const getAccountData = createGetAccountData(findAllCharacters, findAllVisibleAuths);

	const displayedMessages: string[] = [
		'com.instagram.android', // Instagram
		'com.snaptube.premium', // Browser app for downloading videos nad music
		'com.miui.android.fashiongallery', // some weird wallpaper carousel
		'com.google.android.googlequicksearchbox', // Probably google assistant
		'com.xbrowser.play', // X browser
		'mark.via.gp', // Via Browser
		'com.duckduckgo.mobile.android', // duck duck go browser
		'quick.browser.secure', // Quick browser
		'com.yandex.browser.lite', // Yandex
		'ru.yandex.searchplugin', // Yandex
		'com.transsion.hilauncher', // iOS Launcher for android
		'com.mi.globalbrowser.mini', // mint browser
		'com.huawei.hwsearch', // huawei built-in search
		'com.android.browser', // android built-in browser
		'com.google.android.apps.searchlite', // google go
		'com.facebook.orca', // facebook messenger
	];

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
		if (requestedWith && !includes(displayedMessages, requestedWith) && !includes([...blockApps, ...showAlertOnApps], requestedWith)) {
			if (displayedMessages.length > 100) {
				return;
			}
			const warnMessage = `Suspicious header X-Requested-With: ${requestedWith}`;
			displayedMessages.push(requestedWith);
			createFromRequest(server, req).warn(warnMessage);
		}
		if (!account || (settings.blockWebView && isWebView && includes(blockApps, requestedWith))) {
			handleJSON(server, req, res, null);
		} else if (includes(showAlertOnApps, requestedWith)) {
			handleAccountRequest(account, userAgent, browserId).then(accountData => {
				if ((accountData as { limit: boolean }).limit !== undefined) {
					handleJSON(server, req, res, accountData);
				} else {
				const data = accountData as AccountData;
					data.warningAlert = [
						`You are using unauthorized app! This app cannot be trusted and it might show you unwanted advertisements.`,
						`Please consider using browser.`,
						``,
						`Вы используете постороннее приложение для игры! Данному приложению нельзя доверять, и оно может показывать нежелательную рекламу.`,
						`Пожалуйста, используйте браузер.`
					].join('\n');
				}
				handleJSON(server, req, res, accountData);

			});
		} else {
			handleJSON(server, req, res, handleAccountRequest(account, userAgent, browserId));
		}
	});

	return app;
}
