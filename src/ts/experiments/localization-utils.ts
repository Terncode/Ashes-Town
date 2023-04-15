import * as fs from 'fs';
import * as path from 'path';
import { LocalizedText } from '../common/localization';

interface LineCharIndex {
	row: number;
	column: number;
}
export interface LocaleDefine {
	define: LocalizedText;
	varName: string | null;
	location: string;
	raw: string;
	start: LineCharIndex;
	end: LineCharIndex;
}


export function extractLocalization(lines: string[], fileLocation: string) {
	const looks = ['DefinedLocalization.define', '/*DefLang*/' ];
	const fileDef: LocaleDefine[] = [];
	for (let i = 0; i < lines.length; i++) {
		for (const look of looks) {
			processLine(lines, i, look, fileLocation, fileDef);
		}
	}
	return fileDef;
}

function getVariableName(lines: string[], linesIndex: number, stringIndex: number) {
	let line = lines[linesIndex];
	let write = false;
	let stringBuilder: string[] = [];
	while (true) {
		const chr = line[stringIndex];
		stringIndex--;
		if (chr === ';') {
			break;
		} else if (chr === '=') {
			write = true;
		} else if (chr === ' ') {
			if (write && stringBuilder.length) {
				break;
			}
		} else if (write) {
			stringBuilder.push(chr);
		}

		if (0 > stringIndex) {
			linesIndex--;
			line = lines[linesIndex];
			if (!line) break;
			stringIndex = line.length - 1;
		}

	}
	const varName = stringBuilder.reverse().join('');
	return varName || null;
}

function getDefinition(lines: string[], linesIndex: number, stringIndex: number, fileLocation: string): LocaleDefine | null {
	const varName = getVariableName(lines, linesIndex, stringIndex);

	let line = lines[linesIndex];
	let stringBuilder: string[] = [];
	let leftBracket = 0;

	let start: LineCharIndex | null = null;
	let end: LineCharIndex | null = null;

	while (true) {
		const char = line[stringIndex];
		stringBuilder.push(char);

		stringIndex++;
		if (char === '{') {
			if (leftBracket === 0) {
				start = {
					column: stringIndex,
					row: linesIndex
				};
			}
			leftBracket++;
		} else if (char === '}') {
			leftBracket--;
			if (leftBracket === 0) {
				end = {
					column: stringIndex,
					row: linesIndex
				};
				break;
			}
		}

		if (line.length < stringIndex) {
			linesIndex++;
			line = lines[linesIndex];
			if (!line) break;
			if (stringBuilder.length) {
				stringBuilder.push('\n');
			}
			stringIndex = 0;
		}
	}
	const raw = stringBuilder.join('').trim();
	let defineRaw = raw.substr(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
	const match = defineRaw.match(/\${([\w\d\\[\]\\.]+)}/g);
	if (match) {
		for (const raw of match) {
			defineRaw = defineRaw.replace(raw, `VAR{${raw.substring(2, raw.length - 1)}}`);
		}
	}
	const body = `return ${defineRaw}`;

	const define = new Function('require', 'global', 'globalThis', 'window', body)() as LocalizedText;
	if (!define) throw new Error('Unable to get defined');
	return {
		define,
		varName,
		raw: defineRaw,
		location: fileLocation,
		start: start as LineCharIndex,
		end: end as LineCharIndex
	};
}

export function processLine(lines: string[], i: number, look: string, fileLocation: string, fileDef: LocaleDefine[]) {
	let lastIndex = 0;
	while (true) {
		const line = lines[i];
		if (line.startsWith('//')) {
			break;
		}
		const index = line.indexOf(look, lastIndex);
		if (index !== -1) {
			const charIndex = index + look.length;
			try {
				const def = getDefinition(lines, i, charIndex, `${fileLocation}:${i}:${charIndex}`);
				if (def) {
					fileDef.push(def);
				}
			} catch (error) {
				console.log(`${fileLocation}:${i}\nUnable to parse: ${line}\n`);
			}
			lastIndex = charIndex;
		} else {
			break;
		}
	}
}

export function processDirLocale(pathStr: string, onFile: (lines: string[], path: string) => void) {
	if (pathStr.startsWith('src/ts/experiments')) return;
	const files = fs.readdirSync(pathStr, { withFileTypes: true });
	for (const file of files) {
		const filePath = path.join(pathStr, file.name);

		if (file.isDirectory()) {
			processDirLocale(filePath, onFile);
		} else if (file.isFile()) {
			if (file.name.endsWith('.ts') && !file.name.endsWith('spec.ts')) {
				const lines = fs.readFileSync(filePath, 'utf-8').split('\n');
				onFile(lines, filePath);
			}
		} else {
			console.log(`File not supported ${pathStr}`);
		}
	}
}

