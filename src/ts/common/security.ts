import { escapeRegExp, compact, isMatchWith } from 'lodash';
import { PonyInfoNumber, PonyInfo } from './interfaces/interfaces';
import { urlRegexTexts, ipRegexText } from './filterUtils';
import { Suspicious} from './interfaces/adminInterfaces';
import { parseColorFast } from './color';
import { AuthBase } from './interfaces/dbInterfaces';
import { GeneralSettings, GameServerSettings } from './interfaces/settingsInterfaces';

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

// forbidden messages
const forbiddenMessageFilter = [
	/f[ae]nt[ae]sy *.? *t..n/i,
	/ф[аэе]нт[ае][зс]и *.? *т..н/i,
	/д[её]рг[ёеу]н/i,
	/д[её]рганс?[ т]/i,
	/д ?[её] ?р ?г ?[у] ?н/i,
	/d[еeu*]rg[eua]n/i,
	/d ?e ?r ?g ?u ?n/i,
	/forgott?enho.+?me/i, // dergun new domain
	/[з|3][о|0][м|m][б|b|6][и|n|1|i][л|п|n|1|i|l][е|e|э|3]/i,
	/[з|3][о|0][м|m][б|b|6][и|n|1|i][e|е|3][л|п|n|1|i|l][е|e|э|3]/i,
	/[з|3][о|0][м|m][б|b|6][и|n|1|i][e|е|3][т|t|7][o|о|0|а|a|4]/i,
	/[з|3][о|0][м|m][б|b|6][и|n|1|i][т|t|7][o|о|0|а|a|4]б/i,
	/[н|h|n|п][ю|ь|b]ю\s?[n|п][e|е|3]*/i,
	/[н|h|n|п]ю\s?[n|п][e|е|3]*/i,
	/[н|h|n|п][e|е|3][w|ш]\s?[р|p][e|е|3][г|g|9|6]a*/i,
	/[н|h|n|п][ю|ь|b]ю[-|—][n|п][e|е|3]*/i,
	/[н|h|n|п]ю[-|—][n|п][e|е|3]*/i,
	/[н|h|n|п][e|е|3][w|ш][-|—][р|p][e|е|3][г|g|9|6]a*/i,
	/[н|h|n][n|п|p|р][т|t|7]*/i,
];

const forbiddenNamesFilter = [
	...forbiddenMessageFilter,
	/[o○о0σõø][tţțťтᴛ7][cсćčçḉĉɕċƈȼ¢ς©ᴄ][o○о0σõø][cсćčçḉĉɕċƈȼ¢ς©ᴄ]/i, //suck off
	/[cсćčçḉĉɕċƈȼ¢ς©ᴄ][eе3єεęėëê€é][kĸкḱǩķⱪꝃḳƙḵᶄꝁꝅʞκᴋ][cсćčçḉĉɕċƈȼ¢ς©ᴄ]/i, //sex
	/[cсćčçḉĉɕċƈȼ¢ς©ᴄ]п[eе3єεęėëê€é][рp][mм][aаáα@4åα]/i, //sperm
	/[dgд][pр][o○о0σõø][4ч]/i, //masturbation
	/[шw]лю[xх][aаáα@4åα]/i, //slut
	/[шw]лю[шw][kĸкḱǩķⱪꝃḳƙḵᶄꝁꝅʞκᴋ][aаáα@4åα]/i, //slut
	/[пnηɴñń][pр][o○о0σõø][cсćčçḉĉɕċƈȼ¢ς©ᴄ][tţțťтᴛ][иυuúŭǔûṷüǘǚǜǖṳụűȕùủưứựừửữȗūṻųᶙůũṹṵᴜ][tţțťтᴛ7][уy][tţțťтᴛ7]/i, //prostitute
	/[хx][aаáα@4åαo○о0σõø][хx][o○о0σõø]л/i, //hohol
	/[хx][aаáα@4åαo○о0σõø][хx]л[o○о0σõø]/i, //hohlo
	/[хx][aаáα@4åαo○о0σõø][хx]л[ыьb]/i, //hohly
	/[мmnηɴñń][aаáα@4åαo○о0σõø][cсćčçḉĉɕċƈȼ¢ς©ᴄ][kĸкḱǩķⱪꝃḳƙḵᶄꝁꝅʞκᴋ][aаáα@4åα]л/i, //moskal
	/[nηɴñńпн][ıιi!1íĭǐîïḯịȉìỉȋīįᶖɨĩḭᴉᵢ¡İ|ɪиn][гrg][гrg][eе3єεęėëê€é][pргr]/i, //nigger
	/[nηɴñńпн][ıιi!1íĭǐîïḯịȉìỉȋīįᶖɨĩḭᴉᵢ¡İ|ɪиn][гrg][eе3єεęėëê€é][pргr]/i, //niger
	/t.me/i, // telegram
	/telegram.me/i, //telegram
];
//[tţțťтᴛ7][рp][aаáα@4åα][xх] //trah - страх
//[wшvвb][aаáα@4åα][гrg][пnηɴñńhн][eе3єεęėëê€é][rгрp]/i, //wagner
//[aаáα@4åα][z3з][o○о0σõø][wшvв]/i, //azov - газов, базовый, назови

export function isForbiddenMessage(message: string): boolean {
	return forbiddenMessageFilter.some(r => r.test(message));
}

export function isForbiddenName(value: string): boolean {
	return forbiddenNamesFilter.some(r => r.test(value));
}
