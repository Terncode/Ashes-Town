(global as any).BETA = true;
(global as any).DEVELOPMENT = true;
(global as any).SERVER = true;
(global as any).TESTS = false;
import { fromByteArray } from 'base64-js';
import * as fs from 'fs';
import * as path from 'path';
import { argv } from 'yargs';
import { REGION_SIZE } from '../common/constants';
import { camelCase } from '../lodash';
import { deserializeMapEverything, SerializedMap } from '../server/serverMap';
import { generateAddable, guessFileLocation } from './map-converter';

const mapPath = `./src/ts/server/maps`;

interface TemplateData {
    id: string;
    fnName: string;
    fileName: string;
    imports: string;
    width: string;
    height: string;
    tilesData: string;
    mapDataCode: string;
}

const template = (data: TemplateData) => [
	`// Auto generated file from "${data.fileName}"`,
	``,
	`import * as entities from '../../common/entities';`,
	`import { World } from '../world';`,
	`import { ServerEntity, ServerMap, MapUsage } from '../serverInterfaces';`,
	`import { createServerMap, deserializeMap } from '../serverMap';`,
	`import { MapType, TileType } from '../../common/interfaces';${data.imports}`,
	``,
	`const mapData = { width: ${data.width}, height: ${data.height}, tiles: '${data.tilesData}' };`,
	`//const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', '${data.id}.json'), 'utf8'));`,
	``,
	``,
	`export function ${data.fnName}(world: World): ServerMap {`,
	`	const map = createServerMap('${data.id.replace(/ |-/, '_')}' as any, // TOFIX: add map id to interface`,
	`		MapType.None, ${data.width}, ${data.height}, TileType.None, MapUsage.Public);`,
	`	const add = (entity: ServerEntity) => world.addEntity(entity, map);`,
	``,
	`	deserializeMap(map, mapData);`,
	``,
	data.mapDataCode,
	``,
	`	return map;`,
	`}`,
	``,
];

function getFileName() {
	let fileName = argv._[0];
	fileName = fileName && typeof fileName !== 'string' ? fileName.toString() : fileName;
	return fileName;
}


function generateTile(data: SerializedMap) {
	const buffer = [];

	for (let i = 0; i < data.tiles.length; i++) {
		const tile = data.tiles[i];
		let count = 1;

		while (data.tiles.length > (i + 1) && data.tiles[i + 1] === tile && count < 255) {
			count++;
			i++;
		}

		buffer.push(count, tile);
	}

	return fromByteArray(new Uint8Array(buffer));
}

function main() {
	const fileName = getFileName();
	if (!fileName) {
		console.log(`File name was not provided! suffix you command with file name."`);
		process.exit(1);
	}
	const fileLocation = guessFileLocation(fileName, 'map-saves', 'atmap');
	if (!fileLocation) {
		console.log(`File ${fileName} was not found!`);
		process.exit(1);
	}

	const data = deserializeMapEverything(new Uint8Array(fs.readFileSync(fileLocation))) ;
	const suffix = '.ts';
	let mapName = data.mapName ? data.mapName : 'mainMap';

	const dir = fs.readdirSync(mapPath);
	const fixName = (name: string) => name.toLowerCase().endsWith('map') ? name : `${name}Map`;
	let id = fixName(mapName);
	let fileNameDump = `${id}${suffix}`;
	let i = 1;
	while (dir.includes(fileNameDump)) {
		const end = mapName.endsWith('Map');
		const name = mapName.substring(0, end ? mapName.length - 3 : mapName.length);
		id = `${fixName(`${name}-${i++}`)}`;
		fileNameDump = `${id}${suffix}`;
	}

	const width =  Math.round(data.width / REGION_SIZE);
	const height = Math.round(data.height / REGION_SIZE);

	const mapData = generateAddable(data.entities);

	let imports = '';
	if (mapData.missingEntity) {
		imports += `\nimport { mockPaletteManager } from '../../common/ponyInfo';`;
	}
	if (mapData.hasFlipped) {
		imports += `\nimport { setFacingRight } from '../../common/entityUtils';`;
	}

	const tilesData = generateTile(data);

	const fnName = camelCase(`create_${id.replace(/-/g,'_')}`);

	const templateData: TemplateData = {
		fnName,
		height: height.toString(),
		width: width.toString(),
		fileName,
		id,
		mapDataCode: mapData.code,
		imports,
		tilesData,
	};

	const pathStr = path.join('src', 'ts','server', 'maps', fileNameDump);
	fs.writeFileSync(pathStr, template(templateData).join('\n'));
	console.log(`File generated under: ${pathStr}`);
}

main();
