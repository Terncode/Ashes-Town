import {
	SocialSite, SocialSiteInfo, Eye, Muzzle, Iris, ExpressionExtra, Expression, ServerInfo, ServerFeatureFlags,
	AccountData, AccountDataFlags
} from '../common/interfaces';
import {
	isChatlogRangeUnlimited, UP_MAX_EYE_OPENNESS, UP_DOWN_HOVER_AREA_WIDTH, UP_HOVER_HEIGHT_OFFSET, DOWN_HOVER_DISTANCE, MOBILE_NEUTRAL_RADIUS,
} from '../common/constants';
import { oauthProviders, isUsingTouch } from './data';
import { Subject } from '../../../node_modules/rxjs';
import { PonyTownGame } from './game';
import { toScreenX, toScreenY } from '../common/positionUtils';
import { hasFlag, point, isNullUndefined } from '../common/utils';
import { SettingsService } from '../components/services/settingsService';
import { lPastSupporterRewards, lSupporterRewards } from './localization/langSupporter';

export function toSocialSiteInfo({ id, name, url, provider }: SocialSite): SocialSiteInfo {
	const oauth = oauthProviders.find(p => p.id === provider);

	return {
		id,
		name,
		url,
		icon: oauth && oauth.id,
		color: oauth && oauth.color,
	};
}

export function createExpression(
	right: Eye, left: Eye, muzzle: Muzzle, rightIris = Iris.Forward, leftIris = Iris.Forward, extra = ExpressionExtra.None
): Expression {
	return { right, left, muzzle, rightIris, leftIris, extra };
}

export const isAndroidBrowser = (() => {
	const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;

	// Android browser
	// Mozilla/5.0 (Linux; U; Android 4.4.2; es-ar; LG-D375AR Build/KOT49I)
	// AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/30.0.1599.103 Mobile Safari/537.36
	if (/Android /.test(ua) && /AppleWebKit/.test(ua) && (!/chrome/i.test(ua) || /Chrome\/30\./.test(ua))) {
		return true;
	}

	return false;
})();

/* istanbul ignore next */
export const isBrowserOutdated = (() => {
	const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;

	// Safari <= 8
	// Mozilla/5.0 (Macintosh; Intel Mac OS X 10_10_1)
	// AppleWebKit/600.1.25 (KHTML, like Gecko) Version/8.0 Safari/600.1.25
	const safari = /Version\/(\d+)\.[0-9.]+ Safari/.exec(ua);

	if (safari && parseInt(safari[1], 10) <= 8) {
		return true;
	}

	// Android browser
	// Mozilla/5.0 (Linux; U; Android 4.4.2; es-ar; LG-D375AR Build/KOT49I)
	// AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/30.0.1599.103 Mobile Safari/537.36
	if (isAndroidBrowser) {
		return true;
	}

	if (!supportsLetAndConst()) {
		return true;
	}

	return false;
})();

/* istanbul ignore next */
export function getLocale() {
	return (navigator.languages ? navigator.languages[0] : navigator.language) || 'en-US';
}

/* istanbul ignore next */
export function isLanguage(lang: string) {
	const languages = navigator.languages || [navigator.language];
	return languages.some(l => l === lang);
}

/* istanbul ignore next */
export function sortServersForRussian(a: ServerInfo, b: ServerInfo) {
	if (a.flag === 'ru' && a.flag !== b.flag) {
		return -1;
	}

	if (b.flag === 'ru' && a.flag !== b.flag) {
		return 1;
	}

	return a.id.localeCompare(b.id);
}

export function sortServersForSpanish(a: ServerInfo, b: ServerInfo) {
	if (a.flag === 'es' && a.flag !== b.flag) {
		return -1;
	}

	if (b.flag === 'es' && a.flag !== b.flag) {
		return 1;
	}

	return a.id.localeCompare(b.id);
}

export function readFileAsText(file: File) {
	return new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = (e: any) => resolve(e.target && e.target.result || '');
		reader.onerror = () => reject(new Error('Failed to read file'));
		reader.readAsText(file);
	});
}

/* istanbul ignore next */
export function isFileSaverSupported() {
	try {
		return !!new Blob;
	} catch {
		return false;
	}
}

export let isInIncognitoMode = false;

export function setIsIncognitoMode(value: boolean) {
	isInIncognitoMode = value;
}


// https://gist.github.com/jherax/a81c8c132d09cc354a0e2cb911841ff1
/* istanbul ignore next */
function checkIncognitoMode(wnd: Window) {
	const yes = () => isInIncognitoMode = true;
	const not = () => isInIncognitoMode = false;

	const detectChromeOpera = (): boolean => {
		// https://developers.google.com/web/updates/2017/08/estimating-available-storage-space
		const isChromeOpera = /(?=.*(opera|chrome)).*/i.test(wnd.navigator.userAgent);
		if (isChromeOpera) {
			const fallback = () => {
				(wnd as any).webkitRequestFileSystem((wnd as any).TEMPORARY, 1, not, yes);
			};
			if (wnd.navigator.storage && wnd.navigator.storage.estimate) {
				wnd.navigator.storage.estimate().then((obj) => {
					const quota = obj.quota || 0;
					quota < 120000000 ? yes() : fallback();
				});
			} else {
				fallback();
			}
		}
		return !!isChromeOpera;
	};
	const detectFirefox = (): boolean => {
		const isMozillaFirefox = 'MozAppearance' in document.documentElement.style;
		if (isMozillaFirefox) {
			if (indexedDB == null) yes();
			else {
				const db = indexedDB.open('inPrivate');
				db.onsuccess = not;
				db.onerror = yes;
			}
		}
		return isMozillaFirefox;
	};

	const detectSafari = (): boolean => {
		const isSafari = wnd.navigator.userAgent.match(/Version\/([0-9\\._]+).*Safari/);
		if (isSafari) {
			const testLocalStorage = () => {
				try {
					if (wnd.localStorage.length) not();
					else {
						wnd.localStorage.setItem('inPrivate', '0');
						wnd.localStorage.removeItem('inPrivate');
						not();
					}
				} catch (_) {
					// Safari only enables cookie in private mode
					// if cookie is disabled, then all client side storage is disabled
					// if all client side storage is disabled, then there is no point
					// in using private mode
					wnd.navigator.cookieEnabled ? yes() : not();
				}
				return true;
			};

			const version = parseInt(isSafari[1], 10);
			if (version < 11) return testLocalStorage();
			try {
				(wnd as any).openDatabase(null, null, null, null);
				not();
			} catch (_) {
				yes();
			}
		}
		return !!isSafari;
	};

	const detectEdgeIE10 = (): boolean => {
		const isEdgeIE10 = !wnd.indexedDB && ((wnd as any).PointerEvent || (wnd as any).MSPointerEvent);
		if (isEdgeIE10) yes();
		return !!isEdgeIE10;
	};

	// when a browser is detected, it runs tests for that browser
	// and skips pointless testing for other browsers.
	if (detectChromeOpera()) return;
	if (detectFirefox()) return;
	if (detectSafari()) return;
	if (detectEdgeIE10()) return;
	return not();
}

let focused = true;

/* istanbul ignore next */
export function isFocused() {
	return focused;
}

/* istanbul ignore next */
if (typeof window !== 'undefined') {
	try {
		checkIncognitoMode(window);
	} catch (_) {
		// Could throw an error
	}
	window.addEventListener('focus', () => focused = true);
	window.addEventListener('blur', () => focused = false);
}

/* istanbul ignore next */
export function isStandalone() {
	return !!window.matchMedia('(display-mode: standalone)').matches ||
		(window.navigator as any).standalone === true; // safari
}

/* istanbul ignore next */
export function supportsLetAndConst() {
	try {
		return (new Function('let x = true; return x;'))();
	} catch {
		return false;
	}
}
// export function isAutomatedBrowser() {
// 	const webdriver = [119, 101, 98, 100, 114, 105, 118, 101, 114].map(e => String.fromCharCode(e)).join('') as 'webdriver';
// 	if (!(webdriver in navigator) || Object.getOwnPropertyDescriptor(navigator, webdriver) || navigator[webdriver]) {
// 		const ua = navigator.userAgent.toLowerCase();
// 		if (!ua.includes('mobile safari') && !ua.includes('cros') && !ua.includes('mac')) {
// 			return true;
// 		}
// 	}
// 	return false;
// }

/* istanbul ignore next */
export function registerServiceWorker(url: string, onUpdate: () => void) {
	try {
		if ('serviceWorker' in navigator && typeof navigator.serviceWorker.register === 'function') {
			let hadWorker = false;

			navigator.serviceWorker.register(url)
				.then(worker => {
					hadWorker = !!worker.active;

					worker.addEventListener('updatefound', () => {
						if (hadWorker) {
							onUpdate();
						}
					});
				});

			navigator.serviceWorker.addEventListener('controllerchange', () => {
				if (hadWorker) {
					location.reload();
				}
			});
		}
	} catch (e) {
		console.error(e);
	}
}

/* istanbul ignore next */
export function unregisterServiceWorker() {
	if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistrations === 'function') {
		return navigator.serviceWorker.getRegistrations()
			.then(registrations => {
				for (const registration of registrations) {
					registration.unregister();
				}
			});
	} else {
		return Promise.resolve();
	}
}

/* istanbul ignore next */
export function updateRangeIndicator(range: number | undefined, { player, zoom, camera }: PonyTownGame) {
	const e = document.getElementById('range-indicator')!;

	if (player && !isChatlogRangeUnlimited(range)) {
		const x = (toScreenX(player.x) - camera.animator.x) * zoom;
		const y = (toScreenY(player.y) - camera.animator.actualY) * zoom;
		const w = toScreenX(range!) * zoom * 2;
		const h = toScreenY(range!) * zoom * 2;
		e.style.width = `${w}px`;
		e.style.height = `${h}px`;
		e.style.left = `${-w / 2}px`;
		e.style.top = `${-h / 2}px`;
		e.style.transform = `translate3d(${x}px, ${y}px, 0)`;
		e.style.display = 'block';
	} else {
		e.style.display = 'none';
	}
}

/* istanbul ignore next */
export function checkIframeKey(iframeId: string, expectedKey: string) {
	try {
		const iframe = document.getElementById(iframeId) as HTMLIFrameElement;
		const doc = iframe && iframe.contentWindow && iframe.contentWindow.document;
		const key = doc && doc.body && doc.body.getAttribute('data-key');
		return key === expectedKey;
	} catch (e) {
		if (DEVELOPMENT) {
			console.error(e);
		}

		return false;
	}
}

let flags: ServerFeatureFlags = {};

export const featureFlagsChanged = new Subject<ServerFeatureFlags>();

export function initFeatureFlags(newFlags: ServerFeatureFlags) {
	flags = newFlags;
	featureFlagsChanged.next(newFlags);
}

export function hasFeatureFlag(flag: keyof ServerFeatureFlags) {
	return !!flags[flag];
}

export function hardReload() {
	unregisterServiceWorker()
		.then(() => location.reload());
}

const LOGGING = false;

let logger = (_: string) => { };

export function initLogger(newLogger: (message: string) => void) {
	if (LOGGING) {
		logger = newLogger;
	}
}

export function log(message: string) {
	if (LOGGING) {
		logger(message);
	}
}

export function isSupporterOrPastSupporter(account: AccountData | undefined) {
	return !!account && (account.supporter !== undefined || hasFlag(account.flags, AccountDataFlags.PastSupporter));
}

export function supporterTitle(account: AccountData | undefined) {
	if (account && !isNullUndefined(account.supporter)) {
		return `Supporter Tier ${account.supporter}`;
	} else if (account && hasFlag(account.flags, AccountDataFlags.PastSupporter)) {
		return 'Past supporter';
	} else {
		return '';
	}
}

export function supporterClass(account: AccountData | undefined) {
	if (account && !isNullUndefined(account.supporter)) {
		return `supporter-${account.supporter}`;
	} else if (account && hasFlag(account.flags, AccountDataFlags.PastSupporter)) {
		return 'supporter-past';
	} else {
		return 'd-none';
	}
}

export function supporterRewards(account: AccountData | undefined) {
	if (account && !isNullUndefined(account.supporter)) {
		return lSupporterRewards[account.supporter!];
	} else if (account && hasFlag(account.flags, AccountDataFlags.PastSupporter)) {
		return lPastSupporterRewards;
	} else {
		return lSupporterRewards[0];
	}
}

export function canPickup(storage: SettingsService) {
	const ac = storage.account;
	return !ac.disableInvItemPickups && !ac.disableInvItemRendering;
}


if (!DEVELOPMENT && !SERVER) {
	// this functions breaks Object.getOwnPropertySymbols to prevent getting symbols of the objects making
	// them almost inaccessible in runtime
	const fnCode = [100, 101, 108, 101, 116, 101, 32, 79, 98, 106, 101, 99, 116, 46,
		103, 101, 116, 79, 119, 110, 80, 114, 111, 112, 101, 114, 116,
		121, 83, 121, 109, 98, 111, 108, 115
	].map(e => String.fromCharCode(e)).join('') as 'delete Object.getOwnPropertySymbols';
	try {
		new Function(fnCode)();
	} catch {}
}
