
// toy

import { Toy, toys } from '../common/toys';
import { hasFlag, toInt } from '../common/utils';
import { updateEntityOptions } from './entityUtils';
import { IClient, ServerEntity } from './serverInterfaces';

export function holdToy(entity: ServerEntity, toy: number) {
	if (entity.options && entity.options.toy !== toy) {
		updateEntityOptions(entity, { toy });
	}
}

export function unholdToy(entity: ServerEntity) {
	if (entity.options && entity.options.toy) {
		updateEntityOptions(entity, { toy: 0 });
		delete entity.options.toy;
	}
}

// gifts and toys

// I left this toys here as reference it is not in used as we removed obtaining toys with gifts
// export const toys = [
// 	// hat
// 	{ type: 0, multiplier: 20 }, //20, on NMN: 20, on Xmas: 20
// 	{ type: 0, multiplier: 15 }, //15, on NMN: 16, on Xmas: 19
// 	{ type: 0, multiplier: 15 }, //15, on NMN: 16, on Xmas: 19
// 	{ type: 0, multiplier: 15 }, // 15, on NMN: 16, on Xmas: 19
// 	// snowpony
// 	{ type: 0, multiplier: 15 }, //15, on NMN: 16, on Xmas: 17
// 	{ type: 0, multiplier: 10 }, // clothes 10, on NMN: 11, on Xmas: 15
// 	{ type: 0, multiplier: 3 }, // evil 3, on NMN: 7, on Xmas: 8
// 	// gift
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 11, on Xmas: 16
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 11, on Xmas: 16
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 11, on Xmas: 16
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 11, on Xmas: 16
// 	{ type: 0, multiplier: 5 }, //stable gift 5, on NMN: 7, on Xmas: 12
// 	// hanging thing
// 	{ type: 0, multiplier: 15 }, // bell 15, on NMN: 16, on Xmas: 17
// 	{ type: 0, multiplier: 15 }, // mistletoe 15 , on NMN: 16, on Xmas: 17
// 	{ type: 0, multiplier: 10 }, // cookie 10, on NMN: 12, on Xmas: 14
// 	{ type: 0, multiplier: 6 }, // spider 6, on NMN: 14, on Xmas: 7
// 	// teddy
// 	{ type: 0, multiplier: 12 }, // brown 12, on NMN: 13, on Xmas: 13
// 	{ type: 0, multiplier: 12 }, // brown angel 12, on NMN: 13, on Xmas: 13
// 	{ type: 0, multiplier: 12 }, // black 12, on NMN: 13, on Xmas: 13
// 	{ type: 0, multiplier: 12 }, // black angel 12, on NMN: 13, on Xmas: 13
// 	{ type: 0, multiplier: 10 }, // brown clothes 10, on NMN: 13, on Xmas: 15
// 	{ type: 0, multiplier: 10 }, // black clothes 10, on NMN: 13, on Xmas: 15
// 	{ type: 0, multiplier: 7 }, // white santa 7, on NMN: 8, on Xmas: 14
// 	// xmas tree
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 11, on Xmas: 14
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 11, on Xmas: 14
// 	// deer
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 11, on Xmas: 14
// 	{ type: 0, multiplier: 5 }, // with clothes 5, on NMN: 6, on Xmas: 12
// 	// candy horns
// 	{ type: 0, multiplier: 15 }, // one 15, on NMN: 16, on Xmas: 17
// 	{ type: 0, multiplier: 10 }, // two 10, on NMN: 11, on Xmas: 13
// 	{ type: 0, multiplier: 5 }, // two (alt) 5, on NMN: 6, on Xmas: 10
// 	// star
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 14, on Xmas: 14
// 	// halo
// 	{ type: 0, multiplier: 10 }, //10, on NMN: 14, on Xmas: 12
// 	//kepler
// 	{ type: 0, multiplier: 2 }, //stablekitty 2, on NMN: 4, on Xmas: 4
// 	{ type: 0, multiplier: 1 }, //stablekitty halloween 1, on NMN: 8, on Xmas: 2
// 	{ type: 0, multiplier: 1 }, //stablekitty xmas 1, on NMN: 2, on Xmas: 8
// 	// hanging stuff
// 	{ type: 0, multiplier: 15 }, //cap 15, on NMN: 18, on Xmas: 16
// 	{ type: 0, multiplier: 10 }, //landmine 10, on NMN: 14, on Xmas: 14
// 	{ type: 0, multiplier: 10 }, //grenade 10, on NMN: 14, on Xmas: 14
// 	{ type: 0, multiplier: 1 }, //raven 1, on NMN: 4, on Xmas: 3
// 	{ type: 0, multiplier: 1 }, //radroach 1, on NMN: 4, on Xmas: 3

// 	{ type: 0, multiplier: 7 }, //pumpkin 7, on NMN: 8, on Xmas: 7
// 	{ type: 0, multiplier: 3 }, //jacko 3, on NMN: 5, on Xmas: 4
// 	{ type: 0, multiplier: 1 }, //bloodwing 1, on NMN: 4, on Xmas: 2
// ];


// //rare (3-6): black snowpony, stable gift, spider, deer clothes, colored candycanes
// //super rare (1-2): all 3 keplers, raven

// toys.forEach((toy, i) => toy.type = i + 1);
// const toyTypes = flatten(toys.map(x => array(x.multiplier, x.type)));


//export const toysCount = toys.length;

export const toysCount = toys.length;

const CHUNK_SIZE = 31;
export function convertToysToNewFormat(value: number[] | number | undefined): number[] {
	if (!Array.isArray(value)) {
		// If value is negative it means that number exceeded int32 limit.
		// In this case we unlock first 32 toys for player.
		if (value && value < 0) {
			value = [0x7fffffff, 1]; // Max int32 === 0x7fffffff;
		} else {
			value = [toInt(value)];
		}
	}
	return value;
}

function getToyChunk(type: number, chunks: number[]) {
	//const index = toys.findIndex(t => t.type === type);
	const index = type - 1;
	const chunkIndex = Math.floor(index / CHUNK_SIZE);
	const chunk = toInt(chunks[chunkIndex] || 0);
	return {index, chunkIndex, chunk };
}

function hasToyUnlockedChunk(index: number, chunk: number) {
	index = index % CHUNK_SIZE;
	return hasFlag(chunk, 1 << index);
}

export function hasToyUnlocked(type: number, collectedToys: number[] | number | undefined) {
	collectedToys = convertToysToNewFormat(collectedToys);
	const { index, chunk } = getToyChunk(type, collectedToys);
	return hasToyUnlockedChunk(index, chunk);
}

export function hasToyUnlocked2(toy: Toy, collectedToys: number[] | number | undefined) {
	return hasToyUnlocked(toy.index, collectedToys);
}


function unlockToyChunk(index: number, chunk: number) {
	index = index % CHUNK_SIZE;
	return chunk | (1 << index);
}

export function unlockToy(type: number, collectedToys: number[] | number | undefined): number[] {
	collectedToys = convertToysToNewFormat(collectedToys);
	const { index, chunk, chunkIndex } = getToyChunk(type, collectedToys);
	collectedToys[chunkIndex] = unlockToyChunk(index, chunk);
	return collectedToys;
}
export function unlockToy2(toy: Toy, collectedToys: number[] | number | undefined): number[] {
	return unlockToy(toy.index, collectedToys);
}


function getCollectedToysCountChunk(chunk: number, max: number) {
	let collected = 0;

	for (let i = 0, bit = 1; i < max; i++ , bit <<= 1) {
		if (chunk & bit) {
			collected++;
		}
	}
	return collected;
}

export function getCollectedToysCount(client: IClient) {
	const stateToys = convertToysToNewFormat(client.account.state && client.account.state.toys);
	const total = toysCount;
	let len = total;
	let collected = 0;
	for (let i = 0; i < stateToys.length; i++) {
		len -= CHUNK_SIZE;
		const totalChunk = len < 0 ? CHUNK_SIZE + len : CHUNK_SIZE;
		collected += getCollectedToysCountChunk(stateToys[i], totalChunk);
	}

	return { collected, total };
}

export function getNextToyOrExtra(client: IClient) {
	const collectedToys = client.account.state && client.account.state.toys;
	const options = client.pony.options || {};
	const extra = !!options.extra;
	const toy = toInt(options.toy);

	if (extra) {
		return { extra: false, toy: 0 };
	} else {
		// for (let i = toys.findIndex(t => t.type === toy) + 1; i < toysCount; i++) {
		// 	const type = toys[i].type;
		// 	if (hasToyUnlocked(type, collectedToys)) {
		// 		return { extra: false, toy: type };
		// 	}
		// }
		for (let i = toy; i < toysCount; i++) {
			const toyType = i + 1;
			if (hasToyUnlocked(toyType, collectedToys)) {
				return { extra: false, toy: toyType };
			}
		}

		return { extra: true, toy: 0 };
	}
}
