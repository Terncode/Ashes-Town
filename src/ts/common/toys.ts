import { DefinedLocalization, LocalizedText } from './localization';
import { hasFlag, toInt } from './utils';

export const TOY_CHUNK_SIZE = 0x1f;
export interface Toy {
    id: string;
    index: number;
    localized: number
}
export const toys: Toy[] = [];
export const toysMap = new Map<number, Toy>();

let localeCache = new Map<string, number>();
function createToy(id: string, definition: LocalizedText) {
	const str = JSON.stringify(definition);
	let localeId = localeCache.get(str);
	if (!localeId) {
		localeId = DefinedLocalization.define(definition),
		localeCache.set(str, localeId);
	}
	const index = toys.length + 1;
	const toy: Toy = {
		id,
		index,
		localized: localeId,
	};

	toys.push(toy);
	toysMap.set(index, toy);
	return toy;
}

export const toyHat = createToy('hat0', /*DefLang*/{ default: 'Hearth\'s Warming hat (red)'  , ru: 'Шапка Согревающего Очага (красная)'});
export const toyHat2 = createToy('hat1', /*DefLang*/{ default: 'Hearth\'s Warming hat (green)', ru: 'Шапка Согревающего Очага (зелёная)'});
export const toyHat3 = createToy('hat2', /*DefLang*/{ default: 'Hearth\'s Warming hat (blue)' , ru: 'Шапка Согревающего Очага (синяя)'});
export const toyHat4 = createToy('hat3', /*DefLang*/{ default: 'Hearth\'s Warming hat (pink)' , ru: 'Шапка Согревающего Очага (розовая)'});

// snowpony
export const toySnowPony0 = createToy('snow_pony0', /*DefLang*/{ default: 'Snowpony', ru: 'Снегопони'});
export const toySnowPony1 = createToy('snow_pony1', /*DefLang*/{ default: 'Snowpony (clothes)', ru: 'Снегопони (одежда)'}); // clothes
export const toySnowPony2 = createToy('snow_pony3', /*DefLang*/{ default: 'Snowpony (evil)', ru: 'Снегопони (злой)'}); // evil

// gift
export const toyStableGift0 = createToy('stable_gift0', /*DefLang*/{ default: 'Gift', ru: 'Подарок'});
export const toyStableGift1 = createToy('stable_gift1', /*DefLang*/{ default: 'Gift', ru: 'Подарок'});
export const toyStableGift2 = createToy('stable_gift2', /*DefLang*/{ default: 'Gift', ru: 'Подарок'});
export const toyStableGift3 = createToy('stable_gift3', /*DefLang*/{ default: 'Gift', ru: 'Подарок'});
export const toyStableGift4 = createToy('stable_gift4', /*DefLang*/{ default: 'Gift (Stable-Tec)', ru: 'Подарок (Стойл-Тек)'});

// hanging thing
export const toyBell = createToy('bell', /*DefLang*/{ default: 'Bell', ru: 'Колокольчик'});
export const toyMistleToe = createToy('mistletoe', /*DefLang*/{ default: 'Mistletoe', ru: 'Омела'});
export const toyCookie = createToy('cookie', /*DefLang*/{ default: 'Cookie', 'en-gb': 'Biscuit',  ru: 'Печенька'});
export const toySpider = createToy('spider', /*DefLang*/{ default: 'Spider', ru: 'Паук'});

export const toyTeddy0 = createToy('teddy0', /*DefLang*/{ default: 'Teddy (brown)', ru: 'Мишка (коричневый)'});
export const toyTeddy1 = createToy('teddy1', /*DefLang*/{ default: 'Teddy (brown, angel)', ru: 'Мишка (коричневый, ангел)'});
export const toyTeddy2 = createToy('teddy2', /*DefLang*/{ default: 'Teddy (black)', ru: 'Мишка (чёрный)'});
export const toyTeddy3 = createToy('teddy3', /*DefLang*/{ default: 'Teddy (black, angel)', ru: 'Мишка (чёрный, ангел)'});
export const toyTeddy4 = createToy('teddy4', /*DefLang*/{ default: 'Teddy (brown, clothes)', ru: 'Мишка (коричневый, одежда)'});
export const toyTeddy5 = createToy('teddy5', /*DefLang*/{ default: 'Teddy (black, clothes)', ru: 'Мишка (чёрный, одежда)'});
export const toyTeddy6 = createToy('teddy6', /*DefLang*/{ default: 'Teddy (white, clothes)', ru: 'Мишка (белый, одежда)'});

export const toyXmasTree0 = createToy('xmas_tree0', /*DefLang*/{ default: 'Hearth\'s Warming tree', ru: 'Древо Согревающего Очага' });
export const toyXmasTree1 = createToy('xmas_tree1', /*DefLang*/{ default: 'Hearth\'s Warming tree', ru: 'Древо Согревающего Очага' });

export const toyDeer0 = createToy('deer0', /*DefLang*/{ default: 'Deer', ru: 'Олень' });
export const toyDeer1 = createToy('deer1', /*DefLang*/{ default: 'Deer (clothes)', ru: 'Олень (одежда)' });

export const toyCandyHorns0 = createToy('candy_horns0', /*DefLang*/{ default: 'Candy cane', ru: 'Леденцы'});
export const toyCandyHorns1 = createToy('candy_horns1', /*DefLang*/{ default: 'Candy canes', ru: 'Леденцы'});
export const toyCandyHorns2 = createToy('candy_horns2', /*DefLang*/{ default: 'Candy canes', ru: 'Леденцы'});

export const toyStar = createToy('star', /*DefLang*/{ default: 'Star', ru: 'Звезда'});

export const toyHalo = createToy('halo', /*DefLang*/{ default: 'Halo', ru: 'Нимб'});

export const toyKepler0 = createToy('kepler0', /*DefLang*/{ default: 'Stable Kitty', ru: 'Стойло-котик'});
export const toyKepler1 = createToy('kepler1', /*DefLang*/{ default: 'Stable Kitty (Nightmare Night)', ru: 'Стойло-котик (Ночь Кошмаров)'});
export const toyKepler2 = createToy('kepler2', /*DefLang*/{ default: 'Stable Kitty (Hearth\'s Warming)', ru: 'Стойло-котик (Согревающий Очаг)'});

export const toyCap = createToy('cap', /*DefLang*/{ default: 'Cap', ru: 'Крышка'});
export const toyLandmine = createToy('landmine', /*DefLang*/{ default: 'Landmine', ru: 'Мина'});
export const toyGrenade = createToy('grenade', /*DefLang*/{ default: 'Grenade', ru: 'Граната'});
export const toyRaven = createToy('raven', /*DefLang*/{ default: 'Raven', ru: 'Ворон'});
export const toyRadroach = createToy('radroach', /*DefLang*/{ default: 'Radroach', ru: 'Радтаракан'});

export const toyPumpkin = createToy('pumpkin', /*DefLang*/{ default: 'Pumpkin', ru: 'Тыква'});
export const toyJacko = createToy('jacko', /*DefLang*/{ default: 'Jacko', ru: 'Тыква-светильник'});
export const toyBloodwing = createToy('bloodwing', /*DefLang*/{ default: 'Bloodwing', ru: 'Кровокрыл'});

export const toyRat0 = createToy('rat0', /*DefLang*/{ default: 'Rat (gray)', ru: 'Крыса (серая)'});
export const toyRat1 = createToy('rat1', /*DefLang*/{ default: 'Rat (brown)', ru: 'Крыса (коричневая)'});
export const toyRat2 = createToy('rat2', /*DefLang*/{ default: 'Rat (albino)', ru: 'Крыса (альбинос)'});

export const toyFirePhoenix = createToy('firephoenix', /*DefLang*/{ default: 'Phoenix', ru: 'Феникс'});
export const toyBalefirePhoenix = createToy('balefirephoenix', /*DefLang*/{ default: 'Balefire Phoenix', ru: 'Жар-Феникс'});

export const toyCockatrice0 = createToy('cockatrice0', /*DefLang*/{ default: 'Cockatrice', ru: 'Кокатрис'});
export const toyCockatrice1 = createToy('cockatrice1', /*DefLang*/{ default: 'Cockatrice (Alt)', ru: 'Кокатрис (Альтернатива)'});

export const toySkull0 = createToy('skull0', /*DefLang*/{ default: 'Skull', ru: 'Череп'});
export const toySkull1 = createToy('skull1', /*DefLang*/{ default: 'Skull (Alt)', ru: 'Череп (Альтернатива)'});

export const toyUnicornSkull0 = createToy('unicornskull0', /*DefLang*/{ default: 'Unicorn Skull', ru: 'Череп единорога'});
export const toyunicornSkull1 = createToy('unicornskull1', /*DefLang*/{ default: 'Unicorn Skull (Alt)', ru: 'Череп единорога (Альтернатива)'});

export const toyBigSpider = createToy('bigspider', /*DefLang*/{ default: 'Spider', ru: 'Паук'});

export const toyCandle0 = createToy('toycandle0', /*DefLang*/{ default: 'Candle (white)', ru: ''});
export const toyCandle1 = createToy('toycandle1', /*DefLang*/{ default: 'Candle (black)', ru: ''});
export const toyCandle2 = createToy('toycandle2', /*DefLang*/{ default: 'Candle (red)', ru: ''});
export const toyCandle3 = createToy('toycandle3', /*DefLang*/{ default: 'Candle (green)', ru: ''});

export const toyStringLight0 = createToy('toystringlight0', /*DefLang*/{ default: 'String light (green/red)', ru: ''});
export const toyStringLight1 = createToy('toystringlight1', /*DefLang*/{ default: 'String light (yellow/blue)', ru: ''});
export const toyStringLight2 = createToy('toystringlight2', /*DefLang*/{ default: 'String light (purple/pink)', ru: ''});

export const toySnowpile = createToy('toysnowpile', /*DefLang*/{ default: 'Snow pile', ru: ''});
export const toyStarTopper = createToy('toystartopper', /*DefLang*/{ default: 'Star topper', ru: ''});
export const toyBomb = createToy('toybomb', /*DefLang*/{ default: 'Bomb', ru: ''});
export const toyMeat = createToy('toymeat', /*DefLang*/{ default: 'Meat', ru: ''});
export const toySpritebot = createToy('toyspritebot', /*DefLang*/{ default: 'Spritebot', ru: ''});

export const toyBloatsprite0 = createToy('toybloatpsrite0', /*DefLang*/{ default: 'Bloatsprite', ru: ''});
export const toyBloatsprite1 = createToy('toybloatsprite1', /*DefLang*/{ default: 'Bloatsprite (Alt)', ru: ''});

localeCache.clear();

export const toysCount = toys.length;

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
	const chunkIndex = Math.floor(index / TOY_CHUNK_SIZE);
	const chunk = toInt(chunks[chunkIndex] || 0);
	return {index, chunkIndex, chunk };
}

function hasToyUnlockedChunk(index: number, chunk: number) {
	index = index % TOY_CHUNK_SIZE;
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
	index = index % TOY_CHUNK_SIZE;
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


export function getCollectedToysCountChunk(chunk: number, max: number) {
	let collected = 0;

	for (let i = 0, bit = 1; i < max; i++ , bit <<= 1) {
		if (chunk & bit) {
			collected++;
		}
	}
	return collected;
}
