import { convertToysToNewFormat, getCollectedToysCountChunk, hasToyUnlocked, toysCount, TOY_CHUNK_SIZE,
	 toyBell, toyBloodwing,
	 toyCandyHorns0, toyCandyHorns1, toyCandyHorns2, toyCap,
	 toyCookie, toyDeer0, toyDeer1, toyGrenade,
	  toyHalo, toyHat, toyHat2, toyHat3, toyHat4, toyJacko, toyKepler0, toyKepler1,
	   toyKepler2, toyLandmine, toyMistleToe, toyPumpkin, toyRadroach,
	   toyRaven, toySnowPony0, toySnowPony1, toySnowPony2,
	   toySpider, toyStableGift0, toyStableGift1, toyStableGift2, toyStableGift3, toyStableGift4,
	   toyStar, toyTeddy0, toyTeddy1, toyTeddy2, toyTeddy3, toyTeddy4, toyTeddy5, toyTeddy6,
	   toyXmasTree0, toyXmasTree1 } from '../common/toys';
import { array, toInt } from '../common/utils';
import { IClient, ServerEntity } from './serverInterfaces';
import { updateEntityOptions } from './entityUtils';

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

export function getCollectedToysCount(client: IClient) {
	const stateToys = convertToysToNewFormat(client.account.state && client.account.state.toys);
	const total = toysCount;
	let len = total;
	let collected = 0;
	for (let i = 0; i < stateToys.length; i++) {
		len -= TOY_CHUNK_SIZE;
		const totalChunk = len < 0 ? TOY_CHUNK_SIZE + len : TOY_CHUNK_SIZE;
		collected += getCollectedToysCountChunk(stateToys[i], totalChunk);
	}

	return { collected, total };
}

// gifts and toys
export const toyLuck = [
	{ toy: toyHat, multiplayer: 20 },
	{ toy: toyHat2, multiplayer: 15 },
	{ toy: toyHat3, multiplayer: 15 },
	{ toy: toyHat4, multiplayer: 15 },

	{ toy: toySnowPony0, multiplayer: 15 },
	{ toy: toySnowPony1, multiplayer: 10 },
	{ toy: toySnowPony2, multiplayer: 3 },

	{ toy: toyStableGift0, multiplayer: 10 },
	{ toy: toyStableGift1, multiplayer: 10 },
	{ toy: toyStableGift2, multiplayer: 10 },
	{ toy: toyStableGift3, multiplayer: 10 },
	{ toy: toyStableGift4, multiplayer: 5 },

	{ toy: toyBell, multiplayer: 15 },
	{ toy: toyMistleToe, multiplayer: 15 },
	{ toy: toyCookie, multiplayer: 10 },
	{ toy: toySpider, multiplayer: 6 },

	{ toy: toyTeddy0, multiplayer: 12 },
	{ toy: toyTeddy1, multiplayer: 12 },
	{ toy: toyTeddy2, multiplayer: 12 },
	{ toy: toyTeddy3, multiplayer: 12 },
	{ toy: toyTeddy4, multiplayer: 10 },
	{ toy: toyTeddy5, multiplayer: 10 },
	{ toy: toyTeddy6, multiplayer: 7 },

	{ toy: toyXmasTree0, multiplayer: 10 },
	{ toy: toyXmasTree1, multiplayer: 10 },

	{ toy: toyDeer0, multiplayer: 10 },
	{ toy: toyDeer1, multiplayer: 5 },

	{ toy: toyCandyHorns0, multiplayer: 15 },
	{ toy: toyCandyHorns1, multiplayer: 10 },
	{ toy: toyCandyHorns2, multiplayer: 5 },

	{ toy: toyStar, multiplayer: 10 },

	{ toy: toyHalo, multiplayer: 10 },

	{ toy: toyKepler0, multiplayer: 2 },
	{ toy: toyKepler1, multiplayer: 1 },
	{ toy: toyKepler2, multiplayer: 1 },

	{ toy: toyCap, multiplayer: 15 },
	{ toy: toyLandmine, multiplayer: 10 },
	{ toy: toyGrenade, multiplayer: 10 },
	{ toy: toyRaven, multiplayer: 1 },
	{ toy: toyRadroach, multiplayer: 1 },

	{ toy: toyPumpkin, multiplayer: 7 },
	{ toy: toyJacko, multiplayer: 3 },
	{ toy: toyBloodwing, multiplayer: 1 },

	// { toy: toyRat0, multiplayer: 0},
	// { toy: toyRat1, multiplayer: 0},
	// { toy: toyRat2, multiplayer: 0},
	// { toy: toyFirePhoenix, multiplayer: 0},
	// { toy: toyBalefirePhoenix, multiplayer: 0},
	// { toy: toyCockatrice0, multiplayer: 0},
	// { toy: toyCockatrice1, multiplayer: 0},
	// { toy: toySkull0, multiplayer: 0},
	// { toy: toySkull1, multiplayer: 0},
	// { toy: toyUnicornSkull0, multiplayer: 0},
	// { toy: toyunicornSkull1, multiplayer: 0},
	// { toy: toyBigSpider, multiplayer: 0},
].map(e => array(e.multiplayer, e.toy.index)).flat();
