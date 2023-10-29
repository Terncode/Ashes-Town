import { escapeRegExp, flatten, isInteger } from 'lodash';
import * as path from 'path';
import * as fs from 'fs';
import { DecodedEntity } from '../server/serverMap';
import { hasFlag } from '../common/utils';
import { EntityState } from '../common/interfaces/interfaces';

export function guessFileLocation(fileName: string, folderName: string, suffix: string) {
	const fileNames: string[] = [fileName];
	if (!fileName.endsWith(`.${suffix}`)) {
		fileNames.push(`${fileName}.${suffix}`);
	}
	const guess = flatten(fileNames.map(fileName => [
		path.join('.', fileName),
		path.join('.', 'store', folderName, fileName),
	]));

	return guess.find(e => fs.existsSync(e));
}

export function roundCrod(number: number) {
	if (isInteger(number)) {
		return number.toString();
	}
	return number.toFixed(3);
}

const lineBreak = 10;
export function generateAddable(entities: DecodedEntity[], indent = '	') {
	const entitiesRaw = fs.readFileSync(path.join('.', 'src', 'scripts', 'common', 'entities.js'), 'utf-8');
	let codeBuilder = '';
	const addLine = (line: string) => codeBuilder += `${line ? `${indent}${line}` : ''}\n`;
	const unableToFind = [];

	let added = 0;
	let total = entities.length;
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
	let hasFlipped = false;
	for (let i = 0; i < entities.length; i++) {
		const entity = entities[i];
		const { typeName, x, y, state } = entity;
		const flipped = hasFlag(state, EntityState.FacingRight);
		const reg = new RegExp(`exports\\.([a-zA-Z0-9_]+) = (${fnNames})\\(n?\\(?'${escapeRegExp(typeName)}'\\)`);
		const match =  entitiesRaw.match(reg);

		if (match) {
			if (flipped) {
				hasFlipped = true;
				addLine(`add(setFacingRight(entities.${match[1]}(${roundCrod(x)}, ${roundCrod(y)})));`);
			} else {
				addLine(`add(entities.${match[1]}(${roundCrod(x)}, ${roundCrod(y)}));`);
			}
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
			const { typeName, x, y} = entity;
			addLine(`tryAdd('${typeName}', ${roundCrod(x)}, ${roundCrod(y)});`);

			if (i % lineBreak === 0) {
				addLine(`// Added: ${added + i} / ${total}`);
			}
		}
	}

	return {
		code: codeBuilder,
		hasFlipped,
		missingEntity: !!unableToFind.length
	};
}
