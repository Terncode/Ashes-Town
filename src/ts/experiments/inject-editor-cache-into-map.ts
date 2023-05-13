(global as any).BETA = true;
(global as any).DEVELOPMENT = true;
(global as any).SERVER = true;
(global as any).TESTS = false;
import * as fs from 'fs';
import { argv } from 'yargs';
import * as path from 'path';

import { generateAddable, guessFileLocation } from './map-converter';
import { deserializeEditorCache } from '../server/serverMap';


function getFileNames() {
	return [argv._[0], argv._[1]].map(fn => fn && typeof fn !== 'string' ? fn.toString() : fn).filter(m => m);
}

function getMapPath(map: string) {
	map = map.endsWith('ts') ? map : `${map}.ts`;
	return path.join('src','ts','server','maps', `${map}`);
}


function main() {
	const fileNames = getFileNames();
	if (fileNames.length !== 2) {
		console.log(`Incorrectly provided map name! suffix you command with [file, map] name."`);
		process.exit(1);
	}
	const fileLocation = guessFileLocation(fileNames[0], 'map-saves-cache', 'atcachemap');
	if (!fileLocation) {
		console.log(`File ${fileNames[0]} was not found!`);
		process.exit(1);
	}
	const mapPath = getMapPath(fileNames[1]);
	if (!fs.existsSync(mapPath)) {
		console.log(`Map ${fileNames[1]} was not found!`);
		process.exit(1);
	}
	const code = fs.readFileSync(mapPath, 'utf-8');
	const lines = code.split('\n');
	let mapCreateLine = -1;
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (/export function create[a-zA-Z_$][a-zA-Z0-9_$]+\(world: World*/.test(line)) {
			mapCreateLine = i;
		}
	}
	if (mapCreateLine === 1) {
		console.log(`Map ${fileNames[1]} not supported!`);
		process.exit(1);
	}
	const codeBuilder: { header: string[], injectable: string[], footer: string[]} = {
		header: [],
		injectable: [],
		footer: [],
	};

	let leftBracket = 0;
	let headerStart = -1;
	let indent = 0;
	leg:
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (i >= mapCreateLine) {
			if (headerStart === -1 && line.includes('return') || line.includes('map.controllers')) {
				headerStart = i;
				indent = 0;
				for (let j = 0; j < line.length; j++) {
					if (line.charAt(j) === '\t') {
						indent++;
					} else {
						break;
					}
				}

			}
			for (let j = 0; j < line.length; j++) {
				const chr = line.charAt(j);
				if (chr === '{') {
					leftBracket++;
				}
				if (chr === '}') {
					leftBracket--;
					if (leftBracket === 0) {
						const kk = headerStart === -1 ? i : headerStart;
						for (let k = headerStart; k < i; k++) {
							codeBuilder.header.pop();
						}

						for (let k = kk; k < lines.length; k++) {
							codeBuilder.footer.push(lines[k]);
						}
						break leg;
					}
				}
			}
		}
		codeBuilder.header.push(line);
	}

	const strIndent = `\t`.repeat(indent);

	const buffer = new Uint8Array(fs.readFileSync(fileLocation, ));

	const data = deserializeEditorCache(buffer);
	const addable = generateAddable(data.entities, strIndent);
	codeBuilder.injectable.push('');
	codeBuilder.injectable.push(`${strIndent} // Start of generated code from injectable`);
	codeBuilder.injectable.push('');
	const generatedLines = addable.code.split('\n');
	for (let i = 0; i < generatedLines.length; i++) {
		codeBuilder.injectable.push(generatedLines[i]);
	}
	codeBuilder.injectable.push(`${strIndent}// End of generated code from injectable`);
	codeBuilder.injectable.push('');
	const builtCode = `${codeBuilder.header.join('\n')}${codeBuilder.injectable.join('\n')}\n${codeBuilder.footer.join('\n')}`;
	fs.writeFileSync(mapPath, builtCode);
	console.log(`Added ${builtCode.split('\n').length - lines.length} Lines`);
}

main();
