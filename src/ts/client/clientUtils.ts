import {
	SocialSite, SocialSiteInfo, Eye, Muzzle, Iris, ExpressionExtra, Expression, ServerInfo, ServerFeatureFlags,
	AccountData, AccountDataFlags, Pony, MuzzleFlash, WeaponDescription
} from '../common/interfaces';
import {
	PLAYER_NAME_MAX_LENGTH, SAY_MAX_LENGTH, isChatlogRangeUnlimited, UP_MAX_EYE_OPENNESS, UP_DOWN_HOVER_AREA_WIDTH, UP_HOVER_HEIGHT_OFFSET, DOWN_HOVER_DISTANCE, MOBILE_NEUTRAL_RADIUS,
} from '../common/constants';
import { matcher, isSurrogate, fromSurrogate, isLowSurrogate } from '../common/stringUtils';
import { oauthProviders, isUsingTouch } from './data';
import { Subject } from '../../../node_modules/rxjs';
import { PonyTownGame } from './game';
import { toScreenX, toScreenY } from '../common/positionUtils';
import { hasFlag, point, removeItem } from '../common/utils';
import { releaseEntity } from '../common/entityUtils';
import { SettingsService } from '../components/services/settingsService';
import { lPastSupporterRewards, lSupporterRewards } from './localization/langSupporter';
import { sample } from '../lodash';
import { setPaletteManager } from '../common/mixins';
import { PaletteManager } from '../graphics/paletteManager';

export const matchCyrillic = /[\u0400-\u04FF]/g;
export const containsCyrillic = matcher(matchCyrillic);

const otherValid = [
	'♂♀⚲⚥⚧☿♁⚨⚩⚦⚢⚣⚤', // gender symbols
	'™®♥♦♣♠❥♡♢♤♧ღஐ·´°•◦✿❀◆◇◈◉◊｡¥€«»，：■□—', // other
	'〈〉「」『』【】《》♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼№●○◌★☆✰✦✧▪▫･', // other 2
	'\u1160\u3000\u3164', // spaces (replaced later)
].join('').split('').reduce((set, c) => (set.add(c.charCodeAt(0)), set), new Set<number>());

export function isValid(c: number): boolean {
	return (c >= 0x0020 && c <= 0x007e) // latin
		|| (c >= 0x00a0 && c <= 0x00ff) // latin 1 supplement
		|| (c >= 0x0100 && c <= 0x017F) // Latin Extended-A
		|| (c >= 0x0180 && c <= 0x024F) // Latin Extended-B
		|| (c >= 0x1e00 && c <= 0x1eff) // Latin Extended Additional
		|| (c >= 0x0370 && c <= 0x03FF) // Greek and Coptic
		|| (c >= 0x0400 && c <= 0x0481) || (c >= 0x048A && c <= 0x04FF) // cyrillic
		|| (c >= 0x3041 && c <= 0x3096) // hiragana
		|| (c >= 0x30A0 && c <= 0x30FF) // hatakana
		|| (c >= 0x3400 && c <= 0x4DB5) || (c >= 0x4E00 && c <= 0x9FCB) || (c >= 0xF900 && c <= 0xFA6A) // kanji
		|| (c >= 0x2F00 && c <= 0x2FDF) // Kangxi Radicals
		|| (c >= 0x3000 && c <= 0x302D) // CJK Symbols and Punctuation
		|| (c >= 0x1D00 && c <= 0x1D7F) // Phonetic Extensions
		|| (c >= 0x0250 && c <= 0x02AF) // IPA Extensions
		|| (c >= 0xA720 && c <= 0xA7FF) // Latin Extended-D
		|| (c >= 0x0E00 && c <= 0x0E7F) // Thai
		|| (c >= 0xff01 && c <= 0xff5e) // Romaji (replaced later)
		|| (c >= 0x2200 && c <= 0x22FF) // Mathematical Operators
		|| (c >= 0x25A0 && c <= 0x25FF) // Geometric Shapes
		|| (c >= 0x2600 && c <= 0x26ff) || (c >= 0x2700 && c <= 0x27bf) || (c >= 0x2b00 && c <= 0x2bef) // emoji
		|| (c >= 0x1f600 && c <= 0x1f64f) || (c >= 0x1f680 && c <= 0x1f6f6) || (c >= 0x1f300 && c <= 0x1f5ff) // emoji
		|| (c >= 0x231a && c <= 0x231b) || (c >= 0x23e9 && c <= 0x23fa) // emoji
		|| (c >= 0x1f900 && c <= 0x1f9ff) // Supplemental Symbols and Pictographs
		|| c === 0x1fa9b // screwdriver emoji
		|| otherValid.has(c) // other symbols
	;
}

export function isValid2(c: number): boolean {
	return (c >= 0x2b0 && c <= 0x2ff) // Spacing Modifier Letters
		|| (c >= 0x531 && c <= 0x556) || (c >= 0x559 && c <= 0x55f) || (c >= 0x561 && c <= 0x587)
		|| (c >= 0x589 && c <= 0x58a) || (c >= 0x58c && c <= 0x58f) // Armenian
		|| (c >= 0x591 && c <= 0x5c7) || (c >= 0x5d0 && c <= 0x5ea) || (c >= 0x5f0 && c <= 0x5f4) // Hebrew
		|| (c >= 0x600 && c <= 0x6ff) // Arabic
		|| (c >= 0x7c0 && c <= 0x7fa) // NKo
		|| (c >= 0x900 && c <= 0x97f) // Devanagari
		|| (c === 0xb90) || (c === 0xb9c) // Tamil
		|| (c >= 0xc85 && c <= 0xc8c) || (c >= 0xc8e && c <= 0xc90) || (c >= 0xc91 && c <= 0xca8)
		|| (c >= 0xcaa && c <= 0xcb3) || (c >= 0xcb5 && c <= 0xcb9) || (c >= 0xce6 && c <= 0xcef) // Kannada
		|| (c >= 0x10a0 && c <= 0x10c5) || (c === 0x10c7) || (c === 0x10cd) || (c >= 0x10d0 && c <= 0x10ff) // Georgian
		|| (c >= 0x1100 && c <= 0x11ff) || (c >= 0x3130 && c <= 0x318f) || (c >= 0xac00 && c <= 0xd7af) // Hangul
		|| (c >= 0x1400 && c <= 0x167f) // Unified Canadian Aboriginal Syllabics
		|| (c >= 0x2010 && c <= 0x2027) || (c >= 0x2030 && c <= 0x205e)	// General Punctuation
		|| (c >= 0x20a0 && c <= 0x20bf) // Currency Symbols
		|| (c >= 0x2100 && c <= 0x214f) // Letterlike Symbols
		|| (c >= 0x2150 && c <= 0x218b) // Number Forms
		|| (c >= 0x2300 && c <= 0x239a) || (c >= 0x23b4 && c <= 0x23fa) // Miscellaneous Technical
		|| (c >= 0x2500 && c <= 0x257f) // Box Drawing
		|| (c >= 0x2800 && c <= 0x28ff) // Braille Patterns
		|| (c >= 0x3000 && c <= 0x303f) // CJK Symbols and Punctuation
		|| (c >= 0x3105 && c <= 0x312d) // Bopomofo
		|| (c >= 0xfe30 && c <= 0xfe4f) // CJK Compatibility Forms
		|| (c >= 0xff01 && c <= 0xffef) // Halfwidth and Fullwidth Forms
		// || (c >= 0x1f170 && c < 0x1f189) // Enclosed Alphanumeric Supplement [a-z]
		|| (c >= 0x1f000 && c <= 0x1f02b) // Mahjong Tiles
		|| (c >= 0x1f0a0 && c <= 0x1f0ae) || (c >= 0x1f0b1 && c <= 0x1f0bf) || (c >= 0x1f0c1 && c <= 0x1f0cf)
		|| (c >= 0x1f0d1 && c <= 0x1f0df) || (c >= 0x1f0e0 && c <= 0x1f0f5) // Playing Cards
		|| (c >= 0x1f1e6 && c <= 0x1f1ff) // Enclosed Alphanumeric Supplement (regional indicators)
	;
}

function isInvalid(c: number): boolean {
	return c === 0x1f595 // middle finger emoji
		|| c === 0x00ad // soft hyphen
		|| c === 0xE43 // ใ
		|| c === 0xE36 // "ึ
	;
}

function isValidForName(c: number): boolean {
	return isValid(c) && !isInvalid(c);
}

function isValidForMessage(c: number): boolean {
	return (isValid(c) || isValid2(c)) && !isInvalid(c);
}

export const matchRomaji = /[\uff01-\uff5e]/g;

const matchOtherWhitespace = /[\u1160\u2800\u3000\u3164\uffa0]+/g;

export function replaceRomaji(match: string): string {
	return String.fromCharCode(match.charCodeAt(0) - 0xfee0);
}

export function cleanName(name: string | undefined): string {
	return filterString(name, isValidForName)
		.replace(matchOtherWhitespace, ' ') // whitespace characters
		.replace(/\s+/g, ' ')
		.replace(matchRomaji, replaceRomaji)
		.trim();
}

export function cleanMessage(text: string | undefined): string {
	return filterString(text, isValidForMessage)
		.replace(matchOtherWhitespace, ' ') // whitespace characters
		.replace(/[\r\n]/g, '')
		.replace(matchRomaji, replaceRomaji)
		.trim()
		.substr(0, SAY_MAX_LENGTH);
}

export function filterString(value: string | undefined, filter: (code: number) => boolean): string {
	value = value || '';

	for (let i = 0; i < value.length; i++) {
		let code = value.charCodeAt(i);
		let size = 1;
		let invalidSurrogate = false;

		if (isSurrogate(code) && (i + 1) < value.length) {
			const extra = value.charCodeAt(i + 1);

			if (isLowSurrogate(extra)) {
				code = fromSurrogate(code, extra);
				i++;
				size++;
			} else {
				invalidSurrogate = true;
			}
		}

		if (invalidSurrogate || !filter(code)) {
			i -= size;
			value = value.substr(0, i + 1) + value.substr(i + size + 1);
		}
	}

	return value;
}

export function validatePonyName(name: string | undefined): boolean {
	return !!name && !!name.length && name.length <= PLAYER_NAME_MAX_LENGTH && !/^[.,_-]+$/.test(name);
}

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

function isMultipleMatch(message: string, last: string): boolean {
	const minMessageLength = 4;

	if (message.length >= minMessageLength && last.length >= minMessageLength) {
		let current = last;

		while (current.length < message.length) {
			current += last;
		}

		return message === current.substr(0, SAY_MAX_LENGTH);
	} else {
		return false;
	}
}

function checkTrailing(message: string, last: string) {
	return message.indexOf(last) === 0 && (message.length - last.length) < 3;
}

function isTrailingMatch(message: string, last: string) {
	const minMessageLength = 5;

	if (message.length > last.length && last.length > minMessageLength) {
		return checkTrailing(message, last);
	} else if (message.length < last.length && message.length > minMessageLength) {
		return checkTrailing(last, message);
	} else {
		return false;
	}
}

export function isSpamMessage(message: string, lastMessages: string[]): boolean {
	if (!/^\//.test(message) && lastMessages.length) {
		return lastMessages.some(last => message === last || isMultipleMatch(message, last) || isTrailingMatch(message, last));
	} else {
		return false;
	}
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
export function updateRangeIndicator(range: number | undefined, { player, scale, camera }: PonyTownGame) {
	const e = document.getElementById('range-indicator')!;

	if (player && !isChatlogRangeUnlimited(range)) {
		const x = (toScreenX(player.x) - camera.x) * scale;
		const y = (toScreenY(player.y) - camera.actualY) * scale;
		const w = toScreenX(range!) * scale * 2;
		const h = toScreenY(range!) * scale * 2;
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
	if (account && account.supporter !== undefined) {
		return `Supporter Tier ${account.supporter.actualLevel}`;
	} else if (account && hasFlag(account.flags, AccountDataFlags.PastSupporter)) {
		return 'Past supporter';
	} else {
		return '';
	}
}

export function supporterClass(account: AccountData | undefined) {
	if (account && account.supporter !== undefined) {
		return `supporter-${account.supporter.actualLevel}`;
	} else if (account && hasFlag(account.flags, AccountDataFlags.PastSupporter)) {
		return 'supporter-past';
	} else {
		return 'd-none';
	}
}

export function supporterRewards(account: AccountData | undefined) {
	if (account && account.supporter) {
		return lSupporterRewards[account.supporter.actualLevel];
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

export function createFlash(weapon: WeaponDescription, pony: Pony, paletteManager: PaletteManager) {
	const muzzleFlash = weapon.muzzleFlash;
	if (muzzleFlash) {
		const flashEntityRan = sample(muzzleFlash .entities)!;
		setPaletteManager(paletteManager);
		const flashEntity = flashEntityRan(weapon.barrel.x, weapon.barrel.y);
		flashEntity.pickableX = muzzleFlash.offset.x;
		flashEntity.pickableY = muzzleFlash.offset.y;
		const flashObject: MuzzleFlash = {
			entity: flashEntity,
			lastTime: performance.now(),
		};
		pony.ponyState.muzzleFlashesMouth.push(flashObject);
		setTimeout(() => {
			releaseEntity(flashObject.entity);
			removeItem(pony.ponyState.muzzleFlashesMouth, flashObject);
		}, (flashEntity.animationTime || SECOND));
		return flashEntity;
	}
	return undefined;
}
