import { fromByteArray } from "base64-js";
import * as fs from "fs";
import { escapeRegExp, flatten } from "lodash";
import { argv } from "yargs";
import { REGION_SIZE } from "../common/constants";
import { camelCase } from "../lodash";
import { SerializedMap } from "../server/mapSaving";

const lineBreak = 10;
const mapPath = `./src/ts/server/maps`;

interface TemplateData {
    id: string;
    fnName: string;
    fileName: string;
    mock: string;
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
    `import { MapType, TileType } from '../../common/interfaces';${data.mock}`,
    ``,
    `const mapData = { width: ${data.width}, height: ${data.height}, tiles: '${data.tilesData}' };`,
    `//const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', '${data.id}.json'), 'utf8'));`,
    ``,
    ``,
    `export function ${data.fnName}(world: World): ServerMap {`,
    `	const map = createServerMap('${data.id.replace(/ |-/, '_')}' as any, // TOFIX: add map id to interface`,
    `                               MapType.None, ${data.width}, ${data.height}, TileType.None, MapUsage.Public);`,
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

function guessFileLocation(fileName: string) {
    const fileNames: string[] = [fileName] 
    if (!fileName.endsWith('.json')) {
        fileNames.push(`${fileName}.json`);
    }
    const guess = flatten(fileNames.map(fileName => [
        `./${fileName}`,
        `./store/${fileName}`,
    ]));

    return guess.find(e => fs.existsSync(e));
}

function generateMapCode(data: SerializedMap) {
    const entitiesRaw = fs.readFileSync('./src/scripts/common/entities.js', 'utf-8');

    let codeBuilder = '';
    const addLine = (line: string) => codeBuilder += `${line ? `	${line}` : ''}\n`;
    const unableToFind = [];

    let added = 0;
    let total = data.entities.length;
    let write = true;
    const fnNames = [
        'doodad',
        'registerMix',
        'collectable',
        'woodenFenceBeamH',
        'woodenFencePole',
        'decal',
        'cliff',
        'decalOffset',
    ].join('|');

    for (let i = 0; i < data.entities.length; i++) {
        const entity = data.entities[i];
        const { type, x, y } = entity;

        const reg = new RegExp(`exports\\.([a-zA-Z0-9_]+) = (${fnNames})\\(n?\\(?'${escapeRegExp(type)}'\\)`);
        const match =  entitiesRaw.match(reg);

        if (match) {
            addLine(`add(entities.${match[1]}(${x}, ${y}));`);
            added++;
            write = true;
        } else {
            unableToFind.push(entity);
        }
        if (added % lineBreak === 0 && write) {
            addLine(`// Added: ${added} / ${total}`);
            write = false;
        }
    }

    if (unableToFind.length) {
        addLine('');
        addLine('// Unable to add entities. Using alterative methods');
        addLine('const tryAdd = (name: string, x: number, y: number) => {');
        addLine('	try {');
        addLine('		const type = entities.getEntityType(name);');
        addLine('		const entity = entities.createAnEntity(type, 0, x, y, {}, mockPaletteManager, world);');
        addLine('		add(entity);');
        addLine('	} catch (error) {');
        addLine('		DEVELOPMENT && console.error(\'Failed to add entity\', error);');
        addLine('	}');
        addLine('};');
        addLine('');
        for (let i = 0; i < unableToFind.length; i++) {
            const entity = unableToFind[i];
            const { type, x, y} = entity;
            addLine(`tryAdd('${type}', ${x}, ${y});`);

            if (i % lineBreak === 0) {
                addLine(`// Added: ${added + i} / ${total}`);
            }
        }
    }

    return {
        code: codeBuilder,
        missingEntity: !!unableToFind.length
    };
};

function generateTile(data: SerializedMap) {
    const tilesData = [];
    const buffer = [];
    const { width, height } = data;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const tile = data.tiles.find(e => e.x === x && e.y === y);
            tilesData.push(tile ? tile.type : 0);
        }
    }

    for (let i = 0; i < tilesData.length; i++) {
        const tile = tilesData[i];
        let count = 1;

        while (tilesData.length > (i + 1) && tilesData[i + 1] === tile && count < 255) {
            count++;
            i++;
        }

        buffer.push(count, tile);
    }

    return fromByteArray(new Uint8Array(buffer));
};

function main() {
	const fileName = getFileName()
    if (!fileName) {
        console.log(`File name was not provided! suffix you command with file name."`);
        process.exit(1);
    }
    const fileLocation = guessFileLocation(fileName);
    if (!fileLocation) {
        console.log(`File ${fileName} was not found!`);
        process.exit(1);
    }

    const content = fs.readFileSync(fileLocation, 'utf-8');
    const data = JSON.parse(content) as SerializedMap;
    const suffix = '.ts';
    let mapName = data.id ? data.id : 'mainMap';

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

    const mapData = generateMapCode(data);

    let mock = '';
    if (mapData.missingEntity) {
        mock = `\nimport { mockPaletteManager } from '../../common/ponyInfo';`;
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
        mock,
        tilesData,
    }

    const path = `./src/ts/server/maps/${fileNameDump}`;
    fs.writeFileSync(path, template(templateData).join('\n'));
    console.log(`File generated under: ${path}`);
};

main();