import { argv } from '../server/argv';
import fs from 'fs';
import { extractLocalization, LocaleDefine, processDirLocale } from './localization-utils';

interface LocaleParser {
	location: string;
	varName: string | null;
	original: string;
	translation: string;
}

interface LocalizationParsed {
    created: string | null;
    ejectorVersion: string | null;
    gameVersion: string | null;
    langFullName: string | null;
    langSmallName: string | null;
    locale: LocaleParser[];
}

export function extractValue(value?: string) {
	if (value) {
		const clean = value.trim();
		const index = clean.indexOf(':') + 1;
		return clean.substring(index).trim();
	}
	return null;
}

function parseFile(lines: string[]) {
	const locale: LocalizationParsed = {
		created: extractValue(lines.find(l => l.startsWith('created:'))),
		ejectorVersion: extractValue(lines.find(l => l.startsWith('ejector-version:'))),
		gameVersion: extractValue(lines.find(l => l.startsWith('game-version:'))),
		langFullName: extractValue(lines.find(l => l.startsWith('LANG-FULL-NAME:'))),
		langSmallName: extractValue(lines.find(l => l.startsWith('LANG-SHORT-NAME:'))),
		locale: []
	};

	let searching: Partial<LocaleParser> = {};

	const pushIfFinished = () => {
		if (searching.location && searching.original && searching.translation) {
			locale.locale.push(searching as LocaleParser);
		}
	};
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i].trim();
		if (line.startsWith('location')) {
			pushIfFinished();
			const location = extractValue(line) || '';
			const varNameMatch = location.match(/\[([\w\d\\[\]]+)\]/);
			let varName: string | null = null;
			let varReplace = '';
			if (varNameMatch) {
				varReplace = varNameMatch[0];
				varName = varNameMatch[1];
			}
			searching = {
				location: location.replace(varReplace, '').trim(),
				original: '',
				translation: '',
				varName,
			};
		} else if (line.startsWith('original')) {
			if (searching.original) {
				searching.original += `\n${extractValue(line)}`;
			} else {
				searching.original = extractValue(line) || '';
			}
		} else if (line.startsWith('TRANSLATION')) {
			if (searching.translation) {
				searching.translation += `\\n${extractValue(line)}`;
			} else {
				searching.translation = extractValue(line) || '';
			}
		}
	}
	pushIfFinished();
	return locale;
}

function enquoteIt(value: string) {
	if (value.includes('\'')) {
		return `\`${value.replace(/`/g, '\\`')}\``;
	} else {
		return `'${value}'`;
	}
}

function getValueKey(key: string) {
	return /^[a-z]+$/.test(key) ? key : enquoteIt(key);
}

function createJSONkey(key: string, value: string) {
	return `${getValueKey(key)}: ${enquoteIt(value)}`;
}

function check(localeParser: LocaleParser, localeDefine: LocaleDefine) {
	return localeParser.varName === localeDefine.varName && localeParser.original === localeDefine.define.default;
}

function findExact(locale: LocalizationParsed, def: LocaleDefine) {
	return locale.locale.find(l => l.location.split(':').shift() === def.location.split(':').shift() && check(l, def));
}

function findPartial(locale: LocalizationParsed, def: LocaleDefine) {
	return locale.locale.find(l => l.location.split(':').shift() === def.location.split(':').shift()!.split('/').pop() && check(l, def));
}

function fixVariables(line: string) {
	const reg = /VAR{([\w\d]+)}/g;
	const match = line.match(reg);
	if (match) {
		for (const rep of match) {
			const m = rep.match(/VAR{([\w\d]+)}/);
			line = line.replace(rep, `\${${m![1]}}`);
		}
	}
	return line;
}

function findValueSeparationComma(str: string) {
	let comma = str.indexOf(',', 0);
	const cr = (quote: string) => [str.indexOf(quote), quote];
	const quote = [cr('"'), cr("'"), cr('`')].filter(e => e[0] !== -1).sort((a, b) => a[0] > b[0] ? 1: -1 )[0][1];
	let i = comma - 1;
	while (true) {
		const chr = str[i];
		if (chr === quote) {
			return comma;
		} else if (chr === ' ') {
			i++;
		} else {
			comma = str.indexOf(',', comma + 1);
			if (comma === -1) {
				return str.indexOf(',', 0);
			}
			i = comma - 1;
		}
	}
}

function main() {
	const fileName = argv._[0] as string;
	const lines = fs.readFileSync(`./${fileName}`, 'utf8').split('\n');
	const locale = parseFile(lines);
	let count = 0;
	processDirLocale('./src/ts', (lines, filePath) => {
		const defs = extractLocalization(lines, filePath);
		let content = lines.join('\n');
		if (defs.length) {
			for (const def of defs) {
				const currentTranslatedLocale = findExact(locale, def) || findPartial(locale, def);
				if (currentTranslatedLocale) {
					const key = getValueKey(locale.langSmallName!);
					const tr = fixVariables(currentTranslatedLocale.translation);
					if (def.define[key]) {
						def.define[key] = tr;
						content = content.replace(def.define[key]!, tr);
					} else {
						const comma = findValueSeparationComma(def.raw);
						let patternBuilder: string[] = [];
						let i = 1;
						while (true) {
							const chr = def.raw[comma + i];
							if (chr === ' ' || chr === '\n' || chr === '\t') {
								patternBuilder.push(chr);
								i++;
							} else {
								break;
							}
						}
						const pattern = patternBuilder.join('');
						const insertion = createJSONkey(locale.langSmallName!, tr);
						const newString = `${def.raw.substr(0, comma)},${pattern}${insertion}${def.raw.substr(comma)}`;
						content = content.replace(def.raw, newString);
					}
				} else {
					console.warn(`Unable to locale mapping: "${fixVariables(def.define.default).trim()}"`);
				}
			}
			fs.writeFileSync(filePath, content);
			count++;
			// for (let i = 0; i < defs.length; i++) {
			// 	console.log(defs[i].raw);
			// 	for (let j = defs[i].start.row; j < defs[i].end.row + 1; j++) {
			// 		let msg = '';
			// 		if (defs[i].start.row === j) {
			// 			msg = lines[j].substring(defs[i].start.column - 1);
			// 		} else if (defs[i].end.row === j) {
			// 			msg = lines[j].substring(0, defs[i].end.column);
			// 		} else {
			// 			msg = lines[j];
			// 		}
			// 		console.log(msg);
			// 	}
			// }
		}
	});
	console.log(`Injection done. Modified ${count} files`);
}

main();

