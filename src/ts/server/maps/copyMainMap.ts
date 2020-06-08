import * as fs from 'fs';
import { sample, random } from 'lodash';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles } from '../serverMap';
import { TileType, Season, MapType, Holiday, MessageType, ServerFlags, MapFlags } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, createDirectionSign, pickEntity, checkNotCollecting, pickGift, checkLantern,
	pickCandy, checkBasket, pickEgg, pickCap, positionCap, createBunny
} from '../mapUtils';
import {
	give, createWoodenFenceMaker, createStoneWallFenceMaker, createSign, createLadder, createSignWithText, /*createAddLight,*/
	boopLight, createBoxOfLanterns
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, GhostAnimation, CatAnimation, SignIcon } from '../../common/entities';
import { holdItem, isGift, unholdItem, getNextToyOrExtra } from '../playerUtils';
import { toInt, hasFlag, point } from '../../common/utils';
import { updateAccountState } from '../accountUtils';
import { saySystem, sayToAll } from '../chat';
import { tileHeight, tileWidth } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation } from '../entityUtils';
import { toWorldX } from '../../common/positionUtils';
import { deserializeTiles } from '../../common/compress';
import * as ctrl from '../controllers';
import { isNightTime } from '../../common/timeUtils';
import { TRADE_ITEMS } from '../trade';

const copyMainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'copyMain.json'), 'utf8'));
const mainMapTiles = deserializeTiles(copyMainMapData.tiles);

function createCookieTable(x: number, y: number) {
	return entities.cookieTable(x, y + 0.5) as ServerEntity;
}

//function createCookieTable2(x: number, y: number) {
//	return entities.cookieTable2(x, y + 0.5) as ServerEntity;
//}

function createToyStash(x: number, y: number) {
	return [
		entities.giftPileSign(x, y - 0.1),
		createSign(x, y, 'Toy Stash', (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client)), entities.sign),
	];
}

function donateGift(_: any, client: IClient) {
	if (client.account.state && client.account.state.gifts) {
		let count = 0;
		updateAccountState(client.account, state => state.gifts = count = Math.max(0, toInt(state.gifts) - 1));
		saySystem(client, `${count} 🎁`);
	}

	if (isGift(client.pony.options && client.pony.options.hold)) {
		unholdItem(client.pony);
	}
}

function donateCandy(_: any, client: IClient) {
	if (client.account.state && client.account.state.mintals) {
		let count = 0;
		updateAccountState(client.account, state => state.mintals = count = Math.max(0, toInt(state.mintals) - 1));
		saySystem(client, `${count} 🍬`);
	}
}

function donateEgg(_: any, client: IClient) {
	if (client.account.state && client.account.state.eggs) {
		let count = 0;
		updateAccountState(client.account, state => state.eggs = count = Math.max(0, toInt(state.eggs) - 1));
		saySystem(client, `${count} 🥚`);
	}
}

function removeSeasonalObjects(world: World, map: ServerMap) {
	const remove: ServerEntity[] = [];

	for (const region of map.regions) {
		for (const entity of region.entities) {
			if (hasFlag(entity.serverFlags, ServerFlags.Seasonal)) {
				remove.push(entity);
			}
		}
	}

	for (const entity of remove) {
		world.removeEntity(entity, map);
	}
}

function addSeasonalObjects(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	const isWinter = season === Season.Winter;
	const isAutumn = season === Season.Autumn;
	//const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isEaster = holiday === Holiday.Easter;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	function addHolly(x: number, y: number) {
		add(entities.holly(x, y + (1 / tileHeight)));
	}

	function addHollyDecoration(x: number, y: number, a = true, b = true, c = true, d = true) {
		if (isChristmas) {
			a && addHolly(x - 2.8, y);
			b && addHolly(x - 1, y);
			c && addHolly(x + 1, y);
			d && addHolly(x + 2.8, y);
		}
	}

	addHollyDecoration(65.00, 71.00, true, false, true, false);
	addHollyDecoration(64.00, 76.00);
	addHollyDecoration(55.00, 76.50, true, false);

	//stable door
	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);


const addInteract = (x: number, y: number) => {

	const drink = add(entities.salooninteractible(x, y));
	const bottle1 = add(entities.bottle1(x, y));
	const bottle2 = add(entities.bottle2(x, y));
	const whiskey1 = add(entities.whiskey1(x, y));
	const vodka1 = add(entities.vodka1(x, y));
	const sparklecola1 = add(entities.sparklecola1(x, y));
	remove(bottle1);
	remove(bottle2);
	remove(whiskey1);
	remove(vodka1);
	remove(sparklecola1);

	drink.interact = (_, client) => {
		if (client.pony.options!.hold === entities.whiskey1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlbottle1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlbottle2.type) {
			add(bottle2);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlwhiskey1.type) {
			add(whiskey1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlvodka1.type) {
			add(vodka1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowlsparklecola1.type) {
			add(sparklecola1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}
	}
	bottle1.interact = (_, client) => {
			remove(bottle1);
			holdItem(client.pony, entities.bottle1.type);
			add(drink);
	}
	bottle2.interact = (_, client) => {
		remove(bottle2);
		holdItem(client.pony, entities.bottle1.type);
		add(drink);
	}
	whiskey1.interact = (_, client) => {
	remove(whiskey1);
	holdItem(client.pony, entities.whiskey1.type);
	add(drink);
	}
	vodka1.interact = (_, client) => {
	remove(vodka1);
	holdItem(client.pony, entities.vodka1.type);
	add(drink);
	}
	sparklecola1.interact = (_, client) => {
	remove(sparklecola1);
	holdItem(client.pony, entities.sparklecola1.type);
	add(drink);
	}
}
addInteract(52.5, 23.25);
addInteract(52.5, 24.5);

add(entities.salooncabinet1 (50, 23.67));
add(entities.cabinetglass2 (50, 23.709));
add(entities.saloontablesquare(53, 23));


function CHEATER(_: any, client: IClient) {
	if (client.account.state) {
		let count = 0;
		updateAccountState(client.account, state => state.caps = count = Math.max(0, toInt(state.caps) + 1));
		saySystem(client, `${count} 🍀`);
	}
}

const addCHEATER = (x: number, y: number) => {
	add(createSign(x, y, 'MONEY MONEY MONEY MONEY MONEY', CHEATER, entities.signDonate));
}
addCHEATER(45, 27);

// function donateCaps(_: any, client: IClient) {
// 	if (client.account.state && client.account.state.caps) {
// 		let count1 = 0;
// 		let count2 = 0;
// 		updateAccountState(client.account, state => state.caps = count1 = Math.max(0, toInt(state.caps) - 1));
// 		updateAccountState(client.account, state => state.confetti = count2 = toInt(state.confetti) + 1);
// 		saySystem(client, `Bought Confetti Gun for 1 cap\n🍀 Caps left: ${count1} | 🎉 Total: ${count2}`);
// 		holdItem(client.pony, entities.confettiGun.type);
// 	} else {
// 		saySystem(client, `I dont have enough caps for this...`);
// 	}
// }


function tradeInteract(_: any, client: IClient) {
	const caps = client.account.state ? client.account.state.caps || 0 : 0;

	const clientConfettiCount = client.account.state ? client.account.state.confetti || 0 : 0;
	client.openTradeInterface([
		{ ...TRADE_ITEMS.confettiGun, have: clientConfettiCount },
		TRADE_ITEMS.otherItem,
		TRADE_ITEMS.otherItem2,
	], caps, 'Here is what I have for sale today!');
}

add(entities.roadblock1 (50, 38));
add(entities.poolcue (52, 38)).interact = give(entities.poolcueheld.type);
add(entities.dartswall1 (54, 38));
add(entities.pooltable (50, 42));


map.spawns.set('testteleport2', rect(80, 80, 3, 3));

const addNPCRobot = (x: number, y: number) => {
	const entity = add(entities.npcRobot(x, y));
	add(entities.npcRobotVisor(x, y));
	add(entities.npcRobotGreen(x, y));
	add(entities.npcRobotRed(x, y));
	add(entities.npcShadow(x, y));
	let delay = 5;
	let boopDelay = 5;

	entity.boopX = -0.3;
	entity.boop = () => {
		if (boopDelay < 0) {
			setTimeout(() => sayToAll(entity, 'Just what do you think you are doing, Dave?', 'dave', MessageType.Supporter1, {}), 500);
			boopDelay = random(5, 10, true);
		}
	};

	entity.serverUpdate = delta => {
		delay -= delta;
		boopDelay -= delta;

		if (delay < 0) {
			const rand = Math.random();

			if (rand < 0.1) {
				sayToAll(entity, 'Move along, please.', 'HELLO', MessageType.System, {});
				delay = random(2, 4, true);
			} else if (rand < 0.2) {
				sayToAll(entity, 'Protect and serve.', 'GREETING', MessageType.System, {});
				delay = random(2, 4, true);
			} else {
				delay = random(1, 3, true);
			}
		}
	};
};
addNPCRobot(52, 30);

add(entities.triggerLadder(60, 60)).trigger = (_, client) => goToMap(world, client, 'copyMainMap', 'testteleport');
add(createSign(55.0, 20.0, 'Copy of Main Map', (_, client) => goToMap(world, client, 'copyMainMap', 'testteleport2'), entities.signDebug));

add(entities.benchtableTable (60, 42));
add(entities.benchtableBench (60, 46));

const tower = (x: number, y: number) => {
add(entities.tower (x, y));
add(entities.tower2roof (x - 0.02, y - 3.44));
add(entities.tower3floor (x - 0.08, y - 6.03));
add(entities.tower4overlay (x + 0.16, y - 3.45));
add(entities.collider3x1nofly (x - 1.9375, y - 6.5));
add(entities.collider1x3nofly (x - 1.9375, y - 6.5));
add(entities.collider1x3nofly (x + 1.0625, y - 6.5));
add(entities.collider1x3nofly (x - 1.5625, y - 6.5));
add(entities.collider1x3nofly (x + 0.6875, y - 6.5));
add(entities.collider4x4nofly (x - 1.9375, y - 3.75));
};
add(entities.towerladder (65.15625, 36.125));
//add(createLadder(65.15625, 35.5, '', (_, client) => goToMap(world, client, 'copyMainMap', 'tower1up')));
//add(createLadder(65.15625, 31.75, '', (_, client) => goToMap(world, client, 'copyMainMap', 'tower1down')));
add(createLadder(111, 111, 'waaaaaaaaaaa', (_, client) => goToMap(world, client, 'copyMainMap', 'tower1down')));

map.spawns.set('tower1up', rect(65.625, 30.625, 1, 1));
map.spawns.set('tower1down', rect(65.625, 36.5, 1, 1));
tower(66, 36);



add(entities.metalsheetA(66.09375, 36.125));
add(entities.metalsheet1(66.125, 36.125));
add(entities.metalsheet1(66.40625, 36.125));
add(entities.metalsheet1(66.6875, 36.125));
add(entities.metalsheet1(66.96875, 36.125));
add(entities.metalsheet1(67.25, 36.125));
add(entities.metalsheet1(67.53125, 36.125));
add(entities.metalsheetB(67.8125, 36.125));
add(entities.collider1x1nofly(67.4375, 35.2916666666667));


add(entities.ladderInteractible(65.15625, 35.5,)).trigger = (_, client) => goToMap(world, client, 'copyMainMap', 'tower1up');
add(entities.ladderInteractible(65.15625, 32.205)).trigger = (_, client) => goToMap(world, client, 'copyMainMap', 'tower1down');


const tent1greenlong = (x: number, y: number) => {
	add(entities.tent1top1(x, y));
	add(entities.tent1back1(x, y - 2.25));
	add(entities.tent1topcut1(x, y + 0.042));
	}

const tent1bluelong = (x: number, y: number) => {
add(entities.tent1top2(x, y));
add(entities.tent1back2(x, y - 2.25));
add(entities.tent1topcut2(x, y + 0.042));
}

const tent1brownlong = (x: number, y: number) => {
	add(entities.tent1top3(x, y));
	add(entities.tent1back3(x, y - 2.25));
	add(entities.tent1topcut3(x, y + 0.042));
}

const tent1greenshort = (x: number, y: number) => {
	add(entities.tent1top1(x, y));
	add(entities.tent1back1(x, y - 2.25));
	add(entities.tent1topcut1a(x, y + 0.042));
	}

const tent1blueshort = (x: number, y: number) => {
add(entities.tent1top2(x, y));
add(entities.tent1back2(x, y - 2.25));
add(entities.tent1topcut2a(x, y + 0.042));
}

const tent1brownshort = (x: number, y: number) => {
	add(entities.tent1top3(x, y));
	add(entities.tent1back3(x, y - 2.25));
	add(entities.tent1topcut3a(x, y + 0.042));
	}

tent1greenlong(99, 55);
tent1bluelong(104, 55);
tent1brownlong(109, 55);
tent1greenshort(99, 61);
tent1blueshort(104, 61);
tent1brownshort(109, 61);


const tent2green = (x:number, y:number) => {
add(entities.tent2top1(x, y));
add(entities.tent2back1(x, y - 3.5));
add(entities.tent2bottom(x - 0.125, y - 3.625));
}

const tent2blue = (x:number, y:number) => {
	add(entities.tent2top2(x, y));
	add(entities.tent2back2(x, y - 3.5));
	add(entities.tent2bottom(x - 0.125, y - 3.625));
	}

	const tent2brown = (x:number, y:number) => {
		add(entities.tent2top3(x, y));
		add(entities.tent2back3(x, y - 3.5));
		add(entities.tent2bottom(x - 0.125, y - 3.625));
		}

tent2green(99, 68);
tent2blue(104, 68);
tent2brown(109, 68);

add(entities.woodenfencediagonal1 (56, 20));
add(entities.woodenfencediagonal2 (59, 20));

add(entities.mrebox (93, 58)).interact = give(entities.mre1.type);


add(entities.mrebox (94.5, 58)).interact = give(entities.mre1.type);
add(entities.mreboxTall (94.5, 58)).interact = give(entities.mre1.type);

add(entities.mrebox (96, 58)).interact = give(entities.mre1.type);
add(entities.mreboxTall (96, 58)).interact = give(entities.mre1.type);
add(entities.mreboxTall2 (96, 58)).interact = give(entities.mre1.type);

add(entities.ammobox1556white (96.125, 61));
add(entities.ammobox1556whiteTall2 (96.125, 61));
add(entities.ammobox1greenTall2 (96.125, 61));;
add(entities.ammobox1greenTall (96.125, 61));
add(entities.ammobox1green (93.25, 61));
add(entities.ammobox1brown (94.6875, 61));
add(entities.ammobox1green (96.125, 61))

add(entities.barrelburied2 (96.125, 67))



if (world.featureFlags.test) {
	add(createSign(14.5, 70, 'Public Island', (_, client) => goToMap(world, client, 'public-island'), entities.signDebug));
	add(createSignWithText(60.7, 60.2, 'Pickable items', `Click on the item to carry it around`, entities.signDebug));
	//add(entities.flower3Pickable(60, 60)).interact = (_, { pony }) => holdItem(pony, entities.flowerPick.type);
	add(entities.apple(61, 61)).interact = (_, { pony }) => holdItem(pony, entities.apple.type);
	add(entities.appleGreen2(61.3, 61.4)).interact = (_, { pony }) => holdItem(pony, entities.appleGreen2.type);
	add(entities.orange(60.3, 61.2)).interact = (_, { pony }) => holdItem(pony, entities.orange.type);
	add(entities.grapesPurple[0](60.67, 61.63)).interact = (_, { pony }) => holdItem(pony, entities.grapesPurple[0].type);
}

if (DEVELOPMENT) {
		
	//add(entities.winebarrel1(57.5, 120));
	//add(entities.winebarrel2(60, 120));

	const boxOfTests = add(entities.boxTests(66, 125));
	setEntityName(boxOfTests, 'Box of misc!');

	add(entities.particlesRadiation2(64, 133));

	add(entities.bed1Left(60, 115));
	add(entities.bed1aLeft(64, 115));
	add(entities.bed2Left(68, 115));

	add(entities.tenttop(70, 146));
	add(entities.tentbottom(67.8125, 143.917));

	//add(createSignWithText(70.5, 70.5, 'text', '      Line1\nLine2', entities.sign));

	add(entities.testobject1(72, 33));
	add(entities.testobject2(73.5, 33));
	add(entities.testobject3(75, 33));
	add(entities.testobject4(76.5, 33));
	add(entities.testobject5(78, 33));
	add(entities.testobject6(79.5, 33));
}

add(entities.caveSW (61, 17));
//Overmare

const addNPCTrader = (x: number, y: number) => {
	const entity = add(entities.npcShopkeeper(x, y));
	let delay = 5;
	entity.interact = tradeInteract;

	entity.serverUpdate = delta => {
		delay -= delta;

		if (delay < 0) {
			const rand = Math.random();

			if (rand < 0.1) {
				sayToAll(entity, 'Khajit has wares, if you have coin.', 'coin', MessageType.System, {});
				delay = random(2, 4, true);
			} else if (rand < 0.2) {
				sayToAll(entity, 'Give me twenty dollars\ngive me twenty dollars,\ngive me twenty dollars!\n🎵', 'money', MessageType.System, {});
				delay = random(2, 4, true);
			} else {
				delay = random(1, 3, true);
			}
		}
	};
};
addNPCTrader(39.84375, 25.25);
add(entities.bench1 (39.75, 26));

	if (isAutumn) {

	}

	function addSnowpony(x: number, y: number, type: number) {
		const snowpony = entities.snowponies[type - 1];
		const entity = add(snowpony(x, y + 0.5));
		lockTile(map, entity.x - 0.5, entity.y);
		lockTile(map, entity.x + 0.5, entity.y);
	}

	function addSnowPile(entity: ServerEntity) {
		add(entity);
		lockTile(map, entity.x - 0.5, entity.y);
		lockTile(map, entity.x + 0.5, entity.y);

		if (
			entity.type === entities.snowPileSmall.type ||
			entity.type === entities.snowPileMedium.type ||
			entity.type === entities.snowPileBig.type
		) {
			lockTile(map, entity.x - 0.5, entity.y - 1);
			lockTile(map, entity.x + 0.5, entity.y - 1);
		}

		if (
			entity.type === entities.snowPileMedium.type ||
			entity.type === entities.snowPileBig.type
		) {
			lockTile(map, entity.x - 1, entity.y);
			lockTile(map, entity.x - 0.5, entity.y + 1);
			lockTile(map, entity.x + 0.5, entity.y + 1);
		}

		if (entity.type === entities.snowPileBig.type) {
			lockTile(map, entity.x + 1, entity.y);
			lockTile(map, entity.x - 1.5, entity.y);
			lockTile(map, entity.x - 1, entity.y + 1);
			lockTile(map, entity.x + 1, entity.y + 1);
		}
	}


	if (isWinter) {
		addSnowpony(37.75, 123.75, 2);

		addSnowPile(entities.snowPileBig(67.06, 78.46));
	}

	function addXmasTree(x: number, y: number) {
		x -= 33;
		y -= 24;
		addEntities(entities.pine(x + 33, y + 24, 1));
		add(entities.xmasLights(x + 33, y + 24));
		add(entities.xmasLight(x + 33.22, y + 24.88));
		add(entities.xmasLight(x + 33.59, y + 24.04));
		add(entities.xmasLight(x + 32.28, y + 24.08));
		add(entities.xmasLight(x + 31.84, y + 24.42));
		add(entities.xmasLight(x + 30.97, y + 24.00));
		add(entities.xmasLight(x + 32.31, y + 22.63));
		add(entities.xmasLight(x + 31.63, y + 21.75));
		add(entities.xmasLight(x + 32.75, y + 20.92));
		add(entities.xmasLight(x + 32.19, y + 19.50));
		add(entities.xmasLight(x + 32.75, y + 18.17));
		add(entities.xmasLight(x + 33.38, y + 18.42));
		add(entities.xmasLight(x + 33.38, y + 19.79));
		add(entities.xmasLight(x + 33.94, y + 20.42));
		add(entities.xmasLight(x + 33.63, y + 22.33));
		add(entities.xmasLight(x + 34.00, y + 22.46));
		add(entities.xmasLight(x + 34.38, y + 21.83));
		add(entities.xmasLight(x + 35.00, y + 23.63));
		add(entities.xmasLight(x + 34.56, y + 24.17));
	}

	function addGraveWithGhost(x: number, y: number, tombType: number) {
		const tombs = [entities.tombstone1, entities.tombstone2];
		const tomb = add(tombs[tombType](x, y));
		const createGhost = tombType === 0 ? entities.ghost1 : entities.ghost2;
		const createGhostHooves = tombType === 0 ? entities.ghostHooves1 : entities.ghostHooves2;
		const ghost = add(createGhost(x + toWorldX(1), y));
		const hooves = add(createGhostHooves(x + toWorldX(1), y));
		return { tomb, ghost, hooves };
	}

	const addGhost = (x: number, y: number, tombType: number, anims?: number[]) => {
		const { ghost, hooves, tomb } = addGraveWithGhost(x, y, tombType);
		const randomDelay = () => random(1 * 60, 5 * 60, true);
		let delay = randomDelay();
		let resetDelay = 0;
		let reset = true;

		ghost.serverUpdate = delta => {
			delay -= delta;
			resetDelay -= delta;

			if (delay < 0) {
				const flip = Math.random() > 0.5;
				const anim = sample(anims || (tomb.type === entities.tombstone1.type ? [1, 3] : [1, 2, 3]))!;
				setEntityAnimation(ghost, anim, flip);
				setEntityAnimation(hooves, anim, flip);
				delay = randomDelay();
				reset = false;
				resetDelay = 5;
			} else if (!reset && resetDelay < 0) {
				setEntityAnimation(ghost, GhostAnimation.None);
				setEntityAnimation(hooves, GhostAnimation.None);
				reset = true;
			}
		};
	};

	const createEyes = (x: number, y: number) => {
		const entity = add(entities.eyes(x, y));
		let delay = 5;
		let open = true;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				if (open) {
					setEntityAnimation(entity, 1);
					delay = 0.2;
					open = false;
				} else {
					setEntityAnimation(entity, 0);
					delay = random(5, 10, true);
					open = true;
				}
			}
		};
	};

	const addJacko = (x: number, y: number) => {
		add(entities.jacko(x, y)).boop = boopLight;
	};

	const addJackoLanternSpot = (x: number, y: number) => {
		const giveLantern = give(entities.jackoLanternOn.type, 'Now go collect some Mint-Als!');

		add(createSign(x, y, 'Jack-o-Lanterns', giveLantern, entities.signQuest));

		addJacko(x + 0.5, y - 0.3);
		addJacko(x - 0.3, y + 0.3);

		add(entities.jackoLanternOff(x + 0.2, 17.7 + y - 18.5));
		add(entities.jackoLanternOff(x + 0.7, 17.8 + y - 18.5));
		add(entities.jackoLanternOff(x + 0.3, y + 0.2));
		add(entities.jackoLanternOff(x + 0.7, y + 0.5));
		add(entities.jackoLanternOn(x, 19.2 + y - 18.5));
		add(entities.jackoLanternOn(x + 0.5, 19.4 + y - 18.5));
		add(entities.jackoLanternOn(x - 0.9, 19.2 + y - 18.5));
	};

	if (isHalloween) {
		const donateX = 64, donateY = 79;
		add(createSign(donateX, donateY, 'Donate Mint-Als', donateCandy, entities.signDonate));
		add(entities.box(donateX + 0.1, donateY + 1.2)).interact = donateCandy;

		add(entities.jackoOn(132.69, 108.79));
	
		addGhost(149.84, 100.58, 1);

		createEyes(137.22, 112.27);
		addJackoLanternSpot(165.00, 95.00);
	}

	if (isChristmas) {
		addEntities(createToyStash(103.87, 86.12));

		const donateX = 64, donateY = 79;
		add(createSign(donateX, donateY, 'Donate gifts', donateGift, entities.signDonate));

		const xmasTreeY = 49.5, xmasTreeX = 40.25;
		addXmasTree(33 + xmasTreeX, 24 + xmasTreeY);
		add(entities.giftPilePine(33 + xmasTreeX, 24.5 + xmasTreeY));
		add(createCookieTable(32.7 + xmasTreeX, 26.5 + xmasTreeY));
	}

	if (isEaster) {
		const giveBasket = give(entities.basket.type);

		// spot 1
		add(entities.basketBin(73.00, 74.00)).interact = giveBasket;
		add(entities.eggBasket2(73.53, 74.88));
		add(entities.eggBasket3(74.41, 73.92));
		add(entities.eggBasket4(74.16, 74.17));
		add(createSign(74.00, 73.80, 'Egg baskets', giveBasket, entities.signQuest));

		// spot 2
		add(entities.basketBin(33 + 70, 34 + 53)).interact = giveBasket;
		add(entities.eggBasket2(33.53 + 70, 34.88 + 53));
		add(entities.eggBasket3(34.41 + 70, 33.92 + 53));
		add(entities.eggBasket4(34.16 + 70, 34.17 + 53));
		add(createSign(34 + 70, 33.8 + 53, 'Egg baskets', giveBasket, entities.signQuest));

		// donation spot
		add(createSign(62.00, 78.00, 'Donate eggs', donateEgg, entities.signDonate));
		add(entities.barrel(62.15, 78.87)).interact = donateEgg;
	}
}

function updateMainMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	const isWinter = season === Season.Winter;

	for (let y = 0, i = 0; y < map.height; y++) {
		for (let x = 0; x < map.width; x++ , i++) {
			const tile = mainMapTiles[i];

			if (isWinter) {
				if (x > 18 && (tile === TileType.Water || tile === TileType.WalkableWater || tile === TileType.Boat)) {
					setTile(map, x, y, tile === TileType.Water ? TileType.Ice : TileType.WalkableIce);
				} else {
					setTile(map, x, y, tile);
				}
			} else {
				if (tile === TileType.Ice || tile === TileType.SnowOnIce) {
					setTile(map, x, y, TileType.Water);
				} else if (tile === TileType.WalkableIce) {
					setTile(map, x, y, TileType.WalkableWater);
				} else {
					setTile(map, x, y, tile);
				}
			}
		}
	}

	snapshotTiles(map);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createCopyMainMap(world: World): ServerMap {
	const mapSize = 25;
	const map = createServerMap('secondmap', MapType.None, mapSize, mapSize, TileType.Grass);

	map.flags |= MapFlags.EdibleGrass;

	// spawns

	map.spawnArea = rect(51, 21, 8, 8);

	map.spawns.set('harbor', rect(5.2, 72.2, 3.4, 2.6));
	map.spawns.set('cave', rect(75.5, 27, 2, 2));

	map.spawns.set('lake', rect(134, 68, 2, 1));
	map.spawns.set('bridge', rect(107, 37, 2, 2));
	map.spawns.set('forest', rect(105, 91, 3, 3));
	map.spawns.set('graveyard', rect(146, 101, 3, 3));
	map.spawns.set('pumpkins', rect(71, 125, 3, 3));

	map.spawns.set('center', rect(74, 74, 2, 2));
	map.spawns.set('topleft', rect(17, 10, 3, 3));
	map.spawns.set('topright', rect(131, 17, 3, 3));
	map.spawns.set('bottomleft', rect(17, 149, 3, 3));
	map.spawns.set('bottomright', rect(154, 140, 3, 3));

	// tiles

	deserializeMap(map, copyMainMapData);

	if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	const giveLantern = give(entities.lanternOn.type);

	const isWinter = world.season === Season.Winter;
	const isHalloween = world.holiday === Holiday.Halloween;

	const addWoodenFence = createWoodenFenceMaker(world, map);
	const addStoneWall = createStoneWallFenceMaker(world, map);

	function add(entity: ServerEntity) {
		if (entity.x < 0 || entity.x > map.width || entity.y < 0 || entity.y > map.height) {
			if (DEVELOPMENT) {
				logger.warn(`skipped entity (${getEntityTypeName(entity.type)}) outside map (${entity.x} ${entity.y})`);
			}

			return { x: entity.x, y: entity.y } as ServerEntity;
		}

		return world.addEntity(entity, map);
	}

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	function addTree(x: number, y: number, variant: number, web = false, spider = false) {
		addEntities(entities.tree(x, y, variant, web, spider && !isWinter));
	}

	function cliffNE(x: number, y: number) {
		add(entities.cliffTopNE(x + 0.5, y));
		lockTiles(map, x - 1, y - 1, 3, 3);
	}

	const cliffDecals = [entities.cliffDecal1, entities.cliffDecal3, entities.cliffDecal2];

	function cracksS(x: number, y: number) {
		const code = (Math.random() * 1000) % 64;
		const index1 = code & 0b11;
		const index2 = (code >> 2) & 0b11;
		const index3 = (code >> 4) & 0b11;
		index1 && index1 !== 3 && add(cliffDecals[index1 - 1](x + 0.5, y - 1)); // no decal 2 here
		index2 && add(cliffDecals[index2 - 1](x + 0.5, y));
		index3 && add(cliffDecals[index3 - 1](x + 0.5, y + 1));
	}

	function cracksSLeft(x: number, y: number) {
		const code = (Math.random() * 1000) % 4;
		(code & 0b01) && add(entities.cliffDecalL(x + 0.5, y - 1));
		(code & 0b10) && add(entities.cliffDecalL(x + 0.5, y));
	}

	function cracksSRight(x: number, y: number) {
		const code = (Math.random() * 1000) % 4;
		(code & 0b01) && add(entities.cliffDecalR(x + 0.5, y - 1));
		(code & 0b10) && add(entities.cliffDecalR(x + 0.5, y));
	}

	function cliffSW(x: number, y: number) {
		add(entities.cliffSW(x + 0.5, y - 2));
		lockTiles(map, x - 1, y - 4, 3, 7);
		cracksSLeft(x, y);
	}

	function cliffSE(x: number, y: number) {
		add(entities.cliffSE(x + 0.5, y - 2));
		lockTiles(map, x - 1, y - 3, 3, 6);
		cracksSRight(x, y);
	}

	function cliffS(x: number, y: number) {
		add(entities.cliffS2(x + 0.5, y - 1));
		lockTiles(map, x, y - 2, 1, 5);
		cracksS(x, y);
	}

	function cliffSStart(x: number, y: number) {
		add(entities.cliffS1(x + 0.5, y - 1));
		lockTiles(map, x, y - 2, 1, 5);
		cracksS(x, y);
	}

	function cliffSEnd(x: number, y: number) {
		add(entities.cliffS3(x + 0.5, y - 1));
		lockTiles(map, x, y - 2, 1, 5);
		cracksS(x, y);
	}

	function cliffS1(x: number, y: number) {
		add(entities.cliffSb(x + 0.5, y - 1));
		lockTiles(map, x, y - 2, 1, 5);
		cracksS(x, y);
	}

	function cliffS1Entrance(x: number, y: number) {
		add(entities.cliffSbEntrance(x + 0.5, y - 1));
		lockTiles(map, x, y - 2, 1, 5);
	}

	function cliffRightWithTrimNoEdge(x: number, y: number, h: number) {
		cliffRight(x, y, h);
		cliffTrimRight(x + 1, y, h, false);
	}

	function cliffRightWithTrim(x: number, y: number, h: number) {
		cliffRight(x, y - 3, h - 3);
		cliffTrimRight(x + 1, y, h);
	}

	function cliffLeftWithTrim(x: number, y: number, h: number) {
		cliffLeft(x, y - 3, h - 3);
		cliffTrimLeft(x, y, h);
	}

	function cliffLeft(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.cliffTopW(x + 0.5, y - i));
			lockTiles(map, x, y - i - 1, 2, 3);
		}
	}

	function cliffRight(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.cliffTopE(x + 0.5, y - i));
			lockTiles(map, x - 1, y - i - 1, 2, 3);
		}
	}

	function cliffTrimLeft(x: number, y: number, h: number) {
		add(entities.cliffBotTrimLeft(x - 0.5, y));

		for (let i = 0; i < (h - 2); i++) {
			add(entities.cliffMidTrimLeft(x - 0.5, y - 1 - i));
		}

		add(entities.cliffTopTrimLeft(x - 0.5, y - h + 1));
	}

	function cliffTrimRight(x: number, y: number, h: number, botTrim = true) {
		if (botTrim) {
			add(entities.cliffBotTrimRight(x + 0.5, y));
		} else {
			add(entities.cliffMidTrimRight(x + 0.5, y));
		}

		for (let i = 0; i < (h - 2); i++) {
			add(entities.cliffMidTrimRight(x + 0.5, y - 1 - i));
		}

		if (h > 1) {
			add(entities.cliffTopTrimRight(x + 0.5, y - h + 1));
		}
	}

	function cliffSSection(x: number, y: number, w: number) {
		cliffSStart(x, y);

		for (let i = 1; i < (w - 1); i++) {
			cliffS(x + i, y);
		}

		cliffSEnd(x + w - 1, y);
	}

	function cliffSESection(x: number, y: number, w: number) {
		for (let i = 0; i < w; i++) {
			cliffSE(x + i, y - i);
		}
	}

	function cliffSWSection(x: number, y: number, w: number) {
		for (let i = 0; i < w; i++) {
			cliffSW(x + i, y + i);
		}
	}


	// harbor ramp
	cliffLeftWithTrim(23, 50, 6);
	cliffSW(23, 50);
	cliffSSection(24, 50, 5);
	cliffSE(29, 50);
	cliffRightWithTrim(29, 50, 7);
	cliffSESection(30, 45, 2);
	cliffRightWithTrim(31, 44, 5);
	cliffSESection(32, 41, 1);
	cliffRightWithTrim(32, 41, 4);
	cliffSESection(33, 39, 2);
	cliffRightWithTrim(34, 38, 5);
	cliffNE(34, 33);
	// no path spot
	cliffRightWithTrimNoEdge(33, 32, 6);
	cliffSE(34, 28);
	cliffRightWithTrim(34, 28, 5);
	cliffSESection(35, 25, 2);
	cliffS1(37, 23);
	cliffSE(38, 23);
	cliffRightWithTrim(38, 23, 4);
	cliffSESection(39, 21, 2);
	cliffRightWithTrim(40, 20, 4);
	cliffSESection(41, 18, 1);
	cliffS1(42, 17);
	cliffSE(43, 17);
	// corner
	cliffSSection(44, 16, 2);
	cliffSE(46, 16);
	cliffS1(47, 15);
	cliffSW(48, 16);
	cliffSSection(49, 16, 2);
	cliffSESection(51, 16, 2);
	// end corner
	cliffSSection(53, 14, 3);
	cliffSW(56, 15);
	cliffSSection(57, 15, 2);
	cliffSE(59, 15);
	cliffSSection(60, 14, 3);
	cliffSWSection(63, 15, 2);
	cliffS1(65, 16);
	cliffSW(66, 17);
	cliffLeftWithTrim(67, 19, 4);
	cliffSW(67, 19);
	cliffLeftWithTrim(68, 23, 6);
	cliffSW(68, 23);
	cliffLeftWithTrim(69, 25, 4);
	cliffSW(69, 25);
	cliffSSection(70, 25, 4);
	cliffSE(74, 25);

	// mine entrance
	cliffS1Entrance(75, 24);
	cliffS1Entrance(76, 24);
	cliffS1Entrance(77, 24);

	cliffSW(78, 25);
	cliffS1(79, 25);
	cliffSW(80, 26);
	cliffSSection(81, 26, 3);
	cliffSE(84, 26);
	cliffSSection(85, 25, 2);
	cliffSE(87, 25);
	cliffRightWithTrim(87, 25, 5);
	cliffNE(87, 20);
	cliffNE(86, 19);
	cliffRightWithTrimNoEdge(85, 18, 1);
	cliffNE(85, 17);
	cliffRightWithTrimNoEdge(84, 16, 3);
	cliffSESection(85, 15, 2);
	cliffS1(87, 13);
	cliffSW(88, 14);
	cliffSSection(89, 14, 2);
	cliffSE(91, 14);
	cliffRightWithTrim(91, 14, 6);
	// river ramp
	cliffLeftWithTrim(96, 14, 6);
	cliffSW(96, 14);
	cliffSSection(97, 14, 3);
	cliffSE(100, 14);
	cliffSSection(101, 13, 3);
	cliffSE(104, 13);
	cliffRightWithTrim(104, 13, 5);
	cliffSESection(105, 10, 1);
	cliffRightWithTrim(105, 10, 5);
	cliffSESection(106, 7, 1);
	cliffS1(107, 6);
	cliffSE(108, 6);
	cliffRightWithTrim(108, 6, 4);
	cliffSESection(109, 4, 2);
	cliffRightWithTrim(110, 3, 4);

	const plankWidth = 78 / tileWidth;
	const plankHeight = 12 / tileHeight;

	const plank = () => sample(entities.planks)!;
	const shortPlank = () => sample(entities.planksShort)!;

	// orchard / mine entrance
	const mineEntrance = add(entities.mineEntrance(76.5, 23.08));
	// const mineClosed = add(entities.mineClosed(76.5, 23.08));
	// setEntityName(mineClosed, 'Mine Closed');

	if (true) {
		add(entities.collider1x1(74.50, 25.17));
		add(entities.collider1x1(77.50, 25.21));
		mineEntrance.interact = (_, client) => goToMap(world, client, 'cave');
		add(entities.triggerHouseDoor(76.50, 25.88)).trigger = (_, client) => goToMap(world, client, 'cave');
		add(entities.mineRailsFadeUp(76.5, 25));
		add(entities.mineCart(74, 28));
	}

	add(createBoxOfLanterns(79.84, 29.00));

	add(entities.tree5Stump(78.53, 30.04));


	add(entities.barrel(64, 41));
	add(entities.barrelTall(64, 41));
	add(entities.barrel1blue(65.25, 41));
	add(entities.barrel1khakiTall(65.25, 41));
	add(entities.barrelburied1(66.5, 41));
	add(entities.barrelburied2(67.75, 41));

	// bridge
	add(plank()(110.7, 36.60));
	add(shortPlank()(112.56, 36.60));
	add(shortPlank()(110.18, 37.08));
	add(plank()(112.06, 37.08));
	add(plank()(110.71, 37.58));
	add(shortPlank()(112.59, 37.58));
	add(shortPlank()(110.21, 38.08));
	add(plank()(112.09, 38.08));
	add(plank()(110.63, 38.58));
	add(shortPlank()(112.50, 38.58));
	add(entities.plankShadow(111.46, 38.50));
	add(entities.pierLeg(111.46, 38.50));

	add(entities.collider3x1(110, 36));
	add(entities.collider3x1(110, 39));

	// pier
	const pierX = 0;
	const pierY = 8 / tileHeight;

	add(createSignWithText(pierX + 8.5, pierY + 71.1, 'Party Island',
		`Hop on the boat to travel to an island, that is unique to your party`));

	add(entities.triggerBoat(7.5, 70)).trigger = (_, client) => goToMap(world, client, 'island');

	addEntities(entities.fullBoat(7, 69.66));
	add(entities.pierLeg(pierX + 10, pierY + 72.6));
	add(entities.pierLeg(pierX + 11.9, pierY + 72.6));
	add(entities.pierLeg(pierX + 5, pierY + 74.6));
	add(entities.pierLeg(pierX + 6.9, pierY + 74.6));
	add(entities.pierLeg(pierX + 8.8, pierY + 74.6));
	const plankOffsets = [0, -1, 0, -2, -1, -1, 0, -2, -1].map(x => x / tileWidth);

	for (let y = 0; y < 9; y++) {
		const maxX = y < 5 ? ((y % 2) ? 5 : 4) : ((y % 2) ? 3 : 2);
		const baseX = pierX + 4.5 + ((y % 2) ? 0 : (plankWidth / 2)) + plankOffsets[y];
		const baseY = pierY + 71 - (9 / tileHeight);

		for (let x = 0; x < maxX; x++) {
			if ((x === 0 && (y % 2)) || (x === (maxX - 1) && (y % 2))) {
				const ox = x === 0 ? (18 / tileWidth) : (-18 / tileWidth);
				add(shortPlank()(baseX + ox + x * plankWidth, baseY + y * plankHeight));
			} else {
				add(plank()(baseX + x * plankWidth, baseY + y * plankHeight));
			}
		}
	}


	add(entities.plankShadowShort(pierX + 5.09, pierY + 74.08 - plankHeight * 6));
	add(entities.plankShadowShort(pierX + 5.06, pierY + 74.08 - plankHeight * 4));
	add(entities.plankShadowShort(pierX + 5.09, pierY + 74.08 - plankHeight * 2));
	add(entities.plankShadowShort(pierX + 5.06, pierY + 74.08));

	add(entities.plankShadowShort(pierX + 8.84, pierY + 74.12 - plankHeight * 2));
	add(entities.plankShadowShort(pierX + 8.78, pierY + 74.12 - plankHeight));
	add(entities.plankShadowShort(pierX + 8.81, pierY + 74.12));

	add(entities.plankShadow(pierX + 11.68, pierY + 72.62));
	add(entities.plankShadow2(pierX + 11.68 - plankWidth, pierY + 72.62));
	add(entities.plankShadowShort(pierX + 13.5, pierY + 72.45));

	add(entities.plankShadow2(pierX + 5.75, pierY + 74.62));
	add(entities.plankShadow(pierX + 5.75 + plankWidth, pierY + 74.62));

	add(entities.lanternOn(pierX + 13.25, pierY + 70.83));
	add(entities.lanternOn(pierX + 13.31, pierY + 73.04));
	add(entities.lanternOn(pierX + 9.31, pierY + 73.10));
	add(entities.lanternOn(pierX + 9.63, pierY + 70.88));
	add(entities.lanternOn(pierX + 4.72, pierY + 70.96));
	add(entities.lanternOn(pierX + 4.69, pierY + 74.96));

	add(entities.barrel(pierX + 13.75, pierY + 73.71));
	add(entities.barrel(pierX + 13.56, pierY + 74.46));
	add(entities.barrel(pierX + 14.34, pierY + 74.17));
	add(entities.barrel(pierX + 16.56, pierY + 76.62));
	add(entities.barrel(pierX + 5.41, pierY + 71.21));
	add(entities.barrel(pierX + 13.96, pierY + 67.67));
	add(entities.barrel(pierX + 14.75, pierY + 67.96));



	add(createSignWithText(70.5, 70.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

	addEntities(createToyStash(47.00, 55.00));

	addEntities(entities.pine3(72.78, 64.13, 0));

	const addCat = (x: number, y: number) => {
		const entity = add(entities.cat(x, y));
		let delay = 5;
		let boopDelay = 5;
		let hideDelay = 5;
		let hidden = false;

		entity.boopY = -0.1;
		entity.boop = () => {
			if (!hidden && boopDelay < 0) {
				setTimeout(() => sayToAll(entity, '😠', '😠', MessageType.Thinking, {}), 500);
				boopDelay = random(5, 10, true);
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;
			boopDelay -= delta;
			hideDelay -= delta;

			if (hideDelay < 0 && delay < 0) {
				if (hidden) {
					hidden = false;
					setEntityAnimation(entity, CatAnimation.Enter);
					hideDelay = random(30, 60, true);
					delay = random(2, 4, true);
				} else {
					hidden = true;
					setEntityAnimation(entity, CatAnimation.Exit);
					hideDelay = random(15, 30, true);
				}
			} else if (!hidden && delay < 0) {
				const rand = Math.random();

				if (rand < 0.1) {
					sayToAll(entity, 'meow', 'meow', MessageType.System, {});
					delay = random(2, 4, true);
				} else if (rand < 0.5) {
					setEntityAnimation(entity, CatAnimation.Wag);
					delay = random(2, 4, true);
				} else {
					setEntityAnimation(entity, CatAnimation.Blink);
					delay = random(2, 4, true);
				}
			}
		};
	};

	// trees - top
	addTree(45.00, 45.00, 1);
	addTree(42.00, 47.00, 2 + 4, false, isHalloween);
	addTree(48.00, 50.00, 0 + 8, true, true);

	addEntities(entities.tree4(71.50, 147.00, 0));
	addEntities(entities.tree5(70.00, 146.00, 1));
	add(entities.trees2[2](68.50, 148.00));

	// trees - bottom right
	addTree(83.00, 87.00, 1);

	// trees - 80x80
	addTree(102.71, 82.41, 0);
	addTree(107.28, 114.20, 2, isHalloween);

	// top right
	addTree(147.56, 95.00, 1 + 8);

	addEntities(entities.pine(141.13, 45.67, 0));
	addEntities(entities.pine(138.31, 52.33, 0));
	addEntities(entities.pine(148.25, 49.00, 0));
	addEntities(entities.pine3(136.06, 53.88, 0));
	add(entities.treeStump1(156.56, 61.29));
	add(entities.treeStump2(155.44, 60.38));
	add(entities.treeStump1(157.41, 56.67));

	// forest
	addTree(122.69, 106.50, 0);
	add(entities.lanternOn(49.25, 142.08));
	add(entities.lanternOn(54.97, 142.96));
	add(entities.lanternOn(45.53, 146.04));

	// graveyard
	addStoneWall(142, 98, 2, false, true); // left (1)
	addStoneWall(142, 104, 2, false, false, true); // left (2)
	addStoneWall(142, 98, 5); // top
	addStoneWall(152, 98, 5, false, true, true); // right
	addStoneWall(142, 108, 5); // bottom

	add(entities.lanternOnWall(148.00, 98.20));
	add(entities.lanternOnWall(144.00, 108.20));
	add(entities.lanternOnWall(152.00, 108.20));
	addCat(149, 108.19);

	// forest path
	add(entities.boxLanterns(52.50, 133.96)).interact = giveLantern;

	// bottom left

	addEntities(entities.pine3(105.75, 124.75, 0));

	// bottom center
	addStoneWall(103, 146.5, 3);

	// bottom right
	addWoodenFence(143, 144.5, 2);

	addCat(67.06, 71);

	// lights

	//const addJacko = createAddLight(world, map, entities.jacko);
	//const addTorch = createAddLight(world, map, entities.torch);

	// jack-o-lanterns
	// top left
	//addJacko(45, 48);

	add(entities.boxLanterns(66.5, 63.3)).interact = giveLantern;

	add(entities.treeStump1(70, 62.5));

	add(createSign(77.06, 60.16, 'Rose sign', give(entities.rose.type, `Here's your rose!`), entities.sign));

	if (world.featureFlags.test) {
		add(createSign(14.5, 70, 'Public Island', (_, client) => goToMap(world, client, 'public-island'), entities.signDebug));
		add(createSignWithText(60.7, 60.2, 'Pickable items', `Click on the item to carry it around`, entities.signDebug));
		//add(entities.flower3Pickable(60, 60)).interact = (_, { pony }) => holdItem(pony, entities.flowerPick.type);
		add(entities.apple(61, 61)).interact = (_, { pony }) => holdItem(pony, entities.apple.type);
		add(entities.appleGreen2(61.3, 61.4)).interact = (_, { pony }) => holdItem(pony, entities.appleGreen2.type);
		add(entities.orange(60.3, 61.2)).interact = (_, { pony }) => holdItem(pony, entities.orange.type);
		add(entities.grapesPurple[0](60.67, 61.63)).interact = (_, { pony }) => holdItem(pony, entities.grapesPurple[0].type);
	}


	if (DEVELOPMENT) {
		add(entities.tenMm(51, 56)).interact = (_, { pony }) => holdItem(pony, entities.tenMm.type);
		const boxOfGuns = add(entities.boxGuns(60, 56));
		setEntityName(boxOfGuns, 'Box of guns!');

		add(entities.baseballbat(70, 54)).interact = (_, { pony }) => holdItem(pony, entities.baseballbat.type);
		const boxOfMelee = add(entities.boxMelee(73, 53));
		setEntityName(boxOfMelee, 'Box of melee weapons!');
	}

	if (!DEVELOPMENT || DEVELOPMENT) {
		const boxOfGuns2 = add(entities.boxGuns(15, 53.5));
		setEntityName(boxOfGuns2, 'Box of guns!');
	}

	if (BETA) {
		const objects = [
			entities.fence1, entities.box, entities.boxLanterns, entities.gift3, entities.pumpkin, entities.sign,
			entities.rope,
		].map(e => e.type);

		add(createSign(62.7, 58.2, 'Jack-o-Lanterns', give(entities.jackoLanternOn.type, 'Have a lantern'), entities.signDebug));
		add(createSign(62.7, 60.2, 'Pickable objects', (_, client) => holdItem(client.pony, sample(objects)!), entities.signDebug));
		add(createSign(55.0, 25.0, 'Go back', (_, client) => goToMap(world, client, '', 'spawn')));
	}

	// new added on Halloween
	addEntities(entities.tree4(155.18, 100.04, 1));
	addEntities(entities.tree4(144.97, 96.25, 0));
	addEntities(entities.tree(153.60, 99.54, 2));
	addEntities(entities.pine(157.50, 96.79, 0));
	add(entities.treeStump1(158.03, 110.12));
	add(entities.treeStump1(158.75, 112.91));
	add(entities.treeStump2(157.00, 111.50));

	// center lakes
	add(entities.waterRock1(77.66, 61.67));
	add(entities.waterRock7(76.56, 65.58));
	add(entities.waterRock8(76.97, 65.79));
	add(entities.waterRock10(83.47, 67.63));

	// sea
	add(entities.waterRock1(3.78, 61.96));
	add(entities.waterRock1(12.53, 75.88));
	add(entities.waterRock1(9.38, 80.50));
	add(entities.waterRock11(9.47, 66.88));
	add(entities.waterRock11(12.28, 70.71));
	add(entities.waterRock11(7.00, 91.25));

	// river
	add(entities.waterRock1(114.06, 1.96));
	add(entities.waterRock1(112.13, 17.92));
	add(entities.waterRock1(112.84, 28.38));
	add(entities.waterRock1(111.66, 35.75));
	add(entities.waterRock11(111.34, 12.25));
	add(entities.waterRock11(110.59, 39.75));

	// river+lake

	add(entities.waterRock1(105.63, 50.92));
	add(entities.waterRock4(143.91, 50.42));
	add(entities.waterRock5(137.81, 59.13));
	add(entities.waterRock8(128.75, 75.00));
	add(entities.waterRock7(140.59, 73.54));
	add(entities.waterRock10(140.94, 73.67));
	add(entities.waterRock8(140.59, 74.08));

	// bottom lake
	add(entities.waterRock1(95.34, 148.83));
	add(entities.waterRock2(98.56, 150.54));
	add(entities.waterRock3(95.44, 151.63));
	add(entities.waterRock4(95.75, 151.58));
	add(entities.waterRock5(92.44, 150.67));
	add(entities.waterRock6(92.72, 150.92));
	add(entities.waterRock8(92.75, 150.50));
	add(entities.waterRock9(98.81, 150.96));
	add(entities.waterRock10(98.41, 150.92));
	add(entities.waterRock4(95.03, 149.00));

	// forest puddle
	add(entities.waterRock5(140.44, 122.71));
	add(entities.waterRock4(140.13, 122.67));

	add(entities.bench1(18.69, 88.50));
	add(entities.bench1(27.94, 104.21));
	add(entities.bench1(22.56, 70.50));
	add(entities.bench1(25.28, 70.46));
	add(entities.benchBackH(128.85, 153.96));
	add(entities.benchBackH2(137.16, 153.96));

	updateMainMapSeason(world, map, world.season, world.holiday);

	addEntities(createBunny([
		point(133.75, 6.38),
		point(131.81, 5.29),
		point(128.88, 5.42),
		point(128.69, 7.00),
		point(131.72, 8.96),
		point(133.38, 8.13),
		point(133.09, 10.63),
		point(129.16, 9.33),
		point(128.84, 8.25),
		point(125.84, 9.96),
		point(124.91, 8.96),
		point(122.41, 10.83),
		point(119.44, 10.46),
		point(117.00, 10.25),
		point(115.16, 10.67),
		point(114.88, 11.58),
		point(113.97, 13.88),
		point(114.66, 15.33),
		point(114.34, 16.33),
		point(115.09, 17.75),
		point(115.41, 19.83),
		point(115.47, 24.79),
		point(116.84, 25.92),
		point(117.34, 28.17),
		point(120.56, 29.50),
		point(122.09, 30.50),
		point(121.28, 32.08),
		point(123.25, 29.92),
		point(126.31, 29.46),
		point(128.69, 33.00),
		point(131.22, 32.67),
		point(132.50, 31.25),
		point(134.47, 32.13),
		point(135.31, 29.88),
		point(136.41, 29.75),
		point(136.25, 28.25),
		point(134.59, 27.75),
		point(135.84, 25.38),
		point(136.22, 23.29),
		point(137.22, 23.25),
		point(137.78, 20.25),
		point(138.69, 19.29),
		point(137.34, 17.00),
		point(137.31, 14.21),
		point(134.41, 13.25),
		point(131.91, 11.83),
		point(132.34, 9.88),
	]));

	//housing
	add(entities.mmWallMiddle1(126.09375, 152.95833333333334));
	add(entities.mmWallMiddle1(120.875, 153));
	add(entities.mmWallMiddle1(124.71875, 153.08333333333334));
	add(entities.mmWallMiddle1(123.125, 152.95833333333334));
	add(entities.mmWallMiddle1(112.09375, 162.79166666666666));
	add(entities.mmWallMiddle1(114.65625, 162.70833333333334));
	add(entities.mmWallMiddle1(125.46875, 162.79166666666666));
	add(entities.mmWallMiddle1(123.46875, 162.5));
	add(entities.mmWallMiddle1(122, 162.66666666666666));
	add(entities.mmWallMiddle1(102.1875, 170.79166666666666));
	add(entities.mmWallMiddle1(100.21875, 170.54166666666666));
	add(entities.mmWallMiddle1(104.09375, 171));
	add(entities.mmWallMiddle1(113.90625, 171.54166666666666));
	add(entities.mmWallMiddle1(119.375, 171.75));
	add(entities.mmWallMiddle1(112.5, 171.54166666666666));
	add(entities.mmWallMiddle1(125, 171.75));
	add(entities.mmWallMiddle1(123.59375, 171.75));
	add(entities.mmWallMiddle1(122.1875, 171.75));
	add(entities.mmWallMiddle1(120.78125, 171.75));
	add(entities.bloodwall2(107.375, 167.79166666666666));
	add(entities.mmWallLeft(111.125, 171.54166666666666));
	add(entities.mmRoofLeft(109.9375, 172.08333333333334));
	add(entities.mmRoofLeft(117.875, 172.29166666666666));
	add(entities.mmRoofMiddle(111.90625, 172.08333333333334));
	add(entities.mmRoofMiddle(110.78125, 172.08333333333334));
	add(entities.mmRoofMiddle(119.09375, 172.29166666666666));
	add(entities.mmRoofMiddle(121.71875, 172.29166666666666));
	add(entities.mmRoofMiddle(123.96875, 172.29166666666666));
	add(entities.bloodwall1(111.5, 171.625));
	add(entities.bloodwall3(108.75, 173.375));
	add(entities.mmWallLeft(118, 171.75));
	add(entities.mmWallRight(115.3125, 171.54166666666666));
	add(entities.mmWallRight(126.40625, 171.75));
	add(entities.mmRoofRight(114.59375, 172.08333333333334));
	add(entities.mmRoofRight(126.65625, 172.29166666666666));
	add(entities.mmWindow(119.0625, 171.79166666666666));
	add(entities.mmWindow(124.3125, 171.79166666666666));
	add(entities.mmWindow(121.6875, 171.79166666666666));
	add(entities.mmWindowBroken(124.40625, 171.83333333333334));

	//military base
	add(entities.fencemetalleft(17.15625, 50.875));
	add(entities.fencemetalleft(27.96875, 50.875));
	add(entities.fencemetalleft(38.78125, 50.875));
	add(entities.fencemetalleft(1.46875, 64.67));
	add(entities.fencemetalleft(12.4375, 82.5));
	add(entities.fencemetalleft(29.59375, 82.5));
	add(entities.fencemetalleft(40.40625, 82.5));

	//woodpikes testing
	//add(entities.aaaaaaaaaaaa(bbbbbbbbbb, ccccccccccc));
	add(entities.woodpikes(43.25, 33));
	add(entities.woodpikes(46.5625, 33));
	add(entities.woodpikes(52, 33));
	add(entities.woodpikes(55.28125, 33));
	add(entities.woodpikes(58.5625, 33));
	add(entities.mmWallLeft(55.46875, 31.5));
	add(entities.mmWallMiddle1(56.84375, 31.5));
	add(entities.mmWallMiddle1(58.25, 31.5));
	add(entities.mmWallMiddle1(59.65625, 31.5));
	add(entities.mmWallRight(61.0625, 31.5));
	add(entities.mmRoofLeft(54.5625, 32.0416666666667));
	add(entities.mmRoofMiddle(55.78125, 32.0416666666667));
	add(entities.mmRoofMiddle(58.03125, 32.0416666666667));
	add(entities.mmRoofRight(60.34375, 32.0416666666667));
	add(entities.mmTruba(60.28125, 32.7083333333333));
	


	if (true) {
		const toLake = { icon: SignIcon.Lake, name: 'Lake' };
		const toHarbor = { icon: SignIcon.Boat, name: 'Harbor' };
		const toSpawn = { icon: SignIcon.Spawn, name: 'Spawn' };
		const toTownCenter = { icon: SignIcon.TownCenter, name: 'Town Center' };
		const toPineForest = { icon: SignIcon.PineForest, name: 'Pine Forest' };
		const toPartyIsland = { icon: SignIcon.Boat, name: 'Party Island' };
		const toGiftPile = { icon: SignIcon.GiftPile, name: 'Gift Pile' };
		const toMountains = { icon: SignIcon.Mountains, name: 'Mountains' };
		const toForest = { icon: SignIcon.Forest, name: 'Forest' };
		const toPumpkinFarm = { icon: SignIcon.Pumpkins, name: 'Pumpkin Farm' };
		const toFlowerField = { icon: SignIcon.Fields, name: 'Flower Field' };
		const toBarrelStorage = { icon: SignIcon.Barrels, name: 'Barrel Storage' };
		const toMines = { icon: SignIcon.Mines, name: 'Mines' };
		const toBridge = { icon: SignIcon.Bridge, name: 'Bridge' };
		const toCarrots = { icon: SignIcon.Carrots, name: 'Carrot farm' };

		addEntities(createDirectionSign(77, 72, {
			w: [toSpawn, toGiftPile, toHarbor, toPineForest, undefined],
			e: [toLake, toCarrots, toMines, toBarrelStorage],
			s: [toForest, toPumpkinFarm],
		}));

		addEntities(createDirectionSign(54.33, 70.58, {
			r: 1,
			n: [toSpawn, toMines],
			w: [toPineForest, toHarbor, toMountains],
			e: [toTownCenter, toLake],
		}));

		addEntities(createDirectionSign(36.00, 75.98, {
			w: [toHarbor, toMountains],
			e: [toSpawn, toTownCenter, toMines, toLake],
			s: [toPineForest],
		}));

		addEntities(createDirectionSign(19.34, 71.00, {
			n: [toMountains],
			w: [undefined, toPartyIsland],
			e: [toSpawn, toTownCenter, toPineForest],
		}));

		addEntities(createDirectionSign(24.86, 9.98, {
			r: 1,
			e: [toBridge, toMines, toLake],
			s: [toHarbor, toPineForest],
		}));

		addEntities(createDirectionSign(58.66, 54.88, {
			w: [toGiftPile],
		}));

		addEntities(createDirectionSign(54.38, 39.29, {
			r: 1,
			n: [toSpawn],
			e: [toMines, toBridge, toLake],
			s: [toTownCenter, toHarbor],
		}));

		addEntities(createDirectionSign(99.00, 40.15, {
			n: [toMountains, toBarrelStorage],
			w: [toSpawn, toMines, toHarbor],
			e: [toBridge, toCarrots],
			s: [toLake, toTownCenter, toForest],
		}));

		addEntities(createDirectionSign(122.75, 37.00, {
			r: 1,
			w: [toTownCenter, toSpawn, toMines],
			n: [toCarrots],
		}));

		addEntities(createDirectionSign(103.75, 70.10, {
			r: 1,
			n: [toBridge, toMountains, toCarrots],
			w: [toTownCenter, toHarbor],
			e: [toLake, toForest],
		}));

		addEntities(createDirectionSign(128.16, 102.13, {
			w: [toSpawn, toTownCenter, toHarbor],
			e: [toLake],
			s: [toFlowerField],
		}));

		addEntities(createDirectionSign(129.53, 140.75, {
			w: [toPumpkinFarm, toPineForest, toHarbor],
			e: [toFlowerField],
			n: [toForest, toLake, toTownCenter],
		}));

		addEntities(createDirectionSign(70.98, 135.85, {
			r: 1,
			n: [toSpawn, toTownCenter, toHarbor, toMines],
			w: [undefined, toPineForest],
			e: [toForest, undefined, toFlowerField],
		}));

		addEntities(createDirectionSign(54.91, 7.92, {
			w: [toHarbor, toPineForest],
			e: [toBridge, toMines, toLake],
		}));

		addEntities(createDirectionSign(90.17, 5.35, {
			w: [toHarbor, toPineForest],
			s: [toBridge, toMines, toLake],
		}));

		addEntities(createDirectionSign(78.41, 96.46, {
			w: [toTownCenter, toHarbor],
			e: [toForest, toLake],
			s: [toPumpkinFarm, toPineForest],
		}));

		addEntities(createDirectionSign(95.84, 25.33, {
			e: [toBarrelStorage],
		}));

		addEntities(createDirectionSign(77.15, 39.20, {
			n: [toMines],
			w: [undefined, toSpawn],
			e: [toBridge, toCarrots, toLake],
		}));

		addEntities(createDirectionSign(106.80, 95.46, {
			r: 1,
			w: [toTownCenter, toPumpkinFarm, toHarbor],
			n: [toLake, toMines, toCarrots],
			e: [undefined, toFlowerField],
		}));

		addEntities(createDirectionSign(17.67, 138.90, {
			n: [toHarbor, toMountains, toTownCenter],
		}));
	}

	const apples = [entities.apple, entities.apple2, entities.apple, entities.apple2, entities.appleGreen, entities.appleGreen2];
	const otherFruits = [entities.orange, entities.orange2, entities.pear, entities.banana];
	const guns = [entities.tenMm, entities.magnum, entities.lilMac, entities.sheptat];

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));
	ctrls.push(new ctrl.LightController(world, map));
	ctrls.push(new ctrl.CloudController(world, map, 5));
	ctrls.push(new ctrl.CollectableController(world, map, apples, 8, pickEntity, checkNotCollecting));
	ctrls.push(new ctrl.CollectableController(world, map, otherFruits, 3, pickEntity, checkNotCollecting));
	ctrls.push(new ctrl.CollectableController(world, map, guns, 3, pickEntity, checkNotCollecting));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.gift1, entities.gift2], 50, pickGift, undefined, undefined, undefined,
		() => world.holiday === Holiday.Christmas));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.candy], 60, pickCandy, checkLantern, undefined, undefined,
		() => world.holiday === Holiday.Halloween));

	ctrls.push(new ctrl.CollectableController(
		world, map, entities.eggs, 200, pickEgg, checkBasket, 5, undefined,
		() => world.holiday === Holiday.Easter));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.cap], 2, pickCap, checkNotCollecting, 1, positionCap,
		() => world.season === Season.Spring || world.season === Season.Summer));

	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(116.2, 14.2, 7.8, 9.6),
		count: 100,
		stages: [
			[entities.carrot4],
			[entities.carrot3],
			[entities.carrot2, entities.carrot2b],
			[entities.carrot1, entities.carrot1b],
		],
		growOnlyOn: TileType.Dirt,
		onPick: (_, client) => holdItem(client.pony, entities.carrotHeld.type),
		isActive: () => world.season !== Season.Winter,
	}));

	if (!DEVELOPMENT || DEVELOPMENT) {
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.bat, 2, 20, () => isNightTime(world.time)));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.firefly, 1, 40, () => world.season !== Season.Winter && isNightTime(world.time)));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.spritebot, 1.5, 3, () => world.season !== Season.Winter ));
	}

	if (BETA) {
		ctrls.push(new ctrl.WallController(world, map, entities.woodenWalls));
	}

	return map;
}
