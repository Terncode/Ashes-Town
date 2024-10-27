
export const otherChars = 'ąăãçćıłńęśóöøğüțţťżź';
export const wordBreakRU = `[^a-zA-Z\u0400-\u04FF${otherChars}}]`;
export const wordStartRU = `(?:^|${wordBreakRU})`;
export const wordEndRU = `(?=$|${wordBreakRU})`;

export function createRegexUtils(fast: boolean) {

	const onlyLetterT = fast ? 't' : 'tţțťтᴛ';

	const letters = {
		a: '[aаáα@4åα]',
		b: '[bв🅱ьЪ]',
		c: '[cсćčçḉĉɕċƈȼ¢ς©ᴄ<]',
		e: '[eе3єεęėëê€é]',
		d: '[dgд]',
		f: '[fғƒꜰ]',
		g: '[gɢ6]',
		h: '[hн]',
		i: '[ıιi!1íĭǐîïḯịȉìỉȋīįᶖɨĩḭᴉᵢ¡İ|🕯ɪ]',
		k: '[kĸкḱǩķⱪꝃḳƙḵᶄꝁꝅʞκᴋ]',
		n: '[nηɴñńп]',
		o: '[o○о0σõø🍪🥚°]',
		p: '[pр]',
		s: '[sş5$š]',
		ss: fast ? 'ss' : '(?:ss|ß)',
		t: `[${onlyLetterT}^7]`,
		r: '[гr]',
		u: '[υuúŭǔûṷüǘǚǜǖṳụűȕùủưứựừửữȗūṻųᶙůũṹṵᴜ]',
		x: '[xх]',
		ь: '[ьЪ]',
		m: '[мm]',
		з: '[з3]',
		и: '[иn1i]',
		л: '[лпn1il]',
		б: '[бb6]',
		w: '[wш]',
		ч: '[4ч]',
		y: '[уy]',
		dash: '[-—]',
	};

	const letters2 = {
		ă: fast ? 'a' : 'aă',
		ą: fast ? 'a' : 'aą',
		ę: fast ? 'e' : 'eę',
		oó: fast ? 'o' : 'oó',
		ã: fast ? 'a' : 'aã',
		á: fast ? 'a' : 'aá',
		ț: fast ? 't' : 'tț',
		ć: fast ? 'c' : 'cć',
		ń: fast ? 'n' : 'nń',
		ł: fast ? 'l' : 'lł',
		ó: fast ? 'u' : 'uó',
		ś: fast ? 's' : 'sś',
	};

	const RegexAnyD = '(?:d|\\|\\))';
	const regexAnyH = '(?:h|\\|-\\|)';
	const RegexAnyK = '(?:k|\\|<)';
	const RegexAnyL = '(?:l|\\|_)';
	const regexAnyN = '(?:n|\\|\\\\\\|)';
	const regexAnyO = '(?:o|0|\\(\\))';
	const regexAnyU = '(?:u|\\|_\\||\\\\/|\\(_\\))';

	const wordBreak = fast ? `[^a-zA-Z]` : wordBreakRU;
	const wordStart = `(?:^|${wordBreak})`;
	const wordEnd = `(?=$|${wordBreak})`;


	return {
		wordBreak,
		wordStart,
		wordEnd,
		onlyLetterT,
		otherChars,
		wordBreakRU,
		wordStartRU,
		wordEndRU,
		letters,
		letters2,
		RegexAnyD,
		regexAnyH,
		RegexAnyK,
		RegexAnyL,
		regexAnyN,
		regexAnyO,
		regexAnyU,
	};
}

