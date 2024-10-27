import { escapeRegExp, compact, isMatchWith } from 'lodash';
import { PonyInfoNumber, PonyInfo } from './interfaces/interfaces';
import { urlRegexTexts, ipRegexText } from './filterUtils';
import { Suspicious} from './interfaces/adminInterfaces';
import { parseColorFast } from './color';
import { AuthBase } from './interfaces/dbInterfaces';
import { GeneralSettings, GameServerSettings } from './interfaces/settingsInterfaces';
import { createRegexUtils } from './regexUtils';

// suspicious

export const urlRegex = new RegExp(urlRegexTexts.join('|'), 'ui');
export const ipRegex = new RegExp(ipRegexText, 'ui');

function createRegExpFromList(list: string | undefined, wholeWords = false, wordsInSentience = false): RegExp | undefined {
	const lines = list && compact(list.split(/\r?\n/).map(x => x.trim()));
	if (lines && lines.length) {
		const combined = lines.map(escapeRegExp).join('|');

		if (wholeWords) {
			return new RegExp(`\\b(${combined})\\b`, 'ui');
		} else if (wordsInSentience) {
			const regExp = lines
				.map(e => e.replace(/\s+/g, ' ').trim()) // remove spaces
				.map(escapeRegExp) // escape reg
				.map(s => s.split(' ').map(e => `(?=.*${e})`).join('')).join('|'); // warp with (?=.*word)
			//return new RegExp(`\\b(${regExp})\\b`, 'ui');
			return new RegExp(`${regExp}`, 'ui');
		} else {
			return new RegExp(combined, 'ui');
		}
	} else {
		return undefined;
	}
}

export const createCachedTest = (wholeWords = false, wordsInSentience = false) => {
	let cachedList: string | undefined = undefined;
	let cachedRegex: RegExp | undefined = undefined;

	return (list: string | undefined, value: string) => {
		if (cachedList !== list) {
			cachedList = list;
			cachedRegex = createRegExpFromList(list, wholeWords, wordsInSentience);
		}

		return cachedRegex ? cachedRegex.test(value) : false;
	};
};

function createCachedTestRegEx() {
	let cachedList: string | undefined = undefined;
	let cachedRegex: RegExp | undefined = undefined;

	return (list: string | undefined, value: string) => {
		if (cachedList !== list) {
			cachedList = list;
			const lines = list && compact(list.split(/\r?\n/).map(x => x.trim()));
			if (lines && lines.length) {
				const combined = lines.join('|');
				cachedRegex = new RegExp(combined, 'ui');
			} else {
				cachedRegex = undefined;
			}
		}

		return cachedRegex ? cachedRegex.test(value) : false;
	};
}

export const createIsSuspiciousMessage = (general: GeneralSettings) => {
	const test = createCachedTest();
	const testWholeSentenceInstant = createCachedTest(false, true);
	const testSafe = createCachedTest();
	const testWhole = createCachedTest(true);
	const testSafeInstant = createCachedTest();
	const testWholeInstant = createCachedTest(true);
	const regEx = createCachedTestRegEx();

	return (text: string, { filterSwears }: GameServerSettings): Suspicious => {
		if (test(general.suspiciousMessages, text))
			return Suspicious.Very;

		if (testWholeSentenceInstant(general.suspiciousMessagesWordsInSentence, text))
			return Suspicious.Very;

		if (regEx(general.suspiciousMessagesRegex, text))
			return Suspicious.Very;

		if (filterSwears) {
			if (testSafeInstant(general.suspiciousSafeInstantMessages, text) ||
				testWholeInstant(general.suspiciousSafeInstantWholeMessages, text)) {
				return Suspicious.Very;
			}

			if (testSafe(general.suspiciousSafeMessages, text) ||
				testWhole(general.suspiciousSafeWholeMessages, text)) {
				return Suspicious.Yes;
			}
		}

		return Suspicious.No;
	};
};

export const createIsSuspiciousName =
	(settings: GeneralSettings) => {
		const test = createCachedTest();
		return (name: string) => test(settings.suspiciousNames, name);
	};

export const createIsSuspiciousAuth =
	(settings: GeneralSettings) => {
		const test = createCachedTest();
		return ({ name, emails = [] }: AuthBase<any>) =>
			test(settings.suspiciousAuths, name) ||
			emails.some(email => test(settings.suspiciousAuths, email));
	};

// pony

function tryParseJSON(value: string): any {
	try {
		return JSON.parse(value);
	} catch {
		return undefined;
	}
}

function createMatchesFromList(list: string | undefined): Partial<PonyInfo>[] {
	return compact((list || '').split(/\n/g).map(x => x.trim()).map(tryParseJSON));
}

export const createIsSuspiciousPony =
	(settings: GeneralSettings) =>
		(info: PonyInfoNumber) => {
			const matches = createMatchesFromList(settings.suspiciousPonies);
			return matches.some(match => matchPony(info, match));
		};

function matchPony(info: PonyInfoNumber, match: Partial<PonyInfo>) {
	return isMatchWith(info, match, comparePonyInfoFields);
}

function comparePonyInfoFields(a: any, b: any): boolean {
	if (typeof a === 'number' && typeof b === 'string') {
		return a === parseColorFast(b);
	} else {
		return undefined as any;
	}
}

function createForbiddenFilter() {
	const { letters: { a, h, b, w, n, e, з, o, m, p, б, и, л, t, r, g, dash } } = createRegexUtils(false);
	return [
		/f[ae]nt[ae]sy *.? *t..n/i,
		/ф[аэе]нт[ае][зс]и *.? *т..н/i,
		/д[её]рг[ёеу]н/i,
		/д[её]рганс?[ т]/i,
		/д ?[её] ?р ?г ?[у] ?н/i,
		/d[еeu*]rg[eua]n/i,
		/d ?e ?r ?g ?u ?n/i,
		/forgott?enho.+?me/i, // dergun new domain
		new RegExp(`${з}${o}${m}${б}${и}${л}${e}`, 'ugi'),
		new RegExp(`${з}${o}${m}${б}${и}${e}${л}${e}`, 'ugi'),
		new RegExp(`${з}${o}${m}${б}${и}${e}${t}(?:${o}|${a})`, 'ugi'),
		new RegExp(`${з}${o}${m}${б}${и}${t}(?:${o}|${a})`, 'ugi'),
		new RegExp(`(?:${h}|${n})ю\\s?${n}${e}`, 'ugi'),
		new RegExp(`(?:${h}|${n})${e}${w}\\s${p}${e}(?:${r}|${g}|9a)`, 'ugi'),
		new RegExp(`${h}(?:ю|${b})${dash}${n}${e}`, 'ugi'),
		new RegExp(`${h}ю${dash}${n}${e}`, 'ugi'),
		new RegExp(`${h}${e}${w}${dash}${p}${e}(?:${r}|${g}|9)`, 'ugi'),
		new RegExp(`${h}${n}${p}(?:${t}|9)`, 'ugi'),
	];
}

function createForbiddenNamesFilter() {
	const { letters: { a, n, k, d, e, o, m, i, p, x, ь, u,  y, t, r, c, ч } } = createRegexUtils(false);
	return [
		...createForbiddenFilter(),
		new RegExp(`${o}${t}${c}${o}${c}`, 'i'), //suck off
		new RegExp(`${c}${e}${k}${c}`, 'i'), //sex
		new RegExp(`${c}${e}${p}${m}`, 'i'), //sperm
		new RegExp(`${d}${p}${o}${ч}`, 'i'), //masturbation
		new RegExp(`${m}лю${x}${a}`, 'i'), //slut
		new RegExp(`${m}лю${m}${k}${a}`, 'i'), //slut
		new RegExp(`${m}лю${k}${a}`, 'i'),
		new RegExp(`${n}${p}${o}${c}${t}и${u}${t}${y}${t}`, 'i'), //prostitute
		new RegExp(`${x}${p}${o}${c}${t}и${u}${t}${y}${t}`, 'i'),
		new RegExp(`${x}(?:${a}|${o})${x}${o}л`, 'i'), //hohol
		new RegExp(`${x}(?:${a}|${o})${x}л${o}`, 'i'), //hohlo
		new RegExp(`${x}(?:${a}|${o})${x}л${ь}`, 'i'), //hohly
		new RegExp(`${m}(?:${a}|${o})${c}${k}${a}л`, 'i'), //moskal
		new RegExp(`(?:${n}|[пн])${i}${r}${r}?${e}${p}`, 'i'), //nigger
		new RegExp(`(?:${n}|[пн])${i}${r}${r}?${e}${p}`, 'i'), //niger
		/(?:t(?:elegram)?\.me|telegram\.org)\/(?<username>[a-z0-9\\_]{5,32})\/?/i // telegram
		//[tţțťтᴛ7][рp][aаáα@4åα][xх] //trah - страх
		//[wшvвb][aаáα@4åα][гrg][пnηɴñńhн][eе3єεęėëê€é][rгрp]/i, //wagner
		//[aаáα@4åα][z3з][o○о0σõø][wшvв]/i, //azov - газов, базовый, назови
	];

}

// forbidden messages
const forbiddenMessageFilter = createForbiddenFilter();
const forbiddenNamesFilter = createForbiddenNamesFilter();

console.log(forbiddenNamesFilter.map(e => [e.test('Not Nightly'), e]).filter(e => e[0]));
//
export function isForbiddenMessage(message: string): boolean {
	return forbiddenMessageFilter.some(r => r.test(message));
}

export function isForbiddenName(value: string): boolean {
	return forbiddenNamesFilter.some(r => r.test(value));
}
