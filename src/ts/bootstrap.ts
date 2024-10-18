import './bootstrap-common';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { AppModule } from './components/app/app.module';
import { host, local } from './client/data';
import { handleLoad } from './client/gameFileLoader';


if (DEVELOPMENT || local || host === `${location.protocol}//${location.host}/`) {
	if (window.opener && window.opener.postMessage && window.URL) {
		const path = location.href.replace(host, '');
		window.opener.postMessage({ type: 'loaded-page', path }, '*');
	}

	if (DEVELOPMENT) {
		const warn = console.warn;
		console.warn = (...args) => {
			if (typeof args[0] === 'string') {
				const msg = args[0].toLowerCase();
				const template = '[HMR] Update failed: TypeError: Failed to fetch'.toLowerCase().split(' ');
				const not = template.some(e => !msg.includes(e));
				if (!not) {
					const urlR = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)/;
					const url = msg.match(urlR);
					if (url && url[0]) {
						const urlArr = url[0].split(':');
						urlArr.pop();
						urlArr.pop();
						const actualUrl = urlArr.join(':');
						console.log('Manually reloading...');
						if (actualUrl) {
							(async () => {
								let i = 0;
								while (true) {
									try {
										const res = await Promise.all([fetch(actualUrl), fetch('./')]);
										if (i++ > 25 || res.filter(res => res.ok && res.status >= 200 && res.status < 300).length === 2) {
											location.reload();
											return;
										} else {
											throw new Error('Not ready');
										}
									} catch (_) {
										await new Promise(r => setTimeout(r, 250));
									}
								}
							})();
						} else {
							setTimeout(() => {
								location.reload();
							}, 250);
						}
					}
				}
			}
			warn(...args);
		};
	}
	handleLoad().then(() => {
		platformBrowserDynamic().bootstrapModule(AppModule, { preserveWhitespaces: true });
	});
}
