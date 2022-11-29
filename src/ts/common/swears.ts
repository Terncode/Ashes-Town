import { repeat } from 'lodash';
import { charsToCodes } from '../common/stringUtils';
import { isErrorAlike } from './utils';

const otherChars = 'ąăãçćıłńęśóöøğüțţťżź';
const wordBreakRU = `[^a-zA-Z\u0400-\u04FF${otherChars}}]`;
const wordStartRU = `(?:^|${wordBreakRU})`;
const wordEndRU = `(?=$|${wordBreakRU})`;

function createBadWords(fast: boolean) {
	const emoji = fast ? '*' : '😀-🙏☀-⛿✀-➿🚀-🛶⬀-⯯🌀-🗿';
	const separators1 = `:;!|\`"@#$%^&'*,._=+~\\-`; // \\(\\)\\{\\}\\]\\[
	const separators2 = `${separators1}\\(\\)/\\\\`;
	const sep = `[ ${emoji}${separators2}]`;
	const sep2 = `[${emoji}${separators2}]`;
	//	const sep3 = `[${emoji}${separators1}]`;
	//	const sep4 = `[${emoji}${separators1}\\(\\)\\{\\}\\]\\[]`;
	//	const sep5 = `[ ${emoji}${separators1}\\(\\)\\{\\}\\]\\[]`;
	//	const sep2OrNum = `[0-9${emoji}${separators2}]`;

	const onlyLetterT = fast ? 't' : 'tţțťтᴛ';

	const letter = {
		a: '[aаáα@4åα]',
		b: '[bв🅱]',
		c: '[cсćčçḉĉɕċƈȼ¢ς©ᴄ<]',
		e: '[eе3єεęėëê€é]',
		f: '[fғƒꜰ]',
		g: '[gɢ]',
		h: '[hн]',
		i: '[ıιi!1íĭǐîïḯịȉìỉȋīįᶖɨĩḭᴉᵢ¡İ|🕯ɪ]',
		k: '[kĸкḱǩķⱪꝃḳƙḵᶄꝁꝅʞκᴋ]',
		n: '[nηɴñń]',
		o: '[o○о0σõø🍪🥚°]',
		p: '[pр]',
		s: '[sş5$š]',
		ss: fast ? 'ss' : '(?:ss|ß)',
		t: `[${onlyLetterT}^7]`,
		u: '[υuúŭǔûṷüǘǚǜǖṳụűȕùủưứựừửữȗūṻųᶙůũṹṵᴜ]',
		x: '[xх]',
		ь: '[ьЪ]',
	};

	if (fast) {
		Object.keys(letter).forEach(key => {
			(letter as any)[key] = (letter as any)[key].replace(/[^\u0020-\u007e]/g, '');
		});
	}

	//	const anyD = '(?:d|\\|\\))';
	const anyH = '(?:h|\\|-\\|)';
	//	const anyK = '(?:k|\\|<)';
	//	const anyL = '(?:l|\\|_)';
	const anyN = '(?:n|\\|\\\\\\|)';
	const anyO = '(?:o|0|\\(\\))';
	const anyU = '(?:u|\\|_\\||\\\\/|\\(_\\))';

	//	const wordBreak = fast ? `[^a-zA-Z]` : wordBreakRU;
	//	const wordStart = `(?:^|${wordBreak})`;
	//	const wordEnd = `(?=$|${wordBreak})`;

	// sp
	//	const oó = fast ? 'o' : 'oó';

	// pr
	//	const ã = fast ? 'a' : 'aã';
	//	const á = fast ? 'a' : 'aá';

	// ro
	const ă = fast ? 'a' : 'aă';
	//	const ț = fast ? 't' : 'tț';

	// pl
	const ą = fast ? 'a' : 'aą';
	const ę = fast ? 'e' : 'eę';
	//	const ć = fast ? 'c' : 'cć';
	//	const ń = fast ? 'n' : 'nń';
	//	const ł = fast ? 'l' : 'lł';
	//	const ó = fast ? 'u' : 'uó';
	//	const ś = fast ? 's' : 'sś';

	function separeted(letters: string, separator = sep): string {
		return letters.split('').map(x => `${(letter as any)[x] || x}+`).join(`${separator}*`);
	}

	function baseSeparate(letters: string, sep: string, optional?: string) {
		return `_*${separeted(letters, sep)}${(optional ? `(?:${separeted(optional, sep)})?` : '')}_*`;
	}

	function separate(letters: string, optional?: string, separator = sep): string {
		return baseSeparate(letters, separator, optional);
	}

	function separate2(letters: string, optional?: string): string {
		return baseSeparate(letters, sep2, optional);
	}

	function alts(letters: string) {
		return letters.split('').map(x => `${(letter as any)[x] || x}+`).join('');
	}

	const badWords = [
		// english
		'c(?:[*._-]n|u[*._-]|n[*])ts*', // cunt
		separate('cunt', 's'),
		'cunt(?:bo[iy]s?|lord|muffin|bags?)',
		`c${anyU}${anyN}t`,
		`c +${anyU} +${anyN} +t`,
		'c[.]unx?t',
		'cvnts?',
		'cxunt[sz]?',
		separate('fagot', 's'), // faggot
		separate('faggot', 's'),
		'f[ae]ggets?',
		'faguette',
		'fxaggots?',
		'fa[*]{2,}ots?',
		'f[a4][g69]{2,}[o0][t7]s',
		'(?<!ojos |son )negr[o0]s', // nigger
		//	'negr0s',
		'(?:black|stfu) negros?',
		'negros? (?:be|die|are|is|everywhere)',
		'negr[.]os',
		'n[1i!*]?[g3]{2,}[eo]r[sz]?',
		'n[1i!*](?:qg|gq)[e3]r[sz]?',
		'n[1i!*]gg?r?[e3](?:rs?|st)?',
		'niges+t+',
		`n[1i!*](?:ggr|g+ah?|${letter.b}{2}a)s?`,
		`ni${sep2}{2}a`,
		`n${sep2}(?:gg|bb)(?:as?|ers?)`,
		'n *i *g *g *e *s *t',
		'nigg[sy]',
		'niqqer',
		'niggurs?',
		'nig(?:ro|let)',
		separate('niger', 's'),
		separate('nigger', 's'),
		//	separate('nigga', 's'),
		`nig:[a-z]+:ger`,
		'ngigers?',
		'niggars?',
		'nigx?gx?ers?',
		'nyggas?',
		'n[i1]bbers?',
		'n[i1][g69]{2,}([e3]r|a)s?',
		'n [i1|] b b a',
		//	'7igga',
		//	'niqqas?',
		'ni9{2,}ers?',
		//	'nig a',
		'nya?-?ggers?',
		'knee+gur+',
		'n0*i0*g0*g0*a',
		'retard(?:s|ed|ads)?',
		separate('retard', 's'),
		'wh[o0*]re+s?', // whore
		'w\\Shore',
		'w *h *o *r *es?',
		'whorae',
		`w${anyH}${anyO}res?`,
		`w +${anyH} +${anyO} +r +es?`,
		'austic hore',
		// dutch
		'hoer', // whore
		// portuguese
		'p+[uv*]+t+a+[sh]?', // puta - whore
		'p[uv]+tazoh?', // puta
		`p${sep2}?u${sep2}?t${sep2}?ah*`,
		'p +u +t +a', // whore
		'p[v¡]to', // misspelled "puto"
		'putaria+', // whore
		'ptazos',
		// italian
		'baldracc(?:a|he)', // whore
		'frocio?', // fags
		'fregna', // cunt
		'negraccio', // nigger
		'puttan(?:[ae]+s?|at[ae])', // whore
		'mignott[ae]', // whore
		'sgualdrin[ae]', // whore
		'fotzen?', // cunt
		'schwuchteln?', // faggot
		'neger', // nigger
		// russian
		'pidor[sy]?', // faggot
		'pizdec+\\S?',
	];

	const badWordsForeign = [
		// romanian

		// polish
		'huj ?pizda', // dick cunt
		`pi[z*]d[${ą}${ă}${ę}y]`, // cunt (also romanian)
		'peda(?:le|lsk(?:ie|im|i|a)?)', // fag
		// czech */
		...(fast ? [] : [
			'piča', // cunt
		]),
		// turkish
		...(fast ? [] : [
			'amc[ıI]k', // cunt
		]),
		// russian
		'pisda', // cunt
		'ф[аэе]нт[ае][зс]и *.? *т..н', //fantasy town
		...(fast ? [] : [
			'бл[*]{2,}ь', // whore
			'б[л*]я(?:.ь|[яа]*)', // whore
			`б(?:л${sep2}|${sep2}я+|${sep2}{2})ть`, // whore
			'бл[эая]ть', // whore
			'б[*]+[ья]+', // whore
			separate2('заебал'), // whore
			separate2('бля'), // whore
			'з[а_*]еб[а_*]ли?', // whore
			'б *л *я', // whore
			`ш${sep2}?л${sep2}?ю${sep2}?(шк[аa]+|[хx]и|[хx][аa]+)`, // slut / whore
			'ниггеров', // niggers
			'кунт', // cunt (phonetic)
		]),
		// en
		'\\|\\\\\\| *[i1] *[g9] *[g9] *e *rs?', // nigger
		`\\/\\|\\/iggers?`,
		`w${letter.h}${letter.o}r${letter.e}`, // whore
		// japanese

	];

	const badWordsOther = [
		'rapechild',
		'^negros[.!?]*$', // nigger
		'f[a@]+[g3]+[eou0i]ts?\\b', // faggot
		'fags?\\b',
		'\\bfag(?:g|o)ot',
		`(?:^| )${alts('cunt')}(?: |$)`, // cunt
		//	`(?:^| )${alts('nigga')}(?: |$)`, // nigga
		`(?:^| )${alts('nigger')}(?: |$)`, // nigger
		//	'(?:^| )n[i1][g69]{2,}[a4][s5]?(?: |$)', // nigga
		`(?:^| )👃unts?(?: |$)`, // cunt
		`(?:^| )${alts('nigger')}(?: |$)`, // nigger
		'nigger',
		'childrapist', // rape
		'f[ae]nt[ae]sy *.? *t..n', //fantasy town
	];

	const badWordsSpecific = [
		'\\bgRAPE\\b',
	];

	return { all: badWords, foreign: badWordsForeign, other: badWordsOther, specific: badWordsSpecific };
}

if (DEVELOPMENT && false) {
	(function () {
		const words = createBadWords(true);
		let failed = 0;

		for (const phrase of [...words.all, ...words.other, ...words.foreign, ...words.specific]) {
			if (!isAscii(phrase)) {
				console.log(`not ascii: "${phrase}" [${charsToCodes(phrase).join(', ')}]`);
				failed++;
			}
		}

		console.log('failed: ', failed);
	})();
}

export function isAscii(text: string) {
	return /^[\u0020-\u007e]+$/i.test(text);
}

const unicode = createBadWords(false);
const ascii = createBadWords(true);

function tryRegex(value: string, flags: string) {
	try {
		return new RegExp(value, flags);
	} catch (error) {
		if (isErrorAlike(error)) {
			console.error(error.message);
		}
		return new RegExp(/(?!.*)/);
	}
}

const replaceRegex = (values: string[]) => tryRegex(`\\b(?:${values.join('|')})\\b`, 'ugi');
const replaceRegexRU = (values: string[]) => tryRegex(`${wordStartRU}(?:${values.join('|')})${wordEndRU}`, 'ugi');
const replaceRegexOther = (values: string[]) => tryRegex(`(?:${values.join('|')})`, 'ugi');
const replaceRegexSpecific = (values: string[]) => tryRegex(`(?:${values.join('|')})`, 'ug');

const testRegex = (values: string[]) => tryRegex(`\\b(?:${values.join('|')})\\b`, 'ui');
const testRegexRU = (values: string[]) => tryRegex(`${wordStartRU}(?:${values.join('|')})${wordEndRU}`, 'ui');
const testRegexOther = (values: string[]) => tryRegex(`(?:${values.join('|')})`, 'ui');
const testRegexSpecific = (values: string[]) => tryRegex(`(?:${values.join('|')})`, 'u');

const regexReplace = replaceRegex(unicode.all);
const regexReplaceRU = replaceRegexRU(unicode.foreign);
const regexReplaceOther = replaceRegexOther(unicode.other);
const regexReplaceSpecific = replaceRegexSpecific(unicode.specific);

const regexReplaceFast = replaceRegex(ascii.all);
const regexReplaceRUFast = replaceRegexRU(ascii.foreign);
const regexReplaceOtherFast = replaceRegexOther(ascii.other);
const regexReplaceSpecificFast = replaceRegexSpecific(ascii.specific);

const regexTest = testRegex(unicode.all);
const regexTestRU = testRegexRU(unicode.foreign);
const regexTestOther = testRegexOther(unicode.other);
const regexTestSpecific = testRegexSpecific(unicode.specific);

const regexTestFast = testRegex(ascii.all);
const regexTestRUFast = testRegexRU(ascii.foreign);
const regexTestOtherFast = testRegexOther(ascii.other);
const regexTestSpecificFast = testRegexSpecific(ascii.specific);

const regexReplaceRUSingle = tryRegex(`${unicode.foreign.join('|')}`, 'ugi');
const regexReplacePartial = tryRegex(`${[
	...unicode.all, ...unicode.foreign, ...unicode.other, ...unicode.specific
].join('|')}`, 'ugi');

type Replacer = (match: string) => string;

const defaultReplacer: Replacer = match => repeat('*', match.length);
const createReplacerRU = (replacer = defaultReplacer): Replacer => match => match.replace(regexReplaceRUSingle, replacer);

function canUseFast(text: string) {
	return isAscii(text);
}

function slowReplace(text: string, replacer: Replacer, replacerRU: Replacer) {
	return text
		.replace(regexReplace, replacer)
		.replace(regexReplaceRU, replacerRU)
		.replace(regexReplaceOther, replacer)
		.replace(regexReplaceSpecific, replacer);
}

function fastReplace(text: string, replacer: Replacer, replacerRU: Replacer) {
	return text
		.replace(regexReplaceFast, replacer)
		.replace(regexReplaceRUFast, replacerRU)
		.replace(regexReplaceOtherFast, replacer)
		.replace(regexReplaceSpecificFast, replacer);
}

export function createFilter(replacer = defaultReplacer) {
	const replacerRU = createReplacerRU(replacer);

	return (text: string) => canUseFast(text) ?
		fastReplace(text, replacer, replacerRU) :
		slowReplace(text, replacer, replacerRU);
}

function slowTest(text: string) {
	return regexTest.test(text) ||
		regexTestRU.test(text) ||
		regexTestOther.test(text) ||
		regexTestSpecific.test(text);
}

function fastTest(text: string) {
	return regexTestFast.test(text) ||
		regexTestRUFast.test(text) ||
		regexTestOtherFast.test(text) ||
		regexTestSpecificFast.test(text);
}

export function hasBadWords(text: string) {
	return canUseFast(text) ? fastTest(text) : slowTest(text);
}

export const filterBadWords = createFilter();

export function filterName(name: string) {
	const filtered = filterBadWords(name);
	return name === filtered ? name : repeat('*', name.length);
}

export function filterBadWordsPartial(text: string, replacer = defaultReplacer): string {
	return text.replace(regexReplacePartial, replacer);
}

export function findMatch(text: string): string | undefined {
	return unicode.all.find(x => (tryRegex(`\\b(?:${x})\\b`, 'ui')).test(text))
		|| unicode.foreign.find(x => (tryRegex(`${wordStartRU}(?:${x})${wordEndRU}`, 'ui')).test(text))
		|| unicode.other.find(x => (tryRegex(`${x}`, 'u')).test(text))
		|| unicode.specific.find(x => (tryRegex(`${x}`, 'u')).test(text));
}

export function createMatchEntries() {
	return [
		...unicode.all.map(line => ({ line, regex: tryRegex(`\\b(?:${line})\\b`, 'ui') })),
		...unicode.foreign.map(line => ({ line, regex: tryRegex(`${wordStartRU}(?:${line})${wordEndRU}`, 'ui') })),
		...unicode.other.map(line => ({ line, regex: tryRegex(line, 'ui') })),
		...unicode.specific.map(line => ({ line, regex: tryRegex(line, 'u') })),
	];
}
