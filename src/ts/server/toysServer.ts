import { convertToysToNewFormat, getCollectedToysCountChunk, hasToyUnlocked, toysCount, TOY_CHUNK_SIZE,
	toyBell, toyBloodwing, toyCandyHorns0, toyCandyHorns1, toyCandyHorns2, toyCap, toyCookie, toyDeer0,
	toyDeer1, toyGrenade, toyHalo, toyHat, toyHat2, toyHat3, toyHat4, toyJacko, toyKepler0, toyKepler1,
	toyKepler2, toyLandmine, toyMistleToe, toyPumpkin, toyRadroach, toyRaven, toySnowPony0, toySnowPony1,
	toySnowPony2, toySpider, toyStableGift0, toyStableGift1, toyStableGift2, toyStableGift3, toyStableGift4,
	toyStar, toyTeddy0, toyTeddy1, toyTeddy2, toyTeddy3, toyTeddy4, toyTeddy5, toyTeddy6, toyXmasTree0,
	toyXmasTree1, toyRat0,toyRat1,toyRat2, toyBigSpider, toyunicornSkull1, toyUnicornSkull0, toySkull1,
	toySkull0, toyCockatrice1, toyCockatrice0, toyBalefirePhoenix, toyFirePhoenix, toyCandle0, toyCandle1,
	toyCandle2, toyCandle3, toyStringLight0, toySnowpile, toyStringLight1, toyStringLight2,
	toyStarTopper, toyBomb, toyMeat, toySpritebot, toyBloatsprite0, toyBloatsprite1} from '../common/toys';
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
export const toyLuckGifts = [
	{ toy: toyHat, multiplayer: 30 },
	{ toy: toyHat2, multiplayer: 20 },
	{ toy: toyHat3, multiplayer: 20 },
	{ toy: toyHat4, multiplayer: 20 },
	{ toy: toySnowPony0, multiplayer: 30 },
	{ toy: toySnowPony1, multiplayer: 20 },
	{ toy: toyStableGift0, multiplayer: 30 },
	{ toy: toyStableGift1, multiplayer: 20 },
	{ toy: toyStableGift2, multiplayer: 20 },
	{ toy: toyStableGift3, multiplayer: 20 },
	{ toy: toyStableGift4, multiplayer: 10 }, //Unlock only
	{ toy: toyBell, multiplayer: 15 },
	{ toy: toyMistleToe, multiplayer: 15 },
	{ toy: toyCookie, multiplayer: 15 },
	{ toy: toyStar, multiplayer: 15 },
	{ toy: toyHalo, multiplayer: 15 },
	{ toy: toyCap, multiplayer: 15 },
	{ toy: toyGrenade, multiplayer: 15 },
	{ toy: toyLandmine, multiplayer: 15 },
	{ toy: toyTeddy0, multiplayer: 30 },
	{ toy: toyTeddy1, multiplayer: 15 },
	{ toy: toyTeddy2, multiplayer: 20 },
	{ toy: toyTeddy3, multiplayer: 15 },
	{ toy: toyTeddy4, multiplayer: 10 },
	{ toy: toyTeddy5, multiplayer: 10 },
	{ toy: toyTeddy6, multiplayer: 5 }, //Unlock only
	{ toy: toyXmasTree0, multiplayer: 15 },
	{ toy: toyXmasTree1, multiplayer: 15 },
	{ toy: toyDeer0, multiplayer: 15 },
	{ toy: toyDeer1, multiplayer: 10 },
	{ toy: toyCandyHorns0, multiplayer: 30 },
	{ toy: toyCandyHorns1, multiplayer: 20 },
	{ toy: toyCandyHorns2, multiplayer: 10 }, //Unlock only
	{ toy: toyKepler0, multiplayer: 15 },
	{ toy: toyKepler2, multiplayer: 10 },
	{ toy: toyRaven, multiplayer: 10 },
	{ toy: toyRadroach, multiplayer: 10 },
	{ toy: toyRat0, multiplayer: 20},
	{ toy: toyRat1, multiplayer: 15},
	{ toy: toyRat2, multiplayer: 5}, //Unlock only
	{ toy: toyFirePhoenix, multiplayer: 10},
	{ toy: toyBalefirePhoenix, multiplayer: 5}, //Unlock only
	{ toy: toyCockatrice0, multiplayer: 10},
	{ toy: toyCockatrice1, multiplayer: 5}, //Unlock only

	//Halloween items
	{ toy: toySnowPony2, multiplayer: 1 },
	{ toy: toySpider, multiplayer: 1 },
	{ toy: toyPumpkin, multiplayer: 1 },
	{ toy: toyJacko, multiplayer: 0 }, //Unlock only
	{ toy: toyBloodwing, multiplayer: 1 },
	{ toy: toyKepler1, multiplayer: 1 },
	{ toy: toySkull0, multiplayer: 1},
	{ toy: toySkull1, multiplayer: 0}, //Unlock only
	{ toy: toyUnicornSkull0, multiplayer: 1},
	{ toy: toyunicornSkull1, multiplayer: 0}, //Unlock only
	{ toy: toyBigSpider, multiplayer: 1},

	//christmas 2024 items
	{ toy: toyCandle0, multiplayer: 30 },
	{ toy: toyCandle1, multiplayer: 20 },
	{ toy: toyCandle2, multiplayer: 20 },
	{ toy: toyCandle3, multiplayer: 15 }, //Unlock only
	{ toy: toyStringLight0, multiplayer: 30 },
	{ toy: toyStringLight1, multiplayer: 20 },
	{ toy: toyStringLight2, multiplayer: 20 },
	{ toy: toySnowpile, multiplayer: 15 },
	{ toy: toyStarTopper, multiplayer: 15 },
	{ toy: toyBomb, multiplayer: 10 },
	{ toy: toyMeat, multiplayer: 10 },
	{ toy: toySpritebot, multiplayer: 5 }, //Unlock only
	{ toy: toyBloatsprite0, multiplayer: 5 },
	{ toy: toyBloatsprite1, multiplayer: 1 }, //Unlock only
].map(e => array(e.multiplayer, e.toy.index)).flat();

export const toyLuckCandy = [
	{ toy: toySnowPony2, multiplayer: 10 },
	{ toy: toySpider, multiplayer: 20 },
	{ toy: toyPumpkin, multiplayer: 20 },
	{ toy: toyJacko, multiplayer: 5 }, //Unlock only
	{ toy: toyBloodwing, multiplayer: 15 },
	{ toy: toyKepler1, multiplayer: 10 },
	{ toy: toySkull0, multiplayer: 25},
	{ toy: toySkull1, multiplayer: 5}, //Unlock only
	{ toy: toyUnicornSkull0, multiplayer: 25},
	{ toy: toyunicornSkull1, multiplayer: 5}, //Unlock only
	{ toy: toyBigSpider, multiplayer: 10},

	//Christmas items
	{ toy: toyHat, multiplayer: 1 },
	{ toy: toyHat2, multiplayer: 1 },
	{ toy: toyHat3, multiplayer: 1 },
	{ toy: toyHat4, multiplayer: 1 },
	{ toy: toySnowPony0, multiplayer: 1 },
	{ toy: toySnowPony1, multiplayer: 1 },
	{ toy: toyStableGift0, multiplayer: 1 },
	{ toy: toyStableGift1, multiplayer: 1 },
	{ toy: toyStableGift2, multiplayer: 1 },
	{ toy: toyStableGift3, multiplayer: 1 },
	{ toy: toyStableGift4, multiplayer: 0 }, //Unlock only
	{ toy: toyBell, multiplayer: 1 },
	{ toy: toyMistleToe, multiplayer: 1 },
	{ toy: toyCookie, multiplayer: 1 },
	{ toy: toyStar, multiplayer: 1 },
	{ toy: toyHalo, multiplayer: 1 },
	{ toy: toyCap, multiplayer: 1 },
	{ toy: toyGrenade, multiplayer: 1 },
	{ toy: toyLandmine, multiplayer: 1 },
	{ toy: toyTeddy0, multiplayer: 1 },
	{ toy: toyTeddy1, multiplayer: 1 },
	{ toy: toyTeddy2, multiplayer: 1 },
	{ toy: toyTeddy3, multiplayer: 1 },
	{ toy: toyTeddy4, multiplayer: 1 },
	{ toy: toyTeddy5, multiplayer: 1 },
	{ toy: toyTeddy6, multiplayer: 0 }, //Unlock only
	{ toy: toyXmasTree0, multiplayer: 1 },
	{ toy: toyXmasTree1, multiplayer: 1 },
	{ toy: toyDeer0, multiplayer: 1 },
	{ toy: toyDeer1, multiplayer: 1 },
	{ toy: toyCandyHorns0, multiplayer: 1 },
	{ toy: toyCandyHorns1, multiplayer: 1 },
	{ toy: toyCandyHorns2, multiplayer: 0 }, //Unlock only
	{ toy: toyKepler0, multiplayer: 1 },
	{ toy: toyKepler2, multiplayer: 1 },
	{ toy: toyRaven, multiplayer: 1 },
	{ toy: toyRadroach, multiplayer: 1 },
	{ toy: toyRat0, multiplayer: 1},
	{ toy: toyRat1, multiplayer: 1},
	{ toy: toyRat2, multiplayer: 0}, //Unlock only
	{ toy: toyFirePhoenix, multiplayer: 1},
	{ toy: toyBalefirePhoenix, multiplayer: 0}, //Unlock only
	{ toy: toyCockatrice0, multiplayer: 1},
	{ toy: toyCockatrice1, multiplayer: 0}, //Unlock only
].map(e => array(e.multiplayer, e.toy.index)).flat();
