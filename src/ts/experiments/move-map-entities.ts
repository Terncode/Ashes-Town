import { readdirSync, readFileSync, writeFileSync } from 'fs';
import * as path from 'path';
import { argv } from 'yargs';
import { REGION_SIZE } from '../common/constants';
import { escapeRegExp } from '../lodash';

const mapPath = `./src/ts/server/maps`;
const everything = argv._.includes('everything');
const regEx = everything ? /[a-zA-Z_$][a-zA-Z0-9_$]\[?\d*?\]?\((\d+\.?[\d]*), *(\d+\.?[\d]*)/ : /add\( ?entities\.([a-zA-Z\d]+\[?\d*?\]?)\((\d+\.?[\d]*),?([\s]*[\d]*\.?[\d]*)/;

function readMap(mapName: string) {
	try {
		const joinedPath = path.join(mapPath, mapName);
		const readFile = readFileSync(joinedPath, 'utf-8');
		return readFile.split('\n');
	} catch (error) {
		console.error(error);
		console.error(`Unable to read file ${mapName}`);
		process.exit(1);
	}
}

function getMapSize(lines: string[]) {
	const reg = /createServerMap\(['"`][\w\d.-]*['"`], +?[\w\d.]*, +?([\w\d.]*), +?([\w\d.]*), +?[\w\d.]*(, +?[\w\d.]*)?\)/;
	const createMap = lines.filter(line => reg.test(line));
	if (createMap.length === 1) {
		const line = createMap[0].trim();
		const match = line.match(reg);
		if (match && match[1] && match[2]) {
			const regionsXVar = match[1];
			const regionsYVar = match[2];
			const getNumber = (lookup: string) => {
				let number = parseFloat(lookup);
				if (isNaN(number)) {
					const reg = new RegExp(`${escapeRegExp(lookup)} *?= *?(\\d+)`);
					const line = lines.find(line => reg.test(line));
					if (line) {
						const match = line.match(reg);
						if (match) {
							const value = match[1];
							return parseFloat(value);
						}
					}
				}
				return number;
			};
			const regionsX = getNumber(regionsXVar);
			const regionsY = getNumber(regionsYVar);

			if (!isNaN(regionsX) && !isNaN(regionsY)) {
				return [regionsX * REGION_SIZE, regionsY * REGION_SIZE];
			}
		}
	}
	return null;
}

function main() {
	const mapName = argv._[0] as string;
	const shiftX = argv._[1];
	const shiftY = argv._[2];

	if (mapName == null || shiftX === null || shiftY == null) {
		console.error('Invalid arguments provide `mapName shiftX shiftY`');
		process.exit(1);
	}

	const actualMapName = mapName.endsWith('ts') ? mapName : `${mapName}.ts`;
	const lines = readMap(actualMapName);

	const size = getMapSize(lines);
	let count = 0;
	let outOfBounds = 0;
	let outOfBoundsWarnLimit = 10;
	for (let i = 0; i < lines.length; i++) {
		const match = lines[i].match(regEx);
		if (match) {
			let x = 0;
			let y = 0;
			if (everything) {
				let x = parseFloat(match[1]);
				let y = parseFloat(match[2]);

				if (isNaN(x) || isNaN(y)) {
					continue;
				}

				x += shiftX;
				y += shiftY;
				count++;
				const brackets = lines[i].match(/\(\d+\.?[\d]*, *\d+\.?[\d]*/);
				if (brackets && brackets[0]) {
					lines[i] = lines[i].replace(brackets[0], `(${x}, ${y}`);
				} else {
					lines[i] = lines[i].replace(match[1], x.toString());
					lines[i] = lines[i].replace(match[2], y.toString());

				}
			} else {
				const entity = match[1];
				let x = parseFloat(match[2]);
				let y = parseFloat(match[3]);

				if (isNaN(x) || isNaN(y)) {
					continue;
				}

				x += shiftX;
				y += shiftY;
				count++;
				lines[i] = lines[i].replace(match[0],`add(entities.${entity}(${x}, ${y}));`);
			}

			if (outOfBounds < outOfBoundsWarnLimit + 1) {
				if (x < 0 || y < 0) {
					console.log(`Entity shifted out of bounds X:${x} Y:${y}`);
					outOfBounds++;
				} else if (size && (x > size[0] || y > size[1])) {
					console.log(`Entity shifted out of bounds X:${x} Y:${y} (${size[0]}, ${size[1]})`);
					outOfBounds++;
				}
				if (outOfBounds === outOfBoundsWarnLimit) {
					console.log('\nToo many out of bounds errors to display...\n');
					outOfBounds++;
				}
			}
		}
	}

	const dir = new Set(readdirSync(mapPath));
	let i = 0;
	let saveName = actualMapName;
	while (dir.has(saveName)) {
		saveName = `moved-${i++}-${actualMapName}`;
	}
	const joinedPath = path.join(mapPath, saveName);
	writeFileSync(joinedPath, lines.join('\n'), 'utf8');
	console.log(`Shifted ${count} entities to map ${saveName}`);

}

main();
