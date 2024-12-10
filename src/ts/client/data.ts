import { toByteArray } from 'base64-js';
import { ClientOptions } from 'ag-sockets/dist/browser';
import { OAuthProvider } from '../common/interfaces/interfaces';
import { createBinaryReader, readObject } from '../common/binary/binaryReader';
import { STORAGE_KEY_AUDIO_DISABLE_LOADING, STORAGE_KEY_FAILSAFE_STATUS } from './constantsStorage';

/* istanbul ignore next */
function attr(name: string): string | undefined {
	return typeof document !== 'undefined' ? (document.body.getAttribute(name) || undefined) : undefined;
}

/* istanbul ignore next */
function data(id: string): string | undefined {
	const element = typeof document !== 'undefined' ? document.getElementById(id) : undefined;
	return element ? element.innerHTML : undefined;
}

function json<T>(id: string, def: string): T {
	return JSON.parse(data(id) || def);
}

export let isUsingTouch = false;
export let isUsingKeyboard = false;
export const sw = attr('data-sw') === 'true';
export const host = attr('data-host')!;
export const local = attr('data-local') === 'true';
export const token = attr('data-token');
export const version = attr('data-version');
export const isPublic = attr('data-public') === 'true';
export const discordInviteLinkGlobal = attr('data-discord-invite-link');
export const discordInviteLinkRu = attr('data-discord-invite-ru');
export const twitterLink = attr('data-twitter-link');
export const contactEmail = attr('data-email');
export const copyrightName = attr('data-copyright');

/* istanbul ignore next */
export const oauthProviders = json<OAuthProvider[]>('oauth-providers', '[]')
	.map(a => <OAuthProvider>{ ...a, url: `/auth/${a.id}` });
/* istanbul ignore next */
export const signUpProviders = oauthProviders.filter(i => !i.connectOnly);
/* istanbul ignore next */
export const signInProviders = oauthProviders.filter(i => i.connectOnly);

/* istanbul ignore next */
export function socketOptions(): ClientOptions {
	const options = data('socket-options');

	if (options) {
		const buffer = toByteArray(options);
		const reader = createBinaryReader(buffer);
		return readObject(reader);
	} else {
		throw new Error('Missing socket options');
	}
}

/* istanbul ignore next */
function setTouch() {
	isUsingTouch = true;
	window.removeEventListener('touchstart', setTouch);
	document.body.classList.add('is-using-touch');
}

/* istanbul ignore next */
function setKeyboard() {
	isUsingKeyboard = true;
	window.removeEventListener('keydown', setTouch);
}

let hardwareConcurrency = 0;

export const isBraveBrowser =  typeof window !==  'undefined' &&
								typeof window.navigator !== 'undefined' &&
								typeof (window.navigator as any).brave !== 'undefined';

/* istanbul ignore next */
if (typeof window !== 'undefined') {
	if (!/windows/i.test(navigator.userAgent)) {
		window.addEventListener('touchstart', setTouch);
	}

	if (/Trident/.test(navigator.userAgent)) {
		document.body.classList.add('is-msie');
	}

	if (/YaBrowser/.test(navigator.userAgent)) {
		document.body.classList.add('is-yandex');
	}

	window.addEventListener('keydown', setKeyboard);

	hardwareConcurrency = navigator.hardwareConcurrency;
	if (typeof localStorage !== 'undefined' && !localStorage.getItem(STORAGE_KEY_FAILSAFE_STATUS)) {
		if (hardwareConcurrency <= 4 && false) {
			localStorage.setItem(STORAGE_KEY_FAILSAFE_STATUS, JSON.stringify(true));
		} else {
			localStorage.setItem(STORAGE_KEY_FAILSAFE_STATUS, JSON.stringify(false));
		}
	}
}

function storageBoolean(key: string) {
	if (typeof localStorage !== 'undefined') {
		const value = localStorage.getItem(key);
		if (value == null) {
			return undefined;
		} else {
			return JSON.parse(value);
		}
	}
	return undefined;
}

export function toggleFailsafe(value: boolean): never {
	localStorage.setItem(STORAGE_KEY_FAILSAFE_STATUS, JSON.stringify(value));
	location.reload();
	throw new Error(`Toggling failsafe ${value}`);
}

export const isIOS = typeof window !== 'undefined' && window.navigator.vendor.indexOf('Apple') >= 0;

export const failsafeMode = storageBoolean(STORAGE_KEY_FAILSAFE_STATUS);

export const isAudioSupported = typeof Audio !== 'undefined' || 'webkitAudioContext' in window;

export const isAudioDisabledByUser = !!storageBoolean(STORAGE_KEY_AUDIO_DISABLE_LOADING);

export const canLoadAudio = !storageBoolean(STORAGE_KEY_FAILSAFE_STATUS) && !isAudioDisabledByUser;
