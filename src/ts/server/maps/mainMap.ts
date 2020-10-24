import * as fs from 'fs';
import { sample, random } from 'lodash';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles } from '../serverMap';
import { TileType, Season, MapType, Holiday, MessageType, ServerFlags, MapFlags, EntityState, Point } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, pickEntity, checkNotCollecting, pickGift, checkLantern,
	pickCandy, checkBasket, pickEgg, pickCap, createRadroach } from '../mapUtils';
import {
	give, createWoodenFenceMaker, createParkFenceMaker, createStoneWallFenceMaker, createSign, createSignWithText,
	boopLight, createBoxOfLanterns
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap, NPC } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, /* GhostAnimation,*/ DogDarkAnimation, CatAnimation, animatedskeletonAnimation, caveeyesAnimation, ParticleRadiationAnimation, ShopkeeperAnimation } from '../../common/entities';
import { holdItem, isGift, unholdItem, getNextToyOrExtra, teleportTo } from '../playerUtils';
import { toInt, hasFlag, point } from '../../common/utils';
import { updateAccountState } from '../accountUtils';
import { saySystem, sayToAll } from '../chat';
import { tileHeight, SECOND, MINUTE } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation } from '../entityUtils';
//import { toWorldX } from '../../common/positionUtils';
import { deserializeTiles } from '../../common/compress';
import * as ctrl from '../controllers';
import { FlyingCritterController } from '../controllers';
import { isNightTime } from '../../common/timeUtils';
import { TRADE_ITEMS, getStateCounter } from '../trade';
import {
	placeInRow, antennae, caveElevator, pierBridge, house3, house4, house5, house6, tent1brownshort, tent1blueshort, tent1greenlong, tent2blue, tent2green, tent2brown, tent3,
} from '../mapBuildings';
import { encryptInfo } from '../characterUtils';

const mainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'main1.json'), 'utf8'));
const mainMapTiles = deserializeTiles(mainMapData.tiles);

function createCookieTable(x: number, y: number) {
	return entities.cookieTable(x, y + 0.5) as ServerEntity;
}

function createCookieTable2(x: number, y: number) {
	return entities.cookieTable2(x, y + 0.5) as ServerEntity;
}

function createToyStash(x: number, y: number) {
	return [
		//entities.giftPileSign(x, y - 0.1),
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

function tradeInteract(_: any, client: IClient) {
	client.openTradeInterface(
		{ tradeItems:
			[
			{ ...TRADE_ITEMS.confettiGun, have: getStateCounter(client.account, 'confetti') },
			{ ...TRADE_ITEMS.gift, have: getStateCounter(client.account, 'gifts') },
			{ ...TRADE_ITEMS.mintals, have: getStateCounter(client.account, 'mintals') },
			],
			caps: getStateCounter(client.account, 'caps'),
			message: 'Here is what I have for sale today!',
	});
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
	const isNewYears = holiday === Holiday.NewYears;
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

		if (!isWinter) {
		add(entities.cloverPatch4(43.94, 116.83));
		add(entities.cloverPatch4(51.00, 116.29));
		add(entities.cloverPatch4(60.47, 117.92));
		add(entities.cloverPatch4(58.16, 109.04));
		add(entities.cloverPatch3(60.66, 116.17));
		add(entities.cloverPatch3(57.13, 117.50));
		add(entities.cloverPatch3(58.06, 110.46));
		add(entities.cloverPatch5(48.88, 113.58));
		add(entities.cloverPatch5(64.38, 113.75));
		add(entities.cloverPatch5(41.97, 105.54));
		add(entities.cloverPatch4(52.97, 103.71));
		add(entities.cloverPatch3(82.25, 126.625));
		add(entities.cloverPatch4(85.5, 105.5));
		add(entities.cloverPatch5(82.50, 113.54));
		add(entities.cloverPatch3(103.38, 108.17));
		add(entities.cloverPatch3(106.09375, 124.875));
		add(entities.cloverPatch5(107.6875, 118.875));
		add(entities.cloverPatch5(105.91, 107.00));
		add(entities.cloverPatch5(104.47, 109.75));
		add(entities.cloverPatch4(117.47, 97.17));
		add(entities.cloverPatch6(89.69, 83.46));
		add(entities.cloverPatch6(108.50, 73.88));
		add(entities.cloverPatch3(99.00, 64.80));
		add(entities.cloverPatch5(97.78, 66.63));
		add(entities.cloverPatch5(90.38, 69.29));
		add(entities.cloverPatch6(80.59, 53.42));
		add(entities.cloverPatch6(115.03, 45.58));
		add(entities.cloverPatch7(84.66, 55.29));
		add(entities.cloverPatch7(116.16, 45.79));
		add(entities.cloverPatch5(81.72, 54.29));
		add(entities.cloverPatch5(43.53, 75.83));
		add(entities.cloverPatch7(46.38, 76.63));
		add(entities.cloverPatch3(69.98, 48.58));
		add(entities.cloverPatch3(73.11, 43.50));
		add(entities.cloverPatch5(67.27, 48.31));
		add(entities.cloverPatch5(74.25, 45.19));
		add(entities.cloverPatch6(69.94, 47.40));

		add(entities.clover1(71.25, 70.00));
		add(entities.cloverPatch4(55.38, 148.38));
		add(entities.cloverPatch4(42.91, 141.83));
		add(entities.cloverPatch5(64.66, 145.75));
		add(entities.cloverPatch5(48.78, 131.00));
		add(entities.cloverPatch6(46.34, 131.96));
		add(entities.cloverPatch6(91.16, 146.83));
		add(entities.cloverPatch6(134.22, 149.08));
		add(entities.cloverPatch6(133.78, 135.79));
		add(entities.cloverPatch4(156.84, 109.63));
		add(entities.cloverPatch4(123.19, 108.54));
		add(entities.cloverPatch3(152.09, 91.63));
		add(entities.cloverPatch3(126.94, 97.04));
		add(entities.cloverPatch7(149.22, 81.13));
		add(entities.cloverPatch6(157.34, 74.00));
		}

	if (isAutumn) {
		//add(entities.leafpileStickRed(151.19, 98.60));
//		add(entities.leaves5(150.11, 99.15));
//		add(entities.leaves5(143.66, 105.88));
//		add(entities.leaves4(149.91, 106.00));
//		add(entities.leaves2(143.14, 100.50));
//		add(entities.leaves1(67.00, 48.00));
		add(entities.leaves2(68.00, 45.00));
		add(entities.leaves3(61.20, 71.50));
		add(entities.leaves3(40.4375, 47.125));
		add(entities.leaves3(86.00, 47.00));
		add(entities.leaves4(83.50, 64.00));
		add(entities.leaves4(88.50, 58.00));
		add(entities.leaves4(71.50, 47.00));
		add(entities.leaves4(45.00, 76.20));
	//	add(entities.leaves4(84.00, 55.50));
	//	add(entities.leaves5(82.00, 54.00));
		add(entities.leaves5(69.00, 53.00));
		add(entities.leaves5(42.50, 48.70));
		add(entities.leaves3(70.50, 70.50));
		add(entities.leaves4(57.00, 89.00));
		add(entities.leaves4(117.28, 46.00));
		add(entities.leaves2(61.00, 86.00));
		add(entities.leaves3(66.00, 87.00));
		//add(entities.leafpileStickOrange(71.00, 69.50));
		//add(entities.leafpileSmallYellow(44.00, 45.50));
		//add(entities.leafpileSmallOrange(64.00, 72.00));
		//add(entities.leafpileStickOrange(67.50, 47.30));
		//add(entities.leafpileStickYellow(84.50, 46.30));
		//add(entities.leafpileMediumYellow(47.30, 75.50));
		//add(entities.leafpileMediumRed(51.00, 89.00));
		//add(entities.leafpileBigYellow(79.00, 54.50));
		//add(entities.leafpileBigstickRed(45.00, 52.20));
		//add(entities.leafpileBigstickRed(50.50, 88.00));
		//add(entities.leafpileSmallOrange(66.40, 58.00));
		//add(entities.leafpileBigstickOrange(66.50, 69.80));
		//add(entities.leafpileStickOrange(67.50, 71.60));
		//add(entities.leafpileSmallOrange(67.00, 70.50));
		//add(entities.leafpileSmallYellow(91.00, 95.70));
		//add(entities.leafpileBigYellow(84.00, 86.30));
		//add(entities.leafpileBigRed(94.00, 91.40));
		//add(entities.leafpileBigYellow(76.00, 96.00));
		//add(entities.leafpileMediumYellow(77.50, 97.50));
		//add(entities.leafpileBigstickRed(85.80, 74.00));
		//add(entities.leafpileMediumOrange(87.00, 75.50));
		//add(entities.leafpileMediumAltOrange(89.00, 83.50));
		//add(entities.leafpileMediumRed(80.00, 92.50));
		//add(entities.leafpileSmallOrange(80.00, 84.80));
		add(entities.leaves1(81.9375, 91));
		add(entities.leaves2(103.28125, 100.5));
		add(entities.leaves3(92.00, 93.00));
		add(entities.leaves4(95.00, 88.00));
		add(entities.leaves5(90.00, 85.00));
		add(entities.leaves1(93.00, 77.00));
		add(entities.leaves2(83.90625, 81));
		add(entities.leaves3(77.00, 82.00));
		add(entities.leaves4(75.00, 84.00));
		add(entities.leaves5(77.00, 91.00));
		add(entities.leaves1(84.00, 92.00));
		add(entities.leaves2(83.00, 97.00));
		add(entities.leaves3(81.71875, 92.625));
		add(entities.leaves4(93.5, 90.5));
		add(entities.leaves5(97.00, 88.00));
		add(entities.leaves1(75.00, 81.00));
		add(entities.leaves2(79.00, 95.00));
		add(entities.leaves1(79.00, 77.00));
		add(entities.leaves2(85.96875, 80.875));
		add(entities.leaves3(87.00, 71.00));
		//add(entities.leaves4(98.00, 73.00));
		//add(entities.leafpileBigYellow(96.25, 103.29));
		//add(entities.leafpileBigstickYellow(127.69, 95.46));
		//add(entities.leafpileBigOrange(118.63, 116.04));
		//add(entities.leafpileBigYellow(133.50, 135.38));
		//add(entities.leafpileBigRed(118.06, 136.38));
		//add(entities.leafpileBigOrange(143.25, 84.21));
		//add(entities.leafpileBigstickRed(89.69, 114.71));
		//add(entities.leafpileMediumRed(83.19, 112.88));
		//add(entities.leafpileMediumOrange(110.81, 126.13));
		//add(entities.leafpileMediumYellow(121.81, 137.21));
		//add(entities.leafpileMediumRed(137.50, 131.71));
		//add(entities.leafpileMediumOrange(123.69, 97.96));
		//add(entities.leafpileMediumYellow(109.75, 81.29));
		add(entities.leaves5(106.4375, 112.5));
		add(entities.leaves5(102.40625, 101.709));
		add(entities.leaves5(129.96875, 122.5));
		add(entities.leaves5(146.90625, 111.834));
		add(entities.leaves5(141.63, 135.04));
		add(entities.leaves4(112.40625, 127.709));
		add(entities.leaves4(143.69, 133.38));
		add(entities.leaves4(147.3125, 113.75));
		add(entities.leaves4(150.44, 93.88));
		add(entities.leaves4(85.15625, 82.5));
		add(entities.leaves4(117.6875, 111.2917));
		add(entities.leaves3(153.25, 94.96));
		add(entities.leaves3(156.44, 108.96));
		add(entities.leaves3(142.63, 134.71));
		add(entities.leaves3(151.44, 131.46));
		add(entities.leaves1(101.50, 114.71));
		add(entities.leaves3(102.50, 111.46));
		add(entities.leaves3(111.4375, 128.875));
		add(entities.leaves3(96.875, 82.875));
		add(entities.leaves3(119.125, 112.875));
		add(entities.leaves3(132.94, 105.29));
		add(entities.leaves2(148.88, 82.13));
		add(entities.leaves2(98.84375, 81.542));
		add(entities.leaves2(106.5, 115));
		add(entities.leaves2(130.06, 94.63));
		add(entities.leaves2(120.56, 106.79));
		add(entities.leaves2(157.90625, 120.5));
		add(entities.leaves2(142.00, 137.13));
		add(entities.leaves2(134.15625, 137.959));
		add(entities.leaves1(157.69, 88.71));
		add(entities.leaves1(149.69, 80.13));
		add(entities.leaves1(95.75, 82.25));
		add(entities.leaves1(108.63, 113.38));
		add(entities.leaves1(116.81, 116.79));
		add(entities.leaves1(108.125, 115.375));

		add(entities.leaves5(65.09, 24.92));
		add(entities.leaves5(42.56, 22.00));
		add(entities.leaves5(45.13, 28.96));
		add(entities.leaves5(71.13, 32.71));
		add(entities.leaves4(62.31, 32.54));
		add(entities.leaves3(41.78, 28.50));
		add(entities.leaves3(63.97, 24.17));
		add(entities.leaves2(66.75, 29.21));
		add(entities.leaves2(68.91, 31.42));
		add(entities.leaves2(59.72, 43.71));
		add(entities.leaves1(61.00, 42.75));
		add(entities.leaves1(47.53, 28.92));
		add(entities.leaves1(41.00, 25.04));
		add(entities.leaves3(66.09, 22.00));
		add(entities.leaves3(72.25, 21.00));
		add(entities.leaves4(69.91, 20.50));
		add(entities.leaves2(43.15625, 45.84));
		//add(entities.leafpileMediumRed(43.31, 29.25));
		//add(entities.leafpileStickYellow(66.63, 27.75));
		//add(entities.leafpileMediumYellow(62.44, 16.54));
		add(entities.leaves3(56.81, 17.17));
		add(entities.leaves1(50.16, 31.04));
		//add(entities.leafpileBigYellow(32.69, 69.21));
		//add(entities.leafpileMediumAltYellow(12.31, 63.63));
		//add(entities.leafpileSmallOrange(24.16, 78.67));
		//add(entities.leafpileStickYellow(11.88, 64.33));
		add(entities.leaves5(30.59, 66.50));
		add(entities.leaves5(32.41, 54.00));
		add(entities.leaves5(10.40625, 58.2917));
		add(entities.leaves4(25.91, 77.17));
		add(entities.leaves4(22.81, 66.79));
		add(entities.leaves3(29.69, 54.54));
		add(entities.leaves3(28.97, 64.92));
		add(entities.leaves3(24.41, 79.54));
		add(entities.leaves3(4.09375, 67.125));
		add(entities.leaves2(24.94, 67.25));
		add(entities.leaves2(34.81, 68.46));
		add(entities.leaves2(32.13, 56.08));
		add(entities.leaves2(2.15625, 68.125));
		add(entities.leaves2(29.03, 77.38));
		add(entities.leaves4(12.28125, 44.625));
		add(entities.leaves1(28.75, 66.67));
		add(entities.leaves1(29.97, 51.79));
		add(entities.leaves1(14.47, 65.58));
		add(entities.leaves1(31.38, 78.63));
		//add(entities.leafpileBigOrange(23.44, 36.88));
		//add(entities.leafpileMediumAltRed(13.09, 45.21));
		//add(entities.leafpileMediumYellow(31.22, 25.71));
		//add(entities.leafpileStickYellow(26.00, 26.13));
		//add(entities.leafpileSmallOrange(20.75, 19.58));
		add(entities.leaves5(24.03, 38.38));
		add(entities.leaves5(29.88, 38.88));
		add(entities.leaves5(28.16, 22.50));
		add(entities.leaves4(12.78, 42.71));
		add(entities.leaves4(26.53, 36.63));
		add(entities.leaves4(21.34, 20.21));
		add(entities.leaves4(26.84, 26.83));
		add(entities.leaves3(28.19, 43.67));
		add(entities.leaves3(28.94, 42.04));
		add(entities.leaves3(8.81, 47.42));
		add(entities.leaves3(24.50, 20.00));
		add(entities.leaves2(32.19, 35.04));
		add(entities.leaves2(30.81, 23.54));
		add(entities.leaves2(24.63, 20.63));
		add(entities.leaves2(39.19, 15.42));
		add(entities.leaves2(15.47, 46.88));
		//add(entities.leafpileSmallYellow(30.19, 40.88));
		//add(entities.leafpileBigRed(11.22, 9.63));
		//add(entities.leafpileMediumAltYellow(38.22, 7.71));
		//add(entities.leafpileStickRed(44.44, 6.25));
		//add(entities.leafpileSmallOrange(25.31, 8.46));
		add(entities.leaves5(20.84, 6.17));
		add(entities.leaves5(43.78, 6.04));
		add(entities.leaves4(9.06, 7.88));
		add(entities.leaves4(38.94, 5.75));
		add(entities.leaves4(40.34, 13.96));
		add(entities.leaves3(42.78, 15.04));
		add(entities.leaves3(22.81, 8.50));
		add(entities.leaves3(13.06, 9.71));
		add(entities.leaves2(25.25, 6.83));
		add(entities.leaves2(8.44, 5.50));
		add(entities.leaves1(9.16, 5.17));
		add(entities.leaves1(20.44, 5.21));
		add(entities.leaves1(33.75, 22.92));
		add(entities.leaves1(29.09, 21.21));
		add(entities.leaves1(42.03, 5.17));
		//add(entities.leafpileMediumAltOrange(59.41, 5.83));
		//add(entities.leafpileMediumAltYellow(90.59, 3.33));
		//add(entities.leafpileStickRed(75.69, 5.67));
		//add(entities.leafpileSmallOrange(70.53, 23.00));
		add(entities.leaves5(84.19, 21.67));
		add(entities.leaves5(77.75, 5.25));
		add(entities.leaves4(75.16, 3.92));
		add(entities.leaves4(76.31, 15.38));
		add(entities.leaves3(87.00, 20.79));
		add(entities.leaves3(76.91, 14.33));
		add(entities.leaves3(89.41, 4.63));
		add(entities.leaves3(71.38, 6.08));
		add(entities.leaves2(71.50, 7.08));
		add(entities.leaves2(83.16, 23.71));
		add(entities.leaves2(88.84, 2.71));
		add(entities.leaves1(84.00, 23.88));
		add(entities.leaves1(75.03, 16.58));
		add(entities.leaves1(87.81, 4.71));
		add(entities.leaves1(91.88, 2.29));
		add(entities.leaves1(73.13, 8.08));
		add(entities.leaves1(72.03, 23.00));
		//add(entities.leafpileStickRed(84.03, 36.21));
		//add(entities.leafpileSmallYellow(82.78, 30.21));
		add(entities.leaves5(81.00, 32.67));
		add(entities.leaves5(87.53, 34.88));
		add(entities.leaves4(87.78, 37.00));
		add(entities.leaves4(79.47, 35.29));
		add(entities.leaves4(87.69, 29.83));
		add(entities.leaves3(78.34, 36.75));
		add(entities.leaves3(73.16, 35.21));
		add(entities.leaves3(85.66, 33.13));
		add(entities.leaves2(82.81, 36.13));
		add(entities.leaves2(83.94, 28.75));
		add(entities.leaves2(81.94, 29.71));
		add(entities.leaves2(87.00, 29.50));
		add(entities.leaves1(83.81, 30.38));
		add(entities.leaves1(85.38, 37.54));
		add(entities.leaves1(84.44, 37.00));
		add(entities.leaves1(82.34, 20.67));
		add(entities.leaves5(62.47, 5.17));
		add(entities.leaves4(58.72, 6.75));
		add(entities.leaves2(61.34, 3.29));
		add(entities.leaves1(63.25, 5.17));
		add(entities.leaves2(64.00, 2.79));
		//add(entities.leafpileMediumYellow(107.56, 35.00));
		//add(entities.leafpileStickYellow(115.25, 22.21));
		//add(entities.leafpileBigYellow(119.63, 6.58));
		//add(entities.leafpileSmallYellow(105.16, 6.21));
		//add(entities.leafpileStickYellow(118.34, 33.83));
		add(entities.leaves5(108.16, 32.17));
		add(entities.leaves5(106.63, 21.54));
		add(entities.leaves5(123.50, 9.67));
		add(entities.leaves5(146.3125, 34.7917));
		add(entities.leaves4(119.25, 7.67));
		add(entities.leaves4(117.25, 8.50));
		add(entities.leaves4(99.06, 37.79));
		add(entities.leaves4(103.13, 19.50));
		add(entities.leaves4(102.75, 4.29));
		add(entities.leaves3(109.03, 24.79));
		add(entities.leaves3(100.38, 21.04));
		add(entities.leaves3(97.16, 36.79));
		add(entities.leaves3(107.97, 9.58));
		add(entities.leaves3(103.78, 7.21));
		add(entities.leaves3(125.94, 12.38));
		add(entities.leaves3(123.09, 12.08));
		add(entities.leaves3(117.41, 34.42));
		add(entities.leaves3(127.53, 38.17));
		add(entities.leaves2(115.56, 34.75));
		add(entities.leaves2(109.88, 33.42));
		add(entities.leaves2(108.41, 25.54));
		add(entities.leaves2(113.69, 21.25));
		add(entities.leaves2(116.34, 7.29));
		add(entities.leaves2(109.38, 7.79));
		add(entities.leaves2(99.69, 5.67));
		add(entities.leaves2(100.88, 19.29));
		add(entities.leaves2(103.63, 35.42));
		add(entities.leaves2(123.16, 36.71));
		add(entities.leaves1(115.16, 20.00));
		add(entities.leaves1(114.69, 22.75));
		add(entities.leaves1(106.69, 24.67));
		add(entities.leaves1(107.91, 8.17));
		add(entities.leaves1(98.56, 5.67));
		add(entities.leaves1(121.91, 6.42));
		add(entities.leaves1(121.84, 9.00));
		add(entities.leaves1(124.28, 13.38));
		add(entities.leaves1(146.75, 36.75));
		add(entities.leaves1(100.31, 36.67));
		add(entities.leaves1(103.75, 23.79));
		add(entities.leaves3(104.19, 15.67));
		add(entities.leaves2(104.00, 17.63));
		//add(entities.leafpileBigOrange(137.00, 24.29));
		//add(entities.leafpileMediumAltYellow(150.91, 9.96));
		//add(entities.leafpileStickYellow(138.81, 9.75));
		add(entities.leaves5(153.50, 23.21));
		add(entities.leaves5(151.94, 5.50));
		add(entities.leaves4(136.75, 8.54));
		add(entities.leaves2(148.34375, 6));
		add(entities.leaves3(146.5, 6));
		add(entities.leaves1(156.41, 26.67));
		add(entities.leaves1(152.66, 7.13));
		add(entities.leaves4(147.59375, 7.375));
		add(entities.leaves3(139.19, 10.50));
		add(entities.leaves3(141.06, 25.46));
		add(entities.leaves1(140.13, 27.13));
		add(entities.leaves1(153.84, 22.63));
		//add(entities.leafpileStickRed(141.97, 24.58));
		add(entities.leaves1(115.78, 44.00));
		add(entities.leaves2(117.47, 43.38));
		add(entities.leaves3(103.44, 44.88));
		add(entities.leaves2(102.97, 46.21));
		add(entities.leaves1(104.03, 46.50));
		add(entities.leaves4(97.44, 64.04));
		add(entities.leaves2(96.56, 62.67));
		add(entities.leaves3(118.56, 69.04));
		add(entities.leaves2(116.56, 69.13));
		add(entities.leaves1(117.59, 68.46));
		add(entities.leaves1(119.34, 70.96));
		add(entities.leaves2(87.13, 44.96));
	//	add(entities.leaves2(83.31, 53.04));
		add(entities.leaves5(155.84, 73.50));
		add(entities.leaves4(156.66, 75.67));
		add(entities.leaves1(154.56, 75.88));
		add(entities.leaves4(148.13, 80.63));
		add(entities.leaves2(147.16, 79.13));
		add(entities.leaves2(139.81, 83.63));
		add(entities.leaves3(141.75, 85.67));
		add(entities.leaves1(141.19, 84.75));
		add(entities.leaves1(133.78, 67.58));
		add(entities.leaves2(134.66, 67.67));
		add(entities.leaves3(136.22, 66.25));
		add(entities.leaves1(135.81, 67.83));
		add(entities.leaves1(142.66, 86.50));
		add(entities.leaves1(157.56, 77.25));
		add(entities.leaves2(158.03, 85.54));
		add(entities.leaves2(131.22, 95.79));
		add(entities.leaves1(125.72, 99.46));
		add(entities.leaves1(120.21875, 111.5));
		add(entities.leaves1(156.53125, 119));
		add(entities.leaves2(152.72, 99.21));
		add(entities.leaves2(147.91, 95.67));
		add(entities.leaves2(132.94, 107.50));
		add(entities.leaves3(131.41, 149.21));
		add(entities.leaves2(131.09, 148.13));
		add(entities.leaves1(131.72, 147.54));
		add(entities.leaves4(134.91, 148.83));
		add(entities.leaves4(137.22, 137.63));
		add(entities.leaves4(110.41, 130.33));
		add(entities.leaves4(118.78, 138.54));
		add(entities.leaves2(116.84, 137.79));
		add(entities.leaves2(112.13, 130.17));
		add(entities.leaves3(25.44, 84.75));
		add(entities.leaves1(26.38, 83.79));
		add(entities.leaves4(82.03125, 112));
		add(entities.leaves5(84.71875, 127.25));
		add(entities.leaves1(82.5, 111.25));
		add(entities.leaves5(41.75, 82.58));
	//	add(entities.leaves2(38.91, 80.96));
	//	add(entities.leaves1(40.78, 84.29));
	//	add(entities.leaves3(40.75, 81.38));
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
		addSnowpony(44.00, 57.00, 1);
		addSnowpony(65.00, 64.00, 1);
		addSnowpony(68.00, 65.00, 2);
		addSnowpony(84.00, 56.00, 2);
		addSnowpony(67.00, 82.00, 1);
		addSnowpony(59.00, 87.00, 2);
		addSnowpony(85.19, 152.67, 3);
		addSnowpony(86.16, 153.04, 6);
		addSnowpony(86.09, 122.83, 4);
		addSnowpony(115.09, 109.13, 5);
		addSnowpony(108.31, 128.29, 3);
		addSnowpony(88.44, 104.71, 7);
		addSnowpony(106.50, 86.13, 9);
		addSnowpony(107.31, 86.67, 8);
		addSnowpony(87.88, 92.33, 5);
		addSnowpony(107.50, 58.83, 1);
		addSnowpony(85.09, 56.92, 1);
		addSnowpony(83.38, 57.25, 6);
		addSnowpony(66.03, 83.13, 7);
		addSnowpony(51.69, 102.38, 1);
		addSnowpony(69.41, 112.50, 1);
		addSnowpony(67.84, 111.17, 4);
		addSnowpony(53.69, 133.33, 9);
		addSnowpony(59.75, 119.79, 6);
		addSnowpony(65.03, 156.46, 2);
		addSnowpony(49.13, 148.38, 3);
		addSnowpony(119.19, 149.96, 3);
		addSnowpony(136.06, 156.00, 7);
		addSnowpony(141.22, 130.92, 5);
		addSnowpony(116.06, 136.58, 2);
		addSnowpony(147.50, 101.04, 4);
		addSnowpony(138.91, 97.92, 3);
		addSnowpony(125.50, 88.75, 2);
		addSnowpony(137.13, 67.50, 7);
		addSnowpony(115.13, 65.88, 2);
		addSnowpony(135.53, 44.33, 2);
		addSnowpony(153.34, 51.00, 5);
		addSnowpony(156.78, 60.08, 3);
		addSnowpony(116.88, 46.79, 8);
		addSnowpony(123.56, 53.67, 3);
		addSnowpony(100.56, 44.75, 4);
		addSnowpony(156.31, 124.88, 3);
		addSnowpony(149.50, 150.00, 6);
		addSnowpony(54.41, 132.83, 8);

		addSnowpony(29.69, 67.63, 1);
		addSnowpony(26.72, 44.42, 2);
		addSnowpony(23.22, 26.04, 3);
		addSnowpony(20.97, 27.21, 4);
		addSnowpony(12.97, 14.71, 5);
		addSnowpony(37.81, 28.21, 6);
		addSnowpony(50.5, 7, 7);
		addSnowpony(81.78, 18.00, 8);
		addSnowpony(80.00, 19.50, 1);
		addSnowpony(84.25, 3.08, 2);
		addSnowpony(97.19, 21.25, 3);
		addSnowpony(86.47, 38.42, 4);
		addSnowpony(122.47, 27.42, 5);
		addSnowpony(133.44, 7.54, 6);
		addSnowpony(130.31, 9.04, 7);
		addSnowpony(143.41, 19.42, 8);
		addSnowpony(20.63, 78.13, 1);
		addSnowpony(25.25, 90.63, 2);
		addSnowpony(27.56, 102.08, 3);
		addSnowpony(22.19, 109.83, 4);
		addSnowpony(5.72, 113.42, 5);
		addSnowpony(2.19, 116.75, 6);
		addSnowpony(13.75, 138.71, 7);
		addSnowpony(3.50, 150.63, 8);
		addSnowpony(35.09, 151.63, 1);
		addSnowpony(37.75, 123.75, 2);

		addSnowPile(entities.snowPileBig(67.06, 78.46));
		addSnowPile(entities.snowPileMedium(65.25, 77.21));
		addSnowPile(entities.snowPileSmall(61.13, 70.08));
		addSnowPile(entities.snowPileSmall(68.44, 71.25));
		addSnowPile(entities.snowPileBig(74.84, 94.58));
		addSnowPile(entities.snowPileSmall(76.56, 95.50));
		addSnowPile(entities.snowPileBig(52.97, 60.04));
		addSnowPile(entities.snowPileBig(80.63, 54.29));
		addSnowPile(entities.snowPileSmall(82.94, 65.04));
		addSnowPile(entities.snowPileBig(117.19, 80.38));
		addSnowPile(entities.snowPileSmall(122.19, 83.38));
		addSnowPile(entities.snowPileSmall(135.81, 66.58));
		addSnowPile(entities.snowPileBig(150.25, 99.42));
		addSnowPile(entities.snowPileMedium(143.50, 106.67));
		addSnowPile(entities.snowPileSmall(148.28, 98.88));
		addSnowPile(entities.snowPileMedium(115.75, 98.04));
		addSnowPile(entities.snowPileMedium(139.81, 85.25));
		addSnowPile(entities.snowPileMedium(137.53, 98.79));
		addSnowPile(entities.snowPileMedium(115.50, 45.79));
		addSnowPile(entities.snowPileBig(151.88, 138.79));
		addSnowPile(entities.snowPileSmall(150.09, 138.00));
		addSnowPile(entities.snowPileSmall(140.28, 144.50));
		addSnowPile(entities.snowPileSmall(102.56, 147.13));
		addSnowPile(entities.snowPileBig(92.75, 139.75));
		addSnowPile(entities.snowPileBig(74.34, 157.38));
		addSnowPile(entities.snowPileSmall(73.19, 155.96));
		addSnowPile(entities.snowPileSmall(87.09, 147.63));
		addSnowPile(entities.snowPileBig(69.59, 134.54));
		addSnowPile(entities.snowPileMedium(84.66, 130.25));
		addSnowPile(entities.snowPileMedium(77.41, 121.38));
		addSnowPile(entities.snowPileSmall(79.13, 120.75));
		addSnowPile(entities.snowPileSmall(77.34, 133.83));
		addSnowPile(entities.snowPileBig(72.84, 106.33));
		addSnowPile(entities.snowPileMedium(63.41, 121.63));
		addSnowPile(entities.snowPileSmall(64.91, 122.29));
		addSnowPile(entities.snowPileTiny(71.06, 70.04));
		addSnowPile(entities.snowPileTiny(64.25, 77.88));
		addSnowPile(entities.snowPileTiny(44.41, 76.17));
		addSnowPile(entities.snowPileTiny(51.28, 69.00));
		addSnowPile(entities.snowPileTiny(74.56, 83.79));
		addSnowPile(entities.snowPileTinier(64.72, 78.29));
		addSnowPile(entities.snowPileTinier(67.31, 71.04));
		addSnowPile(entities.snowPileTinier(60.56, 69.21));
		addSnowPile(entities.snowPileTinier(51.44, 59.58));
		addSnowPile(entities.snowPileTinier(74.19, 84.25));
		addSnowPile(entities.snowPileTiny(49.75, 87.50));
		addSnowPile(entities.snowPileTiny(77.31, 100.83));
		addSnowPile(entities.snowPileTiny(75.81, 118.29));
		addSnowPile(entities.snowPileTiny(74.25, 106.83));
		addSnowPile(entities.snowPileTinier(76.22, 118.58));
		addSnowPile(entities.snowPileTinier(73.75, 107.00));
		addSnowPile(entities.snowPileTinier(75.63, 95.92));
		addSnowPile(entities.snowPileTiny(62.28, 121.96));
		addSnowPile(entities.snowPileTinier(62.91, 122.42));
		addSnowPile(entities.snowPileTinier(86.19, 147.25));
		addSnowPile(entities.snowPileTinier(78.50, 121.54));
		addSnowPile(entities.snowPileTiny(85.69, 130.50));
		addSnowPile(entities.snowPileTiny(72.44, 156.25));
		addSnowPile(entities.snowPileTiny(101.75, 146.29));
		addSnowPile(entities.snowPileTiny(112.34, 152.42));
		addSnowPile(entities.snowPileTiny(93.28, 110.67));
		addSnowPile(entities.snowPileTiny(103.28, 122.71));
		addSnowPile(entities.snowPileTinier(103.75, 122.96));
		addSnowPile(entities.snowPileTinier(93.72, 111.00));
		addSnowPile(entities.snowPileTiny(116.81, 97.13));
		addSnowPile(entities.snowPileTiny(110.28, 91.79));
		addSnowPile(entities.snowPileTiny(115.78, 80.96));
		addSnowPile(entities.snowPileTinier(116.16, 81.33));
		addSnowPile(entities.snowPileTinier(123.00, 83.42));
		addSnowPile(entities.snowPileTinier(116.66, 45.96));
		addSnowPile(entities.snowPileTinier(140.84, 85.33));
		addSnowPile(entities.snowPileTiny(138.75, 98.96));
		addSnowPile(entities.snowPileTinier(139.09, 98.79));
		addSnowPile(entities.snowPileTiny(148.47, 99.33));
		addSnowPile(entities.snowPileTinier(147.34, 98.58));
		addSnowPile(entities.snowPileTinier(144.66, 106.79));
		addSnowPile(entities.snowPileTiny(149.13, 138.50));
		addSnowPile(entities.snowPileTiny(141.09, 144.63));
		addSnowPile(entities.snowPileTinier(149.63, 138.88));
		addSnowPile(entities.snowPileTinier(140.63, 145.00));
		addSnowPile(entities.snowPileTiny(85.88, 147.67));
		addSnowPile(entities.snowPileTiny(94.34, 139.96));
		addSnowPile(entities.snowPileTinier(82.88, 56.88));
		addSnowPile(entities.snowPileTiny(85.84, 56.54));
		addSnowPile(entities.snowPileTinier(85.31, 57.13));
		addSnowPile(entities.snowPileTiny(66.91, 82.79));
		addSnowPile(entities.snowPileTinier(66.47, 83.21));
		addSnowPile(entities.snowPileTinier(65.38, 82.92));
		addSnowPile(entities.snowPileTinier(68.75, 112.17));
		addSnowPile(entities.snowPileTinier(54.13, 133.38));
		addSnowPile(entities.snowPileTinier(84.44, 152.42));
		addSnowPile(entities.snowPileTiny(85.41, 152.96));
		addSnowPile(entities.snowPileTiny(86.56, 152.04));
		addSnowPile(entities.snowPileTinier(86.97, 152.38));
		addSnowPile(entities.snowPileTinier(105.84, 85.96));
		addSnowPile(entities.snowPileTiny(106.53, 86.29));
		addSnowPile(entities.snowPileTinier(107.91, 86.42));
		addSnowPile(entities.snowPileTinier(155.66, 61.17));
		addSnowPile(entities.snowPileTiny(157.47, 60.42));
		addSnowPile(entities.snowPileTinier(157.72, 60.21));
		addSnowPile(entities.snowPileTinier(116.22, 46.42));
		addSnowPile(entities.snowPileBig(94.25, 68.29));
		addSnowPile(entities.snowPileMedium(73.56, 43.42));
		addSnowPile(entities.snowPileMedium(52.75, 38.46));
		addSnowPile(entities.snowPileSmall(52.03, 39.88));
		addSnowPile(entities.snowPileBig(43.72, 30.13));
		addSnowPile(entities.snowPileSmall(54.22, 17.13));
		addSnowPile(entities.snowPileTiny(48.69, 30.38));
		addSnowPile(entities.snowPileTiny(53.22, 39.46));
		addSnowPile(entities.snowPileTiny(60.19, 34.79));
		addSnowPile(entities.snowPileSmall(79.28, 37.21));
		addSnowPile(entities.snowPileSmall(84.19, 22.21));
		addSnowPile(entities.snowPileBig(99.34, 21.25));
		addSnowPile(entities.snowPileTiny(97.88, 22.29));
		addSnowPile(entities.snowPileSmall(106.94, 42.13));
		addSnowPile(entities.snowPileMedium(120.38, 26.79));
		addSnowPile(entities.snowPileSmall(121.00, 28.00));
		addSnowPile(entities.snowPileMedium(145.56, 20.17));
		addSnowPile(entities.snowPileBig(144.41, 21.29));
		addSnowPile(entities.snowPileBig(134.91, 4.46));
		addSnowPile(entities.snowPileSmall(120.56, 7.88));
		addSnowPile(entities.snowPileSmall(155.88, 55.21));
		addSnowPile(entities.snowPileSmall(148.28, 114.38));
		addSnowPile(entities.snowPileSmall(138.84, 154.50));
		addSnowPile(entities.snowPileMedium(139.88, 153.13));
		addSnowPile(entities.snowPileMedium(60.38, 150.25));
		addSnowPile(entities.snowPileBig(36.41, 149.33));
		addSnowPile(entities.snowPileMedium(37.31, 150.63));
		addSnowPile(entities.snowPileMedium(16.25, 138.88));
		addSnowPile(entities.snowPileSmall(15.31, 139.83));
		addSnowPile(entities.snowPileSmall(2.63, 149.38));
		addSnowPile(entities.snowPileMedium(4.19, 113.96));
		addSnowPile(entities.snowPileSmall(4.97, 115.08));
		addSnowPile(entities.snowPileSmall(29.34, 102.83));
		addSnowPile(entities.snowPileMedium(25.66, 89.00));
		addSnowPile(entities.snowPileSmall(26.91, 89.88));

		addSnowPile(entities.snowPileSmall(21.13, 76.46));
		addSnowPile(entities.snowPileMedium(15.81, 53.46));
		addSnowPile(entities.snowPileMedium(25.94, 27.25));
		addSnowPile(entities.snowPileSmall(24.22, 28.50));
		addSnowPile(entities.snowPileBig(13.53, 17.13));
		addSnowPile(entities.snowPileSmall(12.34, 16.38));
		addSnowPile(entities.snowPileSmall(22.59, 5.46));
		addSnowPile(entities.snowPileMedium(52.38, 3.96));
		addSnowPile(entities.snowPileTiny(51.13, 4.71));
		addSnowPile(entities.snowPileTinier(50.94, 13.33));
		addSnowPile(entities.snowPileSmall(89.22, 2.71));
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
/*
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
*/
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

		addEntities(entities.tree4(155.18, 100.04, 1));
		addEntities(entities.tree4(144.97, 96.25, 0));
		addEntities(entities.pine(157.50, 96.79, 0));
		add(entities.treeStump1(158.03, 110.12));
		add(entities.treeStump1(158.75, 112.91));
		add(entities.treeStump2(157.00, 111.50));

		// caveeyes

		const addEyes = (x: number, y: number) => {
			const entity = add(entities.halo_eyes(x, y));
			let delay = 5;
			let hideDelay = 5;
			let hidden = false;

			entity.serverUpdate = delta => {
				delay -= delta;
				hideDelay -= delta;

				if (hideDelay < 0 && delay < 0) {
					if (hidden) {
						hidden = false;
						setEntityAnimation(entity, caveeyesAnimation.Open);
						hideDelay = random(5, 20, true);
						delay = random(2, 4, true);
					} else {
						hidden = true;
						setEntityAnimation(entity, caveeyesAnimation.Jump);
						hideDelay = random(15, 30, true);
					}
				}
			};
		};
		addEyes(77.2, 25);
		addEyes(76.375, 24.6);

		//animatedskeleton
		const addanimatedskeleton = (x: number, y: number) => {
			const entity = add(entities.halo_animatedskeleton(x, y));
			let delay = 5;
			let lieDelay = 300;
			let lying = true;


			entity.serverUpdate = delta => {
				delay -= delta;
				lieDelay -= delta;

				if (lieDelay < 0 && delay < 0.5) {
					if (lying) {
						lying = false;
						setEntityAnimation(entity, animatedskeletonAnimation.Wake);
						lieDelay = random(15, 30, true);
						delay = random(2, 4, true);
					} else {
						lying = true;
						setEntityAnimation(entity, animatedskeletonAnimation.Lie);
						lieDelay = random(300, 480, true);
						delay = random(2, 4, true);
					}
				} else if (!lying && delay < 0.5) {
					const rand = Math.random();

					if (rand < 0.5) {
							setEntityAnimation(entity, animatedskeletonAnimation.Turn);
						delay = random(2, 4, true);
					} else {
						lying = true;
						setEntityAnimation(entity, animatedskeletonAnimation.Lie);
						delay = random(2, 4, true);
					}
				}
			};
		};
		addanimatedskeleton(64.22, 5.63);
		addanimatedskeleton(38.94, 62.25);
		addanimatedskeleton(58.69, 150.83);
		addanimatedskeleton(143.81, 95.75);
		addanimatedskeleton(122.09, 28.42);


/*
		addGhost(149.53, 135.58, 1);
		addGhost(144.38, 100.21, 1);
		addGhost(149.84, 100.58, 1);
		add(entities.tombstone2(144.56, 105.25));
		addGhost(146.34, 105.29, 1);
		add(entities.tombstone1(146.28, 100.50));
		addGhost(148.25, 100.50, 0);
		add(entities.tombstone1(148.34, 105.38));
		add(entities.tombstone1(150.03, 105.21));
		addGhost(102.28, 93.29, 1);
		addGhost(66.59, 57.46, 1);
		addGhost(72.19, 69.21, 1);
*/
		createEyes(155.52, 102.73);
		createEyes(156.81, 104.02);
		createEyes(155.66, 104.71);
		createEyes(158.05, 106.65);
		createEyes(147.25, 111.96);
		createEyes(146.59, 109.33);
		createEyes(148.19, 110.27);
		createEyes(141.31, 111.52);
		createEyes(145.23, 115.35);
		createEyes(144.16, 114.44);
		createEyes(142.39, 107.33);
		createEyes(141.19, 108.63);
		createEyes(142.39, 111.02);
		createEyes(149.59, 113.52);
		createEyes(150.22, 113.06);
		createEyes(140.02, 107.44);
		createEyes(142.83, 115.50);
		createEyes(138.78, 111.50);
		createEyes(137.22, 112.27);

		createEyes(144.59, 93.00);
		createEyes(145.43, 93.95);
		createEyes(147.40, 91.25);
		createEyes(146.90, 93.04);
		createEyes(148.68, 92.37);
		createEyes(153.15, 94.29);
		createEyes(154.46, 94.95);
		createEyes(152.40, 96.08);
		createEyes(154.87, 97.20);
		createEyes(155.53, 97.79);

		if (false) {

			add(entities.jackoOn(132.69, 108.79));
			add(entities.jackoOn(131.31, 134.79));
			add(entities.jackoOn(134.55, 139.38));
			add(entities.jackoOn(122.94, 105.38));
			add(entities.jackoOn(126.63, 107.38));
			add(entities.jackoOn(127.75, 110.88));
			add(entities.jackoOn(126.13, 124.38));
			add(entities.jackoOn(126.44, 133.71));
			add(entities.jackoOn(126.88, 137.71));
			add(entities.jackoOn(132.38, 136.88));

		add(entities.jackoLanternOn(131.97, 149.77));
		add(entities.jackoLanternOn(132.02, 83.46));
		add(entities.jackoLanternOn(131.98, 149.85));
		add(entities.jackoLanternOn(106.45, 150.31));
		add(entities.jackoLanternOn(107.14, 149.79));
		add(entities.jackoLanternOn(80.33, 93.19));
/*
		addGhost(45.34, 152.83, 0);
		addGhost(45.75, 106.08, 0);
		addGhost(59.78, 96.83, 0);
		addGhost(81.00, 93.00, 0);
		addGhost(83.62, 132.875, 0);
		addGhost(115.96, 45.79, 0);
		addGhost(149.75, 81.58, 0);
		addGhost(52.12, 88.29, 1);
		addGhost(49.06, 64.83, 1);
		addGhost(48.43, 50.83, 1);
		addGhost(80.72, 115.83, 1);
		addGhost(86.50, 46.83, 1);
		addGhost(113.812, 107.37, 1);
		addGhost(118.062, 125.12, 1);
		addGhost(106.59, 149.83, 1);
		addGhost(132.43, 83.12, 1);
		addGhost(135.46, 67.66, 1);
		addGhost(131.53, 149.50, 1);
*/

		add(entities.jackoLanternOn(45.84, 153.20));
		add(entities.jackoLanternOn(46.15, 152.75));
		add(entities.jackoLanternOn(48.56, 64.58));
		add(entities.jackoLanternOn(48.93, 51.04));
		add(entities.jackoLanternOn(72.53, 69.58));
		add(entities.jackoLanternOn(80.31, 116.16));
		add(entities.jackoLanternOn(83.06, 133.29));
		add(entities.jackoLanternOn(86.15, 47.12));
		add(entities.jackoLanternOn(115.50, 46.13));
		add(entities.jackoLanternOn(114.25, 107.83));
		add(entities.jackoLanternOn(114.53, 107.41));
		add(entities.jackoLanternOn(132.03, 83.41));
		add(entities.jackoLanternOn(132.93, 83.08));
		add(entities.jackoLanternOn(115.50, 46.12));
		add(entities.jackoLanternOn(149.15, 81.37));
		add(entities.jackoLanternOn(144.15, 105.58));
		add(entities.jackoLanternOn(146.75, 100.83));
		add(entities.jackoLanternOn(150.63, 105.58));

		add(entities.jackoLanternOn(46.28, 106.41));
		add(entities.jackoLanternOn(52.53, 88.62));

		add(entities.jackoLanternOff(106.09, 150.04));

		addJacko(71.90, 70.00);
		addJacko(90.20, 66.40);
		addJacko(80.00, 53.80);
		addJacko(67.30, 88.60);
		addJacko(86.20, 97.30);
		addJacko(99.70, 92.00);
		addJacko(91.00, 86.10);
		addJacko(85.70, 75.10);
		addJacko(84.50, 91.40);
		addJacko(99.00, 87.00);
		addJacko(91.60, 55.90);
		addJacko(95.60, 47.50);
		addJacko(98.40, 44.20);
		addJacko(87.20, 46.50);
		addJacko(69.70, 47.20);
		addJacko(49.10, 89.50);
		addJacko(59.10, 97.60);
		addJacko(46.70, 98.10);
		addJacko(52.20, 77.40);
		addJacko(62.50, 72.20);
		addJacko(66.70, 71.40);

		addJacko(97.50, 100.79);
		addJacko(110.34, 92.79);
		addJacko(117.34, 99.38);
		addJacko(108.94, 101.50);
		addJacko(109.63, 102.21);
		addJacko(108.00, 85.00);
		addJacko(93.50, 106.17);
		addJacko(113.22, 108.17);
		addJacko(117.56, 117.38);
		addJacko(118.81, 125.33);
		addJacko(117.25, 127.71);
		addJacko(118.03, 129.50);
		addJacko(93.22, 135.46);
		addJacko(78.94, 147.54);
		addJacko(82.00, 147.67);
		addJacko(102.06, 146.83);
		addJacko(96.59, 146.58);
		addJacko(108.75, 141.33);
		addJacko(110.03, 146.71);
		addJacko(147.88, 148.04);
		addJacko(145.41, 150.08);
		addJacko(147.28, 153.67);
		addJacko(150.78, 153.00);
		addJacko(150.78, 149.08);
		addJacko(152.88, 131.38);
		addJacko(143.25, 137.17);
		addJacko(141.22, 116.13);
		addJacko(138.16, 132.46);
		addJacko(141.34, 102.04);
		addJacko(141.31, 103.88);
		addJacko(134.56, 86.71);
		addJacko(139.34, 85.29);
		addJacko(148.50, 81.71);
		addJacko(150.09, 82.54);
		addJacko(129.78, 98.67);
		addJacko(136.75, 66.38);
		addJacko(117.63, 70.33);
		addJacko(131.81, 52.63);
		addJacko(116.72, 46.21);
		addJacko(137.22, 55.25);
		addJacko(131.91, 49.21);
		addJacko(124.63, 47.08);
		addJacko(122.69, 51.58);

		addJacko(125.97, 145.21);
		addJacko(115.91, 139.92);
		addJacko(119.59, 145.54);

		addJacko(53.59, 133.58);
		addJacko(48.78, 136.08);
		addJacko(48.22, 142.75);
		addJacko(55.22, 143.50);
		addJacko(58.34, 135.21);
		addJacko(58.94, 140.63);

		addJacko(76.63, 125.00);
		addJacko(76.59, 128.88);
		addJacko(77.06, 120.88);
		addJacko(86.91, 121.08);
		addJacko(86.84, 129.33);
		addJacko(76.91, 134.63);
		addJacko(86.47, 135.50);
		addJacko(137.40, 97.60);

		addJacko(44.53, 152.91);
		addJacko(49.56, 65.16);
		addJacko(81.50, 92.41);
		addJacko(81.18, 116.25);
		addJacko(116.71, 46.20);
		addJacko(118.81, 125.33);
		addJacko(148.50, 81.70);
		addJacko(150.09, 82.54);
		addJacko(151.46, 99.08);

		addJacko(45.09, 105.75);

		add(entities.jackoLanternOff(66.60, 72.10));
		add(entities.jackoLanternOff(67.20, 71.90));
	}

		addJackoLanternSpot(58.00, 32.00);
		addJackoLanternSpot(101.00, 100.00);
		addJackoLanternSpot(147.00, 135.00);
		addJackoLanternSpot(190.00, 176.00);
		addJackoLanternSpot(107.00, 173.00);
		addJackoLanternSpot(165.00, 95.00);

		add(entities.skeleton1Right(87.90625, 104.84));
		add(entities.halloweenTrick(88.8125, 104.875));
		add(entities.halloweenSan(90.59375, 105.5));
		add(entities.bloodfloor2(90.28125, 105.34));
		//		add(entities.lanternOn(xxxxxxxxxxx));
		add(entities.satana1(47.78125, 84));
		add(entities.satana2(51.53125, 83.625));
		add(entities.satana3(50.1875, 87.542));
		add(entities.satana4(52.875, 87.167));
		add(entities.satana5(47.375, 85.542));
		add(entities.satana6(49.6875, 89.167));
		add(entities.satana7(45.9375, 88.292));
		add(entities.cruxi1(50.46875, 87.542));


		add(entities.bloodStatue(96.46875, 119.875));
		add(entities.bloodStatue2(96.46875, 119.875));
		add(entities.bloodStatueDrip(96.46875, 119.875));

		add(entities.cartBody(144.84375, 143.875));
		add(entities.cartBodyBack(144.84375, 143.25));
		add(entities.skeletonCart(144.84375, 143.875));
		add(entities.bloodStatuelunaFountain(96.46875, 118.584));

		add(entities.jackoTrader1(52.4375, 20.375));
		add(entities.jackoTrader1(32.28125, 15));
		add(entities.jackoMain2(124.4375, 93));
		add(entities.jackoStable3(123.0625, 36.625));
		add(entities.jackoStable2(41.25, 24.875));
		add(entities.jackoMain1(146.8125, 15.542));
		add(entities.jackoMain1(135.0625, 65.292));
		add(entities.jackoMain1(82.75, 18.67));
		add(entities.jackoMain1(45.375, 18.542));

		add(entities.jackoOn(15.1875, 83.792));
		add(entities.jackoTrader1(8.59375, 74.792));
		add(entities.jackoMain1(9.75, 68.042));
		add(entities.jackoStable1(54.03125, 134.917));
		add(entities.jackoTrader1(47.375, 140.875));
		add(entities.jackoSaloon1(96.9375, 120.625));
		add(entities.jackoMain2(152, 139));
		add(entities.jackoOn(109.21875, 65.125));
		add(entities.jackoTrader1(74.71875, 28.25));
		add(entities.jackoTrader1(18.25, 124.542));
		add(entities.jackoMain2(88.46875, 64));
		addanimatedskeleton(66, 61);
		addanimatedskeleton(127.97, 4.67);
		addanimatedskeleton(53.31, 99.88);
		addanimatedskeleton(146.72, 153.25);
		addanimatedskeleton(25.1875, 131.25);
		addanimatedskeleton(2.66, 117.96);
		addanimatedskeleton(23.47, 21.96);
		addanimatedskeleton(48.47, 38.00);
		addanimatedskeleton(42, 5.63);
		addanimatedskeleton(159.1, 120.2);
	} else {
		//halloween replacer qqqqq
		add(entities.deadPony(42, 5.63));
		add(entities.deadPony(159.1, 120.2));
		add(entities.deadPony(146.72, 153.25));
		add(entities.deadPony(25.1875, 131.25));
		add(entities.deadPony(2.66, 117.96));
		add(entities.deadPony(23.47, 21.96));
		add(entities.deadPony(48.47, 38.00));
		add(entities.deadPony(53.31, 99.88));
		add(entities.deadPony(127.97, 4.67));
		add(entities.deadPony(66, 61));
		add(entities.lanternOnStatue(96.9375, 119.917));
		add(entities.lanternShopkeeper(52.40625, 20.375));
		add(entities.rock(50.50, 87.50));
		add(entities.statuelunaFountain(96.46875, 118.584));

	}

	if (isChristmas || isNewYears) {
		addEntities(createToyStash(103.87, 86.12));

		const donateX = 58, donateY = 26.5;
		add(createSign(donateX, donateY, 'Donate gifts', donateGift, entities.signDonate));
		//add(entities.boxGifts(donateX + 0.1, donateY + 1.2)).interact = donateGift;

		const xmasTreeY = 49.5, xmasTreeX = 40.25;
		addXmasTree(14.75 + xmasTreeX, -25.5 + xmasTreeY);
		add(entities.giftPilePine(14.75 + xmasTreeX, 25));
		add(entities.giftPile6(12.88 + xmasTreeX, 25));
		add(entities.giftPile1(16.5 + xmasTreeX, 25));
		add(createCookieTable(55, 26.25));

		//add(entities.mistletoe(86.40, 83.00));
		//add(entities.mistletoe(92.00, 93.00));
		add(entities.giftPile4(43.50, 53.50));
		add(entities.giftPileTree(81.10, 92.50));
		add(entities.giftPile6(85.00, 54.50));

		add(entities.giftPileTree(97.28, 64.38));
		add(entities.giftPilePine(63.03, 98.38));
		add(entities.giftPile6(61.03, 99.29));
		add(entities.giftPile4(64.59, 114.71));
		add(entities.giftPile2(57.50, 146.04));
		add(entities.giftPile6(58.25, 147.67));
		add(entities.giftPileTree(132.38, 149.08));
		add(entities.giftPile5(134.03, 149.33));
		add(entities.giftPile2(147.47, 126.58));
		add(entities.giftPileTree(137.84, 115.21));
		add(entities.giftPile4(134.41, 67.58));
		add(entities.giftPilePine(154.81, 55.63));
		add(entities.giftPile1(144.13, 45.54));
		add(entities.giftPile3(132.66, 47.25));

		add(entities.giftPile1(51.31, 31.33));
		add(entities.giftPile1(126.03, 12.08));
		add(entities.giftPileInteractive(148.91, 34.50));
		add(entities.giftPile6(96.97, 11.79));
		add(entities.giftPile6(15.13, 32.08));
		add(entities.giftPileInteractive(14.22, 33.04));
		add(entities.giftPileTree(25.66, 59.29));
		add(entities.giftPile6(16.03, 77.17));
		add(entities.giftPile1(22.09, 105.88));
		add(entities.giftPileInteractive(9.34, 96.17));
		add(entities.giftPile3(24.25, 144.25));
		add(entities.giftPile6(14.88, 155.13));

		add(entities.holly(121.00, 145.17));
		add(entities.holly(122.03, 145.17));
		add(entities.holly(123.00, 145.13));
		add(entities.holly(125.00, 145.13));
		add(entities.holly(118.00, 140.17));
		add(entities.holly(121.03, 140.13));
		add(entities.holly(119.03, 140.21));
		add(entities.holly(135.00, 144.17));
		add(entities.holly(137.03, 144.17));
		add(entities.holly(138.03, 144.17));
		add(entities.holly(137.00, 140.13));
		add(entities.holly(139.00, 140.13));
		add(entities.holly(140.00, 140.04));
		add(entities.holly(142.00, 140.13));
		add(entities.holly(143.00, 144.58));
		add(entities.holly(144.97, 144.63));
		add(entities.holly(121.00, 100.13));
		add(entities.holly(124.00, 100.13));
		add(entities.holly(119.03, 100.13));
		add(entities.holly(117.97, 100.13));
		add(entities.holly(118.03, 105.21));
		add(entities.holly(120.00, 105.17));
		add(entities.holly(79.00, 147.21));
		add(entities.holly(82.03, 147.17));
		add(entities.holly(76.97, 147.21));
		add(entities.holly(84.00, 147.17));
		add(entities.holly(85.03, 147.17));
		add(entities.holly(86.00, 147.08));
		add(entities.holly(77.03, 136.17));
		add(entities.holly(80.03, 136.13));
		add(entities.holly(81.00, 136.17));
		add(entities.holly(83.00, 137.17));
		add(entities.holly(86.00, 137.17));
		add(entities.holly(87.00, 137.08));
		add(entities.holly(88.00, 137.17));
		add(entities.holly(73.03, 100.88));
		add(entities.holly(76.81, 100.88));
		add(entities.holly(81.03, 97.04));
		add(entities.holly(83.63, 100.67));
		add(entities.holly(87.44, 100.71));
		add(entities.holly(92.22, 96.08));
		add(entities.holly(96.72, 100.58));
		add(entities.holly(45.50, 53.13));
		add(entities.holly(49.31, 53.13));

		add(entities.giftPile3(120.69, 145.46));
		add(entities.mistletoe(133.875, 149.46));
		add(entities.mistletoe(132.06, 123.25));
		add(entities.mistletoe(148.16, 114.54));
		add(entities.giftPile2(76.00, 147.75));

		add(createCookieTable(29.43, 70.20));
		add(createCookieTable(104.75, 58.92));
		add(createCookieTable(79.31, 6.70));
		add(createCookieTable(110.06, 93.00));
		add(createCookieTable(146.47, 145.21));

		add(entities.deadPonyXmas(66.00, 61.00));
		add(entities.deadPonyXmas(87.50, 63.50));
		add(entities.deadPonyXmas(56.00, 89.70));
		add(entities.deadPonyXmas(58.03, 112.92));
		add(entities.deadPonyXmas(53.31, 99.88));

		add(entities.deadPonyXmas(103.3, 150));
		add(entities.bloodfloor4(104.5, 149.8));

		add(entities.deadPonyXmas(62.44, 131.25));
		add(entities.deadPonyXmas(86.63, 146.58));
		add(entities.deadPonyXmas(58.69, 150.83));
		add(entities.deadPonyXmas(123.78, 155.08));
		add(entities.deadPonyXmas(146.72, 153.25));
		add(entities.deadPonyXmas(143.81, 95.75));
		add(entities.deadPonyXmas(126.75, 85.92));

		add(entities.deadPonyXmas(8.53, 102.63));
		add(entities.deadPonyXmas(31.50, 126.58));
		add(entities.deadPonyXmas(27.81, 122.46));
		add(entities.deadPonyXmas(9.69, 150.92));
		add(entities.deadPonyXmas(2.66, 117.96));
		add(entities.deadPonyXmas(38.94, 62.25));
		add(entities.deadPonyXmas(26.25, 45.54));
		add(entities.deadPonyXmas(23.47, 21.96));
		add(entities.deadPonyXmas(30.69, 14.63));
		add(entities.deadPonyXmas(100.94, 44.96));
		add(entities.deadPonyXmas(124.34, 43.25));
		add(entities.deadPonyXmas(135.47, 27.33));
		add(entities.deadPonyXmas(127.97, 4.67));
		add(entities.deadPonyXmas(122.09, 28.42));
		add(entities.deadPonyXmas(48.47, 38.00));

		add(entities.cruxi1Xmas(135.75, 66.625));
		add(entities.cruxi1Xmas(113.8, 40.5));
		add(entities.cruxi1Xmas(54.78125, 135.25));
		add(entities.cruxi2(93.625, 95.5));

		// hill above orchard
		add(entities.deadPonyXmas(80.25, 4.75));
		add(entities.deadPonyXmas(77.38, 18));
		add(entities.deadPonyXmas(64.22, 5.63));
	} else {
		add(entities.deadPony(62.44, 131.25));
		add(entities.skeleton2(58.03, 112.92));
		add(entities.bloodfloor4(104.5, 149.8));
		add(entities.skeleton2(59.71875, 159));
		add(entities.skeleton2(150.25, 98.75));
		add(entities.katushka(151.65625, 97.209));
		add(entities.benchtableTaburetB(149.75, 95.25));
		add(entities.benchtableTaburet(152.28125, 93.75));
		add(entities.benchtableTaburetB(153.59375, 96));
		add(entities.bottle2Tall(150.96875, 97.25));
		add(entities.vodkaTall2(151.9375, 97.25));
		add(entities.bottle1Tall(152.15625, 97.209));
		//add(entities.deadPony(126.75, 85.92));
		add(entities.skeleton1(16.875, 88.25));
		//add(entities.deadPony(100.94, 44.96));
		add(entities.skeleton2(135.47, 27.33));
	


		add(entities.cruxi1(113.375, 40));
		add(entities.cruxi1(54.78125, 133.25));
		add(entities.cruxi2(93.625, 95.5));

		add(entities.deadPony(77.38, 18.17));
		add(entities.deadPony(103.3, 150));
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
		//addRadiationParticles(62.15 - 0.5, 78.87 - 0.46);
	}
}

export function updateMainMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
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

export function createMainMap(world: World): ServerMap {
	const mapSize = 20;
	const map = createServerMap('', MapType.None, mapSize, mapSize, TileType.Grass);

	map.flags |= MapFlags.EdibleGrass | MapFlags.EditableEntitiesFire;
	map.tileChangeRange = 20;
	// spawns

	map.spawnArea = rect(51, 21, 6, 3);

	map.spawns.set('harbor', rect(13.25, 80.625, 1.5, 1));
	map.spawns.set('cave', rect(76, 29.5, 2, 1));
	map.spawns.set('house', rect(131, 16, 2, 1));
	map.spawns.set('mischouseinterior2exit', rect(146.5, 140, 2, 1));
	map.spawns.set('mischouseinterior3exit', rect(87, 145, 1, 1));

	map.spawns.set('lake', rect(134, 68, 2, 1));
	map.spawns.set('bridge', rect(107, 37, 2, 2));
	map.spawns.set('forest', rect(105, 91, 3, 3));
	map.spawns.set('graveyard', rect(146, 101, 3, 3));
	map.spawns.set('pumpkins', rect(71, 125, 3, 3));

	map.spawns.set('center', rect(74, 74, 2, 2));
	map.spawns.set('topleft', rect(17, 10, 3, 3));
	map.spawns.set('topright', rect(140, 21, 2, 2));
	map.spawns.set('bottomleft', rect(7, 150, 4, 2));
	map.spawns.set('bottomright', rect(154, 140, 3, 3));

	map.spawns.set('barrels', rect(96, 26, 2, 3));

	map.spawns.set('test', rect(62, 21, 1, 1));
	map.spawns.set('trade', rect(54, 22, 2, 2));
	map.spawns.set('village', rect(140, 21, 2, 2));
	map.spawns.set('raidcamp', rect(60, 135, 3, 3));
	map.spawns.set('park', rect(90, 119, 2, 4));
	map.spawns.set('saloon', rect(37.5, 71, 2.75, 1));
	map.spawns.set('guardpost', rect(94, 5, 1, 1));
	map.spawns.set('tents', rect(119, 95, 2, 1));
	map.spawns.set('river', rect(87, 146, 1, 1));

	map.spawns.set('manhole1', rect(51.25, 30.5, 2, 1.25));
	map.spawns.set('manhole-top', rect(66.5, 11.5, 2, 1.25));
	map.spawns.set('manhole-boat', rect(10, 90, 2, 1.25));
	map.spawns.set('manhole-bottomleft', rect(30, 136.5, 2, 1.25));
	map.spawns.set('manhole-bottomright', rect(119.5, 125.25, 2, 1.25));
	map.spawns.set('manhole-topright', rect(126.875, 45.5, 2, 1.25));

	// tiles

	deserializeMap(map, mainMapData);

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
	const addParkFence = createParkFenceMaker(world, map);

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

	// actual cliffs
	cliffS(0, 49);
	cliffS(1, 49);
	cliffSEnd(2, 49);
	cliffSE(3, 49);
	cliffSSection(4, 48, 2);
	cliffSWSection(6, 49, 2);
	cliffSSection(8, 50, 5);
	cliffSW(13, 51);
	cliffSSection(14, 51, 2);
	cliffSE(16, 51);
	cliffRightWithTrim(16, 51, 6);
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
//	cliffSSection(44, 16, 2);
	cliffSE(46, 16);
	cliffSE(47, 15);
	cliffSSection(48, 14, 8);
	// end corner
	cliffSW(56, 15);
	cliffSSection(57, 15, 2);
	cliffSE(59, 15);
	cliffSSection(60, 14, 4);
	cliffSWSection(64, 15, 3);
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
	cliffS1Entrance(78, 24);

	cliffSW(79, 25);
	cliffSW(80, 26);
	cliffSSection(81, 26, 3);
	cliffSE(84, 26);
	cliffSSection(85, 25, 2);
	cliffSE(87, 25);
	cliffRightWithTrim(87, 25, 5);
	cliffNE(87, 20);

	cliffRightWithTrimNoEdge(86, 19, 6);
	cliffSE(87, 15);
	cliffSSection(88, 14, 3);
	cliffSE(91, 14);
	cliffRightWithTrim(91, 14, 6);
	// river ramp
	cliffLeftWithTrim(97, 14, 6);
	cliffSW(97, 14);
	cliffSSection(98, 14, 2);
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

	const plank = () => sample(entities.planks)!;
	const shortPlank = () => sample(entities.planksShort)!;

	//houses
	add(entities.house_broken(64.6, 54));
	add(entities.house_broken_front(64.59375, 57));
	add(entities.house_broken_front(78.28125, 57.2083));
	add(entities.house_broken(65.15625, 66.0416));
	add(entities.house_broken(55, 80));
	add(entities.house_broken_front(60.59375, 83));
	add(entities.house_broken(60.6, 80));

	add(entities.safeburied1 (91.875, 52.75));
	add(entities.benchtableTableRuined (33, 15));
	add(entities.benchtableBenchRuined2 (33, 15.5));
	add(entities.benchtableBenchRuined (33, 12.75));

	add(entities.hotdogStand1(102.84375, 53));
	add(entities.hotdogStand2(102.84375, 53));


	add(entities.benchtableTableRuined (88, 64));
	add(entities.benchtableBenchRuined (88, 64.5));
	add(entities.benchtableBenchRuined2 (88, 61.75));

	add(entities.benchtableTableRuined (124, 93));
	add(entities.benchtableBenchRuined (124, 93.5));
	add(entities.benchtableBenchRuined2 (124, 90.75));
	add(entities.skull2(125.375, 93.875));
	add(entities.sparkleCola1Tall (123.03125, 93.375)).interact = give(entities.sparklecola1.type);
	add(entities.bowl2Tall (123.21875, 93));

	add(entities.benchtableTableRuined (154, 154));
	add(entities.benchtableBenchRuined2 (154, 154.5));
	add(entities.benchtableBenchRuined (154, 151.75));

	const addRadiationParticle = (x: number, y: number) => {
		const entity = add(entities.particlesRadiation(x, y));

		let delay = 5;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.5) {
					setEntityAnimation(entity, ParticleRadiationAnimation.particlesRadiationFrames2);
					delay = random(1, 3, true);
				} else {
					setEntityAnimation(entity, ParticleRadiationAnimation.particlesRadiationFrames2back);
					delay = random(1, 3, true);
				}
			}
		};
	};

	const addRadiationParticles = (x: number, y: number) => {
		const rand = Math.random() * 0.2;

		addRadiationParticle(x, y + rand * 0.5);
		addRadiationParticle(x + 0.094 + rand, y + 0.625 + rand);
		addRadiationParticle(x + 0.2813 + rand, y + 0.875 + rand);
		addRadiationParticle(x + 0.6563 + rand, y + 0.75 + rand);
		addRadiationParticle(x + 0.813 + rand, y + 0.375 + rand);
		addRadiationParticle(x + 0.938 + rand, y + rand);


	};

//cargo code

	const cargo = (x: number, y: number, red = true, door: number, tall = false, backdoor: number) => {
		if (red === true && tall === false) {
		add(entities.cargotopA(x, y));
		add(entities.cargobottomA(x, y - 3.041));
		}
		if (red === false && tall === false) {
			add(entities.cargotopB(x, y));
			add(entities.cargobottomB(x, y - 3.041));
		}
		if (red === true && tall === true) {
			add(entities.cargotopATall(x, y));
			add(entities.cargobottomATall(x, y));
			}
		if (red === false && tall === true) {
				add(entities.cargotopBTall(x, y));
				add(entities.cargobottomBTall(x, y));
			}
			//door 1 = no door, door 2 = closed doors, door 3 = open doors
		if (door === 1 && red && !tall) {
			add(entities.cargonodoorleftA(x, y));
			add(entities.cargonodoorrightA(x, y));
		}
		if (door === 1 && !red && !tall) {
			add(entities.cargonodoorleftB(x, y));
			add(entities.cargonodoorrightB(x, y));
		}
		if (door === 2 && red && !tall) {
			add(entities.cargodoorleftA(x, y));
			add(entities.cargodoorrightA(x, y));
		}
		if (door === 2 && !red && !tall) {
			add(entities.cargodoorleftB(x, y));
			add(entities.cargodoorrightB(x, y));
		}
		if (door === 3 && red && !tall) {
			add(entities.cargodoor2leftA(x, y));
			add(entities.cargodoor2rightA(x, y));
		}
		if (door === 3 && !red && !tall) {
			add(entities.cargodoor2leftB(x, y));
			add(entities.cargodoor2rightB(x, y));
		}
		if (door === 1 && red && tall) {
			add(entities.cargonodoorleftATall(x, y));
			add(entities.cargonodoorrightATall(x, y));
		}
		if (door === 1 && !red && tall) {
			add(entities.cargonodoorleftBTall(x, y));
			add(entities.cargonodoorrightBTall(x, y));
		}
		if (door === 2 && red && tall) {
			add(entities.cargodoorleftATall(x, y));
			add(entities.cargodoorrightATall(x, y));
		}
		if (door === 2 && !red && tall) {
			add(entities.cargodoorleftBTall(x, y));
			add(entities.cargodoorrightBTall(x, y));
		}
		if (door === 3 && red && tall) {
			add(entities.cargodoor2leftATall(x, y));
			add(entities.cargodoor2rightATall(x, y));
		}
		if (door === 3 && !red  && tall ) {
			add(entities.cargodoor2leftBTall(x, y));
			add(entities.cargodoor2rightBTall(x, y));
		}

		if (red && !tall && backdoor === 2) {
			add(entities.cargodoorleftA(x, y - 3.125));
			add(entities.cargodoorrightA(x, y - 3.125));
		}
		if ( !red && !tall && backdoor === 2) {
			add(entities.cargodoorleftB(x, y - 3.125));
			add(entities.cargodoorrightB(x, y - 3.125));
		}
		if (red && !tall && backdoor === 3) {
			add(entities.cargodoor2leftA(x, y - 3.125));
			add(entities.cargodoor2rightA(x, y - 3.125));
		}
		if (!red && !tall && backdoor === 3) {
			add(entities.cargodoor2leftB(x, y - 3.125));
			add(entities.cargodoor2rightB(x, y - 3.125));
		}
		if (red && tall && backdoor === 1) {
			add(entities.cargonodoorleftA(x, y));
			add(entities.cargonodoorrightA(x, y));
		}
		if (!red && tall && backdoor === 1) {
			add(entities.cargonodoorleftB(x, y));
			add(entities.cargonodoorrightB(x, y));
		}
		if (red && tall && backdoor === 2) {
			add(entities.cargodoorleftATall(x, y - 3.125));
			add(entities.cargodoorrightATall(x, y - 3.125));
		}
		if (!red && tall && backdoor === 2) {
			add(entities.cargodoorleftBTall(x, y - 3.125));
			add(entities.cargodoorrightBTall(x, y - 3.125));
		}
		if (red && tall && backdoor === 3) {
			add(entities.cargodoor2leftATall(x, y - 3.125));
			add(entities.cargodoor2rightATall(x, y - 3.125));
		}
		if (!red && tall && backdoor === 3) {
			add(entities.cargodoor2leftBTall(x, y - 3.125));
			add(entities.cargodoor2rightBTall(x, y - 3.125));
		}
	};

	// barrel storage
	addWoodenFence(100, 24, 6);
	addWoodenFence(100, 24, 2, false, true, false);
	addWoodenFence(100, 29, 3, false, false, true);
	addWoodenFence(106, 24, 8, false, true, true);
	addWoodenFence(100, 32, 6);
	add(entities.barrel1red(104.56, 24.70));
	add(entities.barrel1khaki(105.34, 25.08));
	add(entities.barrel2redleak1(104.90, 25.70));
	addRadiationParticles(104.90 - 0.5, 25.70 - 0.46);
	add(entities.barrelLightLeak1(104.53125, 25.625));
	add(entities.barrel2redleak1(100.72, 31.25));
	addRadiationParticles(100.72 - 0.5, 31.25 - 0.46);
	add(entities.barrelLightLeak1(100.375, 31.17));
	addRadiationParticles(100.375 - 0.5, 31.17 - 0.46);
	add(entities.barrel1khaki(100.84, 24.50));
	add(entities.barrel(101.75, 24.50));
	addRadiationParticles(101.75 - 0.5, 24.50 - 0.46);
	add(entities.barrel(101.44, 31.54));
	addRadiationParticles(101.44 - 0.5, 31.54 - 0.46);
	add(entities.barrel(101.75, 30.75));
	addRadiationParticles(101.75 - 0.5, 30.75 - 0.46);
	add(entities.barrel1blue(105.25, 29.79));
	add(entities.barrel(105.50, 30.71));
	addRadiationParticles(105.50 - 0.5, 30.71 - 0.46);
	add(entities.barrel(105.25, 31.67));
	addRadiationParticles(105.25 - 0.5, 31.67 - 0.46);
	add(entities.barrel1yellow(103.91, 31.04));
	add(entities.barrel1red(106.94, 24.08));
	add(entities.barrel(107.75, 24.88));
	addRadiationParticles(107.75 - 0.5, 24.88 - 0.46);
	add(entities.barrel(105.59, 32.83));
	addRadiationParticles(105.59 - 0.5, 32.83 - 0.46);
	add(entities.barrel1yellow(99.34, 24.13));
	add(entities.barrel(99.41, 25.21));
	addRadiationParticles(99.41 - 0.5, 25.21 - 0.46);
	add(entities.barrel1red(98.31, 24.88));

	//NPCs
	const addNPCTrader = (x: number, y: number) => {
		const entity = add(entities.npcShopkeeper(x, y)) as NPC;
		setEntityName(entity, 'Copper Caps');
		entity.encryptedInfoSafe = encryptInfo('HAd2VAD/AACyfDNCMSW3rGhSOgAE/wT2ASoAQAAZkJuACfgAGAAagAcEAwQCCKAITgBAigJLAAMBhcEIAcA=');
		entity.options = { npc: true, npcInteract: true };

		const entityBlink = add(entities.npcShopkeeperBlink(x, y));

		let delay = 5;
		let blinkDelay = 5;
		entity.interact = tradeInteract;

		let boopDelay = 5;

		entity.boopX = 0.25;
		entity.boopY = -0.25;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, 'Excuse you?', 'Excuse you?', MessageType.Thinking, {}), 500);
				boopDelay = 5;
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;
			blinkDelay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.5) {
					sayToAll(entity, 'Hey you! Come over here!', 'Hey you! Come over here!', MessageType.System, {});
					setEntityAnimation(entityBlink, ShopkeeperAnimation.Stand);
					delay = 12;
				} else {
					sayToAll(entity, 'What ya lookin to buy?', 'What ya lookin to buy?', MessageType.System, {});
					setEntityAnimation(entityBlink, ShopkeeperAnimation.Stand);
					delay = 12;
				}
			}
			if (blinkDelay < 0) {
				setEntityAnimation(entityBlink, ShopkeeperAnimation.Blink);
				blinkDelay = random(4, 6, true);
			}
		};
	};

	addNPCTrader(52.90625, 19.417);
	add(entities.npcShopkeeper2(52.125, 20.375));
	add(entities.tumba3 (52.125, 20.375));
	add(entities.graffitiShop(52.125, 20.375));

	//trader dog
	const addDogDark = (x: number, y: number) => {
		const entity = add(entities.dogDark(x, y));
		setEntityName(entity, 'Barker');
		entity.options = { npc: true };

		let delayBark = 4;
		let headDelay = 4;
		let boopDelay = 4;

		entity.boopY = -0.125;
		entity.boopX = -0.125;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, '😵', '😵', MessageType.Thinking, {}), 0);
				setEntityAnimation(entity, DogDarkAnimation.dog2Pat);
				boopDelay = 9;
				delayBark = 7;
			}
		};

		entity.serverUpdate = delta => {
			delayBark -= delta;
			boopDelay -= delta;
			headDelay -= delta;

			if (delayBark < 0) {
				const rand = Math.random();
				if (rand < 0.5) {
					sayToAll(entity, 'Bark!', 'Bark!', MessageType.Thinking, {});
					setEntityAnimation(entity, DogDarkAnimation.dog2Idle);
					delayBark = random(12, 16, true);
				}
			}

			if (headDelay < 0) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Head);
				headDelay = random(12, 20, true);
			}
		};
	};
	addDogDark(57.84375, 20);

	if (BETA) {
		add(entities.chemlightYellow (59.6875, 19));
		add(entities.chemlightRed (62, 19.75));
		add(entities.chemlightBlue (60.59375, 20.625));
		add(createSign(61, 20, 'Map for testing', (_, client) => goToMap(world, client, 'secondmap'), entities.signDebug));
	}

	//towers
	const tower = (x: number, y: number) => {
		add(entities.tower (x, y));
		add(entities.tower2roof(x - 0.02, y - 3.44));
		add(entities.tower3floor(x - 0.08, y - 6.03));
		add(entities.tower4overlay(x + 0.16, y - 3.45));
		add(entities.collider3x1nofly(x - 1.9375, y - 6.5));
		add(entities.collider1x3nofly(x - 1.9375, y - 6.5));
		add(entities.collider1x3nofly(x + 1.0625, y - 6.5));
		add(entities.collider1x3nofly(x - 1.5625, y - 6.5));
		add(entities.collider1x3nofly(x + 0.6875, y - 6.5));
		add(entities.collider4x4nofly(x - 1.9375, y - 3.75));
	};
	tower(82.5, 22.125);
	add(entities.towerladder(81.6875, 22.25));
	add(entities.towerlamp(83.40625, 18.67));

	add(entities.ammobox1556yellow(83.6875, 22.75));
	add(entities.ammobox1556whiteTall(83.6875, 22.75));
	add(entities.ammobox1brownTall(83.6875, 22.75));
	add(entities.ammobox1green(83.6875, 22.75));


	tower(45, 22);
	add(entities.towerladder(45.15625, 22.125));
	add(entities.metalsheetA(43.375, 22.125));
	add(entities.metalsheet1(43.40625, 22.125));
	add(entities.metalsheet1(43.6875, 22.125));
	add(entities.metalsheet1(43.96875, 22.125));
	add(entities.metalsheet1(44.25, 22.125));
	add(entities.metalsheet1(44.53125, 22.125));
	add(entities.metalsheet1(44.8125, 22.125));
	add(entities.metalsheetB(45.09375, 22.125));
	add(entities.towerbarber(43.625, 20.542));


	tower(135.625, 68.75);
	add(entities.towerladder(134.6875, 68.875));
	add(entities.towerbarber(134.25, 67.5));
	add(entities.metalsheetA(135.625, 68.875));
	add(entities.metalsheet1(135.65625, 68.875));
	add(entities.metalsheet1(135.9375, 68.875));
	add(entities.metalsheet1(136.21875, 68.875));
	add(entities.metalsheet1(136.5, 68.875));
	add(entities.metalsheet1(136.78125, 68.875));
	add(entities.metalsheetB(137.0625, 68.875));


	add(entities.ladderInteractible(45.15625, 21.459)).trigger = (_, client) => teleportTo(client, 45.25, 17.5);
	add(entities.ladderInteractible(45.15625, 18.209)).trigger = (_, client) => teleportTo(client, 45.25, 22.375);

	add(entities.ladderInteractible(81.6875, 21.584)).trigger = (_, client) => teleportTo(client, 82.25, 17.5);
	add(entities.ladderInteractible(81.6875, 18.334)).trigger = (_, client) => teleportTo(client, 82.25, 22.5);

	add(entities.ladderInteractible(134.6875, 68.209)).trigger = (_, client) => teleportTo(client, 135.25, 64.5);
	add(entities.ladderInteractible(134.6875, 64.959)).trigger = (_, client) => teleportTo(client, 135.25, 69);

	// orchard / mine entrance

	// const mineClosed = add(entities.mineClosed(76.5, 23.08));
	// setEntityName(mineClosed, 'Mine Closed');

	if (false) {
		const mineEntrance = add(entities.mineEntrance(76.5, 23.08));
		add(entities.collider1x1(74.50, 25.17));
		add(entities.collider1x1(77.50, 25.21));
		mineEntrance.interact = (_, client) => goToMap(world, client, 'cave');
		add(entities.triggerHouseDoor(76.50, 25.88)).trigger = (_, client) => goToMap(world, client, 'cave');
		add(entities.mineRailsFadeUp(76.5, 25));
		add(entities.mineRailsV(76.5, 26));
		add(entities.mineRailsV(76.5, 27));
		add(entities.mineRailsNW(76.5, 28));
		add(entities.mineRailsH(75.5, 28));
		add(entities.mineRailsH(74.5, 28));
		add(entities.mineRailsH(73.5, 28));
		add(entities.mineRailsEndLeft(72.5, 28.5));
		add(entities.mineCart(74, 28));
	}

	add(entities.rock(79.09, 27.33));
	add(entities.rock2(79.47, 27.71));
	add(entities.rock3(75.125, 26.625	));
	add(entities.rock2(74.75, 27));
	add(entities.lanternOn(74.59, 29.20));
	add(entities.lanternOn(78.88, 27.67));
	add(createBoxOfLanterns(74.78125, 28.25));

	// addEntities(entities.tree5(74.25, 30.00, 0));
	// addEntities(entities.tree5(78.53, 30.04, 0));
	// addEntities(entities.tree5(76.34, 33.00, 1));
	add(entities.tree5Stump(74.59375, 31));
	add(entities.tree5Stump(79.34375, 31.375));

	addEntities(entities.tree5(78.59, 37.45, 2));
	addEntities(entities.tree4(80.97, 33.29, 1));
	addEntities(entities.tree5(83.50, 36.54, 2));
	addEntities(entities.tree7(83.16, 29.63, 0));
	addEntities(entities.tree5(86.00, 33.00, 1));
	addEntities(entities.tree5(87.75, 36.54, 2));
	addEntities(entities.tree5(87.66, 29.54, 0));
	addEntities(entities.tree7(73.91, 36.17, 1));
	addEntities(entities.tree5(72.00, 32.83, 2));
	addEntities(entities.tree5(69.59, 36.04, 0));
	addWoodenFence(62, 38, 9);
	addWoodenFence(71, 38, 1, false, true, true);
	addWoodenFence(71, 39, 3);
	addWoodenFence(78, 39, 3);
	addWoodenFence(81, 39, 1, false, true, true);
	addWoodenFence(81, 40, 9);
	addWoodenFence(69, 43, 8);
	addWoodenFence(90, 28, 12, false, false, true);
	add(entities.lanternOn(77.97, 36.42));
	add(entities.lanternOn(73.81, 39.21));
	add(entities.box(81.91, 39.13));
	add(entities.box(83.03, 39.50));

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

	add(entities.pierMetal(6.0625, 77.209));

	pierBridge(4.375, 75.084, true, false, world, map);
	pierBridge(12.40625, 76.175, false, true, world, map);
	add(entities.triggerBoat(13.9375, 83.67)).trigger = (_, client) => goToMap(world, client, 'island');
	add(createSignWithText(16.3125, 75.5, 'Party Island',
	`Hop on the boat to travel to an island, that is unique to your party`));

	add(entities.crate1A(10.188, 73.292));
	add(entities.crate1B(9.094, 74.125));
	add(entities.crate1BHigh(10.313, 73.875));
	add(entities.crateCover4(10.188, 73.292));
	add(entities.crateCover2Tall(10.313, 73.875));
	add(entities.crateCover3(9.094, 74.125));
	add(entities.crate2A(5.719, 81.125));
	add(entities.crate2B(10.844, 73.875));
	add(entities.crate3A(8.625, 74.792));
	add(entities.crate1B(5.219, 80.500));

	add(entities.barrel1red(4.063, 70.292));
	add(entities.barrelburied1yellow(3.531, 71.833));
	add(entities.barrel1blueTall(4.125, 70.292));
	add(entities.barrel1khaki(2.938, 70.458));
	add(entities.barrel1khaki(13.844, 66.375));
	add(entities.barrel1red(14.531, 65.917));

	// plants
	add(entities.largeLeafedBush1(13.59, 64.79));
	add(entities.largeLeafedBush2(22.09, 68.75));

	add(entities.largeLeafedBush2(30.25, 53.67));
	add(entities.largeLeafedBush1(31.46, 52.66));
	add(entities.largeLeafedBush2(42.50, 47.71));
	add(entities.largeLeafedBush1(43.44, 52.50));
	add(entities.largeLeafedBush2(37.72, 25.54));
	add(entities.largeLeafedBush1(38.53, 25.17));
	add(entities.largeLeafedBush3(50.25, 29.417));
	add(entities.largeLeafedBush1(63.50, 31.46));
	add(entities.largeLeafedBush2(62.19, 32.33));
	add(entities.largeLeafedBush1(68.53, 28.79));
	add(entities.largeLeafedBush2(66.25, 19.125));
	add(entities.largeLeafedBush1(68.97, 36.84));
	add(entities.largeLeafedBush2(70.69, 45.71));
	add(entities.largeLeafedBush1(76.91, 43.58));
	add(entities.largeLeafedBush2(77.75, 44.17));
	add(entities.largeLeafedBush1(63.59, 46.58));
	add(entities.largeLeafedBush2(76.71, 60.76));
	add(entities.largeLeafedBush1(77.59, 60.00));
	add(entities.largeLeafedBush2(80.88, 53.21));
	add(entities.largeLeafedBush1(89.38, 57.71));
	add(entities.largeLeafedBush2(104.41, 45.79));
	add(entities.largeLeafedBush1(104.88, 46.58));
	add(entities.largeLeafedBush2(105.81, 44.88));
	add(entities.largeLeafedBush1(104.47, 32.75));
	add(entities.largeLeafedBush2(103.72, 33.33));
	add(entities.largeLeafedBush1(89.03, 16.58));
	add(entities.largeLeafedBush2(89.84, 17.17));
	add(entities.largeLeafedBush1(89.09, 17.63));
	add(entities.largeLeafedBush2(105.91, 16.46));
	add(entities.largeLeafedBush1(106.65, 9.20));
	add(entities.largeLeafedBush2(103.69, 6.46));
	add(entities.largeLeafedBush1(100.94, 5.38));
	add(entities.largeLeafedBush2(73.22, 6.71));
	add(entities.largeLeafedBush1(57.66, 6.08));
	add(entities.largeLeafedBush2(56.97, 6.67));
	add(entities.largeLeafedBush1(32.53, 24.25));
	add(entities.largeLeafedBush2(33.47, 24.54));
	add(entities.largeLeafedBush1(25.19, 19.13));
	add(entities.largeLeafedBush1(15, 48));
	add(entities.largeLeafedBush2(11.09, 11.71));
	add(entities.largeLeafedBush1(11.81, 12.63));
	add(entities.largeLeafedBush2(23.72, 7.42));
	add(entities.largeLeafedBush1(23.22, 8.25));
	add(entities.largeLeafedBush2(25.84, 38.33));
	add(entities.largeLeafedBush1(6.75, 54.875));
	add(entities.largeLeafedBush2(125.03, 37.50));
	add(entities.largeLeafedBush1(119.56, 47.92));
	add(entities.largeLeafedBush2(124.69, 26.54));
	add(entities.largeLeafedBush1(125.56, 26.00));
	add(entities.largeLeafedBush1(121.69, 7.92));
	add(entities.largeLeafedBush2(157.03, 66.88));
	add(entities.largeLeafedBush1(152.81, 89.54));
	add(entities.largeLeafedBush2(151.81, 81.04));
	add(entities.largeLeafedBush1(152.06, 82.00));
	add(entities.largeLeafedBush2(146.66, 94.96));
	add(entities.largeLeafedBush1(156.56, 106.71));
	add(entities.largeLeafedBush2(156.63, 107.92));


	add(entities.largeLeafedBush2(131.53, 121.92));
	add(entities.largeLeafedBush1(132.44, 133.67));
	add(entities.largeLeafedBush2(132.84, 134.83));
	add(entities.largeLeafedBush1(139.00, 131.58));
	add(entities.largeLeafedBush2(125.00, 137.83));
	add(entities.largeLeafedBush1(123.41, 138.33));
	add(entities.largeLeafedBush2(119.81, 136.96));
	add(entities.largeLeafedBush1(122.38, 120.63));
	add(entities.largeLeafedBush2(111.19, 126.54));
	add(entities.largeLeafedBush1(113.66, 130.13));
	add(entities.largeLeafedBush2(112.50, 118.17));
	add(entities.largeLeafedBush1(107.94, 113.83));
	add(entities.largeLeafedBush2(108.06, 114.79));
	add(entities.largeLeafedBush1(105.28, 105.88));
	add(entities.largeLeafedBush2(121.81, 107.25));
	add(entities.largeLeafedBush1(122.84, 107.63));
	add(entities.largeLeafedBush2(81.00, 112.33));
	add(entities.largeLeafedBush1(81.69, 113.21));

	add(entities.largeLeafedBush2(108.50, 147.17));
	add(entities.largeLeafedBush1(117.75, 153.38));
	add(entities.largeLeafedBush2(118.44, 152.58));
	add(entities.largeLeafedBush1(132.91, 148.54));
	add(entities.largeLeafedBush2(125.53, 144.92));
	add(entities.largeLeafedBush1(124.72, 145.50));
	add(entities.largeLeafedBush2(145.03, 144.92));
	add(entities.largeLeafedBush1(118.06, 124.92));
	add(entities.largeLeafedBush2(116.03, 94.42));
	add(entities.largeLeafedBush2(105.25, 78.75));
	add(entities.largeLeafedBush1(87.47, 89.54));
	add(entities.largeLeafedBush2(87.97, 90.50));
	add(entities.largeLeafedBush1(79.59, 84.50));
	add(entities.largeLeafedBush2(77.88, 85.25));
	add(entities.largeLeafedBush1(80.34, 91.42));
	add(entities.largeLeafedBush2(90.81, 78.63));
	add(entities.largeLeafedBush1(98.00, 63.71));
	add(entities.largeLeafedBush2(42.41, 84.79));
	add(entities.largeLeafedBush1(39.19, 82.92));
	add(entities.largeLeafedBush2(30.78, 77.13));
	add(entities.largeLeafedBush1(31.16, 78.08));

	add(entities.largeLeafedBush1(14.09, 90.08));
	add(entities.largeLeafedBush2(14.97, 89.17));
	add(entities.largeLeafedBush1(32.41, 111.13));
	add(entities.largeLeafedBush2(31.59, 111.58));
	add(entities.largeLeafedBush1(52.81, 110.38));
	add(entities.largeLeafedBush2(53.44, 110.04));
	add(entities.largeLeafedBush1(31.59, 109.83));
	add(entities.largeLeafedBush2(51.13, 95.04));
	add(entities.largeLeafedBush1(50.34, 95.54));
	add(entities.largeLeafedBush2(52.25, 96.21));
	add(entities.largeLeafedBush1(67.65, 81.45));

	add(entities.largeLeafedBush3(63.50, 32.21));
	add(entities.largeLeafedBush4(69.28, 35.67));
	add(entities.largeLeafedBush3(66.56, 20.08));
	add(entities.largeLeafedBush4(64.25, 23.33));
	add(entities.largeLeafedBush3(67.81, 29.42));
	add(entities.largeLeafedBush4(72.44, 27.38));
	add(entities.largeLeafedBush2(49.28125, 29.584));
	add(entities.largeLeafedBush3(38.47, 25.88));
	add(entities.largeLeafedBush4(46.38, 29.21));
	add(entities.largeLeafedBush3(41.69, 47.96));
	add(entities.largeLeafedBush4(44.16, 53.21));
	add(entities.largeLeafedBush3(31.16, 53.67));
	add(entities.largeLeafedBush3(20.72, 69.42));
	add(entities.largeLeafedBush4(12.88, 65.04));
	add(entities.largeLeafedBush3(5.8125, 54.75));
	add(entities.largeLeafedBush3(25.13, 38.79));
	add(entities.largeLeafedBush4(15.38, 34.33));
	add(entities.largeLeafedBush3(33.34, 25.17));
	add(entities.largeLeafedBush4(25.31, 19.92));
	add(entities.largeLeafedBush3(24.06, 8.58));
	add(entities.largeLeafedBush4(10.91, 12.58));
	add(entities.largeLeafedBush3(9.72, 7.38));
	add(entities.largeLeafedBush4(40.19, 16.13));
	add(entities.largeLeafedBush3(57.59, 7.33));
	add(entities.largeLeafedBush4(73.03, 7.54));
	add(entities.largeLeafedBush3(71.41, 22.75));
	add(entities.largeLeafedBush4(88.32, 17.17));
	add(entities.largeLeafedBush3(85.25, 27.29));
	add(entities.largeLeafedBush4(100.81, 6.17));
	add(entities.largeLeafedBush3(106.44, 10.25));
	add(entities.largeLeafedBush4(105.72, 17.71));
	add(entities.largeLeafedBush3(105.28, 7.13));
	add(entities.largeLeafedBush4(104.56, 33.75));
	add(entities.largeLeafedBush3(105.63, 45.58));
	add(entities.largeLeafedBush4(117.41, 49.58));
	add(entities.largeLeafedBush3(73.91, 66.96));
	add(entities.largeLeafedBush4(76.68, 59.87));
	add(entities.largeLeafedBush3(84.06, 64.33));
	add(entities.largeLeafedBush4(81.50, 53.67));
	add(entities.largeLeafedBush3(76.72, 44.54));
	add(entities.largeLeafedBush4(62.81, 46.92));
	add(entities.largeLeafedBush3(70.41, 46.63));
	add(entities.largeLeafedBush3(30.34, 78.54));
	add(entities.largeLeafedBush4(39.84, 83.38));
	add(entities.largeLeafedBush3(42.06, 85.42));
	add(entities.largeLeafedBush4(50.94, 96.17));
	add(entities.largeLeafedBush3(30.97, 110.46));
	add(entities.largeLeafedBush4(13.75, 95.92));
	add(entities.largeLeafedBush3(14.41, 95.67));
	add(entities.largeLeafedBush4(14.88, 90.13));
	add(entities.largeLeafedBush3(28.66, 119.33));
	add(entities.largeLeafedBush4(31.53, 133.17));
	add(entities.largeLeafedBush3(53.47, 110.92));
	add(entities.largeLeafedBush4(95.78, 146.63));
	add(entities.largeLeafedBush3(108.44, 148.00));
	add(entities.largeLeafedBush4(93.25, 131.96));
	add(entities.largeLeafedBush3(125.56, 145.83));
	add(entities.largeLeafedBush4(123.97, 139.04));
	add(entities.largeLeafedBush3(120.59, 137.38));
	add(entities.largeLeafedBush4(118.44, 153.63));
	add(entities.largeLeafedBush3(111.16, 152.63));
	add(entities.largeLeafedBush4(133.06, 149.46));
	add(entities.largeLeafedBush3(144.16, 144.96));
	add(entities.largeLeafedBush3(132.09, 135.33));
	add(entities.largeLeafedBush4(138.16, 131.88));
	add(entities.largeLeafedBush3(152.63, 131.21));
	add(entities.largeLeafedBush3(131.56, 122.79));
	add(entities.largeLeafedBush4(122.16, 121.50));
	add(entities.largeLeafedBush3(122.22, 107.92));
	add(entities.largeLeafedBush4(117.28, 125.38));
	add(entities.largeLeafedBush3(111, 129));
	add(entities.largeLeafedBush4(112.44, 119.13));
	add(entities.largeLeafedBush3(107.25, 115.04));
	add(entities.largeLeafedBush3(105.34, 106.79));

	add(entities.largeLeafedBush3(87.47, 91.08));
	add(entities.largeLeafedBush4(79.84, 85.33));
	add(entities.largeLeafedBush3(104.3125, 78.75));
	add(entities.largeLeafedBush4(98.38, 85.96));
	add(entities.largeLeafedBush3(114.09, 92.21));
	add(entities.largeLeafedBush4(115.81, 95.21));
	add(entities.largeLeafedBush3(117.38, 70.04));
	add(entities.largeLeafedBush4(147.13, 95.75));
	add(entities.largeLeafedBush3(142.53, 98.54));
	add(entities.largeLeafedBush4(157.44, 107.33));
	add(entities.largeLeafedBush3(152.19, 90.08));
	add(entities.largeLeafedBush3(151.38, 82.42));
	add(entities.largeLeafedBush4(157.28, 67.79));
	add(entities.largeLeafedBush3(157.97, 57.04));
	add(entities.largeLeafedBush4(125.06, 27.17));
	add(entities.largeLeafedBush3(125.66, 38.25));
	add(entities.largeLeafedBush4(119.09, 48.54));
	add(entities.largeLeafedBush3(116.81, 35.83));
	add(entities.largeLeafedBush4(152.53, 5.75));
	add(entities.largeLeafedBush3(121.41, 8.63));
	add(entities.largeLeafedBush4(109.75, 26.25));
	add(entities.largeLeafedBush3(109.38, 35.46));

	// north-west hill
	addEntities(entities.pine(37.91, 88.33, 0));
	addEntities(entities.pine(39.91, 91.29, 0));
	addEntities(entities.pine(6.71875, 97, 0));
	addEntities(entities.pine(21.59, 86.71, 0));
	addEntities(entities.pine(27.56, 81.38, 0));
	addEntities(entities.pine(2.88, 36.17, 0));
	addEntities(entities.pine(4.34, 40.79, 0));
	addEntities(entities.pine(2.59, 56.46, 0));
	addEntities(entities.pine3(8.125, 61, 0));
	addEntities(entities.tree5(4.15625, 61.25, 0));
	addEntities(entities.tree(3.0625, 68.125, 0));
	addEntities(entities.pine(8.72, 26.92, 0));
	addEntities(entities.pine(10.19, 29.46, 0));
	addEntities(entities.pine(3.38, 20.33, 0));
	add(entities.lanternOn(7.06, 17.92));
	add(entities.lanternOn(7.78, 22.96));
	add(entities.lanternOn(11.72, 19.04));
	add(entities.boxLanterns(5.66, 21.88)).interact = giveLantern;
	addStoneWall(6, 32, 3);
	addStoneWall(6, 32, 4, false, true, true);
	addStoneWall(12, 32, 1, false, true);
	addStoneWall(12, 38, 1, false, false, true);
	addStoneWall(6, 40, 3);
	add(entities.barrel1yellow(11.34, 33.08));
	add(entities.barrel2redleak1(10.31, 33.46));
	addRadiationParticles(10.31 - 0.5, 33.46 - 0.46);
	add(entities.barrelLightLeak1(9.96875, 33.417));
	addRadiationParticles(9.96875 - 0.5, 33.417 - 0.46);
	add(entities.barrel(11.22, 33.96));
	addRadiationParticles(11.22 - 0.5, 33.96 - 0.46);
	add(entities.barrel1blue(6.63, 39.08));
	add(entities.barrel1khaki(7.75, 39.21));

	// north hill
	addWoodenFence(52, 12.5, 11);
	addWoodenFence(104.25, 9.25, 2, false, false, true);
	addWoodenFence(101.25, 11.25, 3);

	// bridge
	addWoodenFence(104, 36, 5);
	addWoodenFence(105, 41, 3);

	add(entities.plankhole4(110.875, 37.09));
	add(entities.plankhole3(111.34375, 38.084));

	// north-east fields
	addWoodenFence(135, 28.75, 2);
	addWoodenFence(139, 28.75, 3);
	addWoodenFence(135, 28.75, 4, false, true, true);
	addWoodenFence(142, 28.75, 4, false, true, true);
	addWoodenFence(135, 32.75, 7);


	// harbor
	addStoneWall(13.2, 67, 1);
	addStoneWall(15.2, 61, 3, false, false, true);
	addStoneWall(20, 64, 3, false, false, true);
	addStoneWall(20, 70, 4);

	// north hills
	addEntities(entities.tree(15.44, 47.38, 0));
	addEntities(entities.tree(12.25, 44.21, 1 + 8));
	addEntities(entities.tree7(49.21875, 27.959, 0));
	addEntities(entities.tree5(29.50, 41.29, 2));
	addEntities(entities.tree5(24.88, 37.67, 0));
	addEntities(entities.tree5(31.78, 24.71, 0));
	addEntities(entities.tree5(29.53, 22.29, 1));
	addEntities(entities.tree5(26.69, 26.50, 2));
	addEntities(entities.tree5(41.69, 13.25, 0));
	addEntities(entities.tree5(65.13, 23.38, 1));
	addEntities(entities.tree5(69.81, 19.75, 2));
	addEntities(entities.tree5(70.91, 22.00, 0));
	addEntities(entities.tree5(67.63, 28.33, 1));
	addEntities(entities.tree5(62.84, 31.67, 2));
	addEntities(entities.tree5(108.62, 8.71, 0));
	addEntities(entities.tree5(105.09, 16.96, 1));
	addEntities(entities.tree5(103.03, 19.25, 2));
	addEntities(entities.tree5(107.81, 23.50, 0));
	addEntities(entities.tree5(97.81, 38.63, 1));
	addEntities(entities.tree4(108.63, 35.13, 2));
	addEntities(entities.tree4(61.13, 43.67, 0));
	addEntities(entities.tree4(24.44, 7.92, 0));
	addEntities(entities.tree4(23.06, 16.54, 1));
	addEntities(entities.tree7(24.66, 19.46, 2));
	addEntities(entities.tree4(38.97, 6.96, 0));
	addEntities(entities.tree4(41.19, 4.54, 1));
	addEntities(entities.tree4(59, 2.96, 2));
	addEntities(entities.tree4(58.50, 6.38, 0));
	addEntities(entities.tree5(75.19, 5.04, 1));
	addEntities(entities.tree5(89.91, 4.00, 2));
	addEntities(entities.tree5(104.47, 6.58, 0));
	addEntities(entities.tree5(102.53, 3.42, 1));
	addEntities(entities.tree5(21.72, 6.04, 2));
	addEntities(entities.tree5(12.06, 10.75, 0));
	addEntities(entities.tree5(9.66, 6.46, 1));
	addEntities(entities.tree5(13.50, 7.63, 0));
	addEntities(entities.tree5(21.22, 20.17, 1));
	addEntities(entities.tree5(43.88, 6.79, 2));

	addEntities(entities.tree(49.34375, 5.75, 2));
	addEntities(entities.tree5(53.90625, 3.5, 2));
	add(entities.tree2(55.6875, 8.125));
	addEntities(entities.tree5(43.88, 6.79, 2));


	addEntities(entities.tree5(62.53, 5.88, 0));
	addEntities(entities.tree5(72.44, 7.29, 1));
	addEntities(entities.tree5(100.38, 5.63, 2));
	addEntities(entities.pine(1.66, 6.29, 0));
	addEntities(entities.pine(3.91, 9.67, 0));
	addEntities(entities.pine(1.59, 24.67, 0));
	addEntities(entities.pine(26.75, 4.13, 0));


	tent2blue(135.25, 55, world, map);
	add(entities.bedrollopen (134.625, 52.125));
	add(entities.benchtableTaburet  (136.5625, 55.75));
	add(entities.whiskey1 (136.75, 56.84));
	tent2green(131, 92.125, world, map);
	add(entities.bedrollopen (130.34375, 89.5));
	add(entities.bedroll (132.28125, 90.125));
	add(entities.bottle1 (129.65625, 89.5));
	add(entities.bottle2 (130, 89.25));
	add(entities.bottle2 (129.875, 91.25));
	tent2brown(124.1875, 88, world, map);
	add(entities.bedrollopen (123.5625, 84.875));
	add(entities.bedrollopen (123.5625, 86.375));
	add(entities.ammobox2 (125.65625, 85.625));
	add(entities.ammobox3 (125.375, 85.25));
	tent2brown(17.625 + 60.875, 6 + 90.375, world, map);
	add(entities.benchSeat (17.0625 + 60.875, 3.625 + 90.375));
	add(entities.benchSeat (17.0625 + 60.875, 4.375 + 90.375));
	add(entities.ammobox1brown (18.71875 + 60.875, 3.5 + 90.375));
	add(entities.ammobox1556white (18.71875 + 60.875, 3.5 + 90.375));
	add(entities.ammobox2 (17.3125 + 60.875, 3.375 + 90.375));
	add(entities.ammobox2 (19.15625 + 60.875, 3.75 + 90.375));
	add(entities.ammobox3 (17.625 + 60.875, 3.125 + 90.375));
	//aaaaaaaaaaaa add(entities.assaultRifle (18.8125 + 60.875, 3.625 + 90.375));
	//aaaaaaaaaaaa add(entities.sheptat (16.125 + 60.875, 3.25 + 90.375));


	tent1blueshort(41.84375, 25.375, world, map);
	add(entities.crate1B(40.875, 24.125));
	add(entities.crateCover3(40.875, 24.125));
	add(entities.crate1A(42.875, 23.75));
	add(entities.crateCover2(42.875, 23.75));
	add(entities.crate3A(41.6875, 23.375));
	add(entities.crate2BTall(41.8125, 23.375));
	add(entities.crate2A(41.03125, 24.875));
	tent1greenlong(49.5, 19.5, world, map);
	add(entities.ammobox1brown(52.9375, 17.875));
	add(entities.ammobox1green(54.4375, 17.75));
	add(entities.ammobox1greenTall(54.4375, 17.75));
	add(entities.ammobox1greenTall2(54.4375, 17.75));
	add(entities.ammobox1green(54.65625, 18.375));
	add(entities.ammobox1brownTall(54.65625, 18.375));
	add(entities.ammobox1556white(52.9375, 17.875));
	add(entities.ammobox1556yellow(54.65625, 18.375));
	add(entities.ammobox1556yellow(54.4375, 17.75));
	add(entities.ammobox1556yellowTall2(54.4375, 17.75));
	add(entities.ammobox1556whiteTall(54.65625, 18.375));
	tent1brownshort(53.78125, 19.25, world, map);
	add(entities.mrebox(50.4375, 18.792)).interact = give(entities.mre1.type);
	add(entities.mrebox(48.40625, 19)).interact = give(entities.mre1.type);
	add(entities.mrebox(48.65625, 18)).interact = give(entities.mre1.type);
	add(entities.mreboxTall(48.65625, 18)).interact = give(entities.mre1.type);
	add(entities.mrebox(50.28125, 17.959)).interact = give(entities.mre1.type);
	add(entities.mreboxTall(50.28125, 17.959)).interact = give(entities.mre1.type);
	add(entities.mreboxTall2(50.28125, 17.959)).interact = give(entities.mre1.type);
	addWoodenFence(39, 22, 7, false, true, true);
	addWoodenFence(39, 29, 11, true);
	addWoodenFence(50, 26, 4, false, false, true);
	addWoodenFence(50, 26, 3, true);
	addWoodenFence(56, 26, 3, true);
	addWoodenFence(59, 16, 10, false, true, true);
	add(entities.tradePost(53, 26));
	add(entities.tradePostShadow(53.125, 25.75));
	add(entities.dogHouse(56.75, 18.875));
	add(entities.collider1x1(57.5, 19.5));
	add(entities.collider2x1nofly(52.03125, 19.25));

	add(entities.crate1A(58.25, 25.25));
	add(entities.crateCover2(58.25, 25.25));
	add(entities.crate1B(49.3125, 26.875));
	add(entities.crateCover4(49.3125, 26.875));
	add(entities.crate3A(48.1875, 27));

	add(entities.cartBody(48.75, 27.875));
	add(entities.cartBodyBack(48.75, 27.25));


	tent1blueshort(65.5, 6.75, world, map);
	tent1greenlong(70, 5.5, world, map);
	add(entities.metalsheetA(69.5625, 5.75));
	add(entities.metalsheet1(69.59375, 5.75));
	add(entities.metalsheet1(69.875, 5.75));
	add(entities.metalsheet1(70.15625, 5.75));
	add(entities.metalsheet1(70.4375, 5.75));
	add(entities.metalsheet1(70.71875, 5.75));
	add(entities.metalsheet1(71, 5.75));
	add(entities.metalsheet1(71.28125, 5.75));
	add(entities.metalsheet1(71.5625, 5.75));
	add(entities.metalsheetB(71.84375, 5.75));
	add(entities.collider3x1nofly(69.25, 5));

	add(entities.cage1(66.28125, 4.5));
	add(entities.cage1top(66.28125, 5.125));
	add(entities.skull1left(69.125, 3.75));
	add(entities.skeleton1(69.4375, 5));
	add(entities.cage1top(70.90625, 4.5));

	add(entities.cage2new(69.125, 3.125));
	add(entities.cage2newtop(69.125, 4.0417));

	add(entities.cage2new(62.03125, 3.67));
	add(entities.cage2newtop(62.03125, 4.584));

	//enclave camp
	tent3(23.9375, 30.5, world, map);
	add(entities.benchtableTaburetB(28.53125, 34.625));
	add(entities.benchtableTaburetB(29.71875, 34.792));
	add(entities.benchtableTaburetB(26.84375, 35.542));
	add(entities.benchtableTaburetB(31.15625, 35.792));
	add(entities.benchtableTaburetB(28.75, 37.5));
	add(entities.benchtableTaburetB(25.53125, 29.125));
	add(entities.benchtableTableRuinedSmallerB(28.71875, 37.417));
	add(entities.drapis1Tall(28.03125, 37.417));
	add(entities.bottle1Tall3(29.375, 37.459));
	add(entities.mug1Tall1(30.03125, 37.417));
	add(entities.soup1Tall(28.84375, 37.5));
	add(entities.soup1Tall2(29.625, 37.459));
	add(entities.soup1Tall2(28.5, 37.5));
	add(entities.soup1(21.8125, 28.25));
	add(entities.soup1(22.53125, 28.209));
	add(entities.bowlplaced2(23.9375, 28.25));
	add(entities.oven(25.34375, 28.375));
	add(entities.pan2(25.4375, 28.917));
	add(entities.benchtableBenchRuined2B(22.8125, 28.17));
	
	antennae(18.34375, 26.75, true, false, world, map);

	add(entities.bomb1(15.94, 4.83));
	add(entities.crateEnclave(26.13, 31.29));
	add(entities.crateEnclaveTall(26.13, 31.29));
	add(entities.crateEnclave(14.375, 7));
	add(entities.crateEnclave(13.875, 6.375));
	add(entities.blowtorch(16.78, 5.58)).interact = give(entities.blowtorch.type);
	add(entities.crateEnclave(32.22, 34.88));
	add(entities.ammobox3(22.13, 30.92));
	add(entities.ammobox2(21.72, 31.04));


	tent3(108.84375, 67.25, world, map);
	add(entities.bedrollopen(107.21875, 64.625));
	add(entities.bedroll(109.96875, 65.042));
	add(entities.bedroll(110.6875, 65.292));
	add(entities.bowl2(106.5, 66.584));
	add(entities.ammobox2(110.34375, 67.625));
	add(entities.ammobox2(106.8125, 68));
	add(entities.ammobox3(107.03125, 67.75));
	tent3(121.34375, 149.5, world, map);
	add(entities.bed2Right(122.22, 148.17));
	add(entities.table1(119.13, 147.042));
	add(entities.table1(120.00, 147.042));
	add(entities.syringered(120.00, 147.13)).interact = give(entities.syringered.type);
	add(entities.potiongreen(118.97, 147.29)).interact = give(entities.potiongreen.type);
	add(entities.potionmagenta(119.34, 147.084)).interact = give(entities.potionmagenta.type);
	add(entities.ivstand2(122.91, 148.04));


	// north-east fields
	addEntities(entities.tree5(153.28, 5.58, 1));
	addEntities(entities.tree(147.40625, 7.125, 0));
	addEntities(entities.tree5(155.03, 8.08, 2));
	addEntities(entities.tree5(124.56, 11.67, 1));
	addEntities(entities.tree(116.375, 16.5, 1));
	add(entities.tree3(122, 15));
	add(entities.tree2(119.8125, 11.5));
	add(entities.tree3(128.125, 27.125));
	addEntities(entities.tree5(121.00, 7.25, 2));
	addEntities(entities.tree4(114.47, 21.38, 0));
	addEntities(entities.pine5(127.46875, 4.5, 0));
	addEntities(entities.tree4(138.53, 4.04, 2));
	addEntities(entities.tree5(125.72, 36.83, 0));
	addEntities(entities.tree7(116.44, 35.00, 1));
	addEntities(entities.tree5(117.53, 32.25, 2));
	addEntities(entities.pine(141.28, 37.29, 0));
	addEntities(entities.pine(135.19, 34.88, 0));
	addEntities(entities.pine(144, 10, 0));

	addEntities(entities.tree(146.53125, 35.875, 0));
	addEntities(entities.tree5(153.9375, 34, 0));

	// harbor road
	addEntities(entities.tree5(12.91, 64.13, 0));
	addEntities(entities.tree5(30.03, 77.58, 1));
	addEntities(entities.tree7(21.22, 69.17, 2));
	addEntities(entities.tree5(30.69, 53.00, 0));
	addEntities(entities.tree5(30.94, 62, 2));
	addEntities(entities.tree5(39.72, 82.25, 0));
	addEntities(entities.pine(37.78, 58.79, 0));

	// south-west forest
	addEntities(entities.pine(28.22, 132.04, 0));
	addEntities(entities.pine(30.91, 130.67, 0));
	addEntities(entities.pine(32.03, 145.79, 0));
	addEntities(entities.pine(27.75, 152.04, 0));
	addEntities(entities.pine(28.59, 113.42, 0));
	addEntities(entities.pine(40.34, 119.54, 0));
	addEntities(entities.pine(18.75, 114.63, 0));
	addEntities(entities.pine(16.69, 117.79, 0));
	addEntities(entities.pine(20.91, 122.38, 0));
	addEntities(entities.pine(23.31, 121.71, 0));
	addEntities(entities.pine(23.69, 126.58, 0));
	addEntities(entities.pine(6.25, 141.58, 0));
	addEntities(entities.pine(4.66, 146.21, 0));
	addEntities(entities.pine(3.47, 123.46, 0));
	addEntities(entities.pine(35.00, 105.04, 0));
	addEntities(entities.pine(32.00, 101.96, 0));
	addEntities(entities.pine(16.69, 96.46, 0));
	addEntities(entities.pine(17.75, 100.00, 0));
	addEntities(entities.pine(21.03, 95.13, 0));
	addEntities(entities.pine(36.94, 134.46, 0));
	addEntities(entities.pine(37.75, 136.83, 0));
	add(entities.rock(20.84, 98.25));
	add(entities.rock(29.09, 119.00));
	add(entities.rock(36.81, 141.83));
	add(entities.rock(5.53, 121.88));

	add(entities.rock(36.84, 122.42));
	add(entities.lanternOn(33.19, 135.83));
	add(entities.lanternOn(28.16, 135.38));
	add(entities.lanternOn(26.41, 137.92));
	add(entities.lanternOn(26.91, 143.96));
	add(entities.lanternOn(34.25, 140.50));
	add(entities.lanternOn(30.88, 143.71));
	add(entities.lanternOn(29.84, 105.04));
	add(entities.lanternOn(24.34, 108.92));
	add(entities.lanternOn(29.59, 109.92));
	add(entities.boxLanterns(31.72, 134.50)).interact = giveLantern;
	add(entities.treeStump1(23.09, 145.67));
	add(entities.treeStump2(30.78, 132.92));
	add(entities.treeStump1(35.31, 143.04));
	add(entities.treeStump2(18.31, 124.13));
	add(entities.treeStump2(5.22, 128.71));
	add(entities.treeStump1(22.22, 147.25));
	add(entities.treeStump2(24.91, 149.33));
	add(entities.treeStump2(17.09, 125.88));
	addEntities(entities.pine(12.81, 133.33, 0));
	addEntities(entities.pine(9.38, 115.92, 0));
	addEntities(entities.pine(11.63, 112.17, 0));
	addEntities(entities.pine(20.56, 134.58, 0));
	addEntities(entities.pine(21.81, 156.33, 0));
	addEntities(entities.pine5(10.94, 136.04, 0));
	addEntities(entities.pine5(24.44, 158.46, 0));
	addEntities(entities.pine5(22.47, 133.29, 0));
	addEntities(entities.pine5(10.47, 110.38, 0));
	addEntities(entities.pine4(9.72, 133.50, 0));
	addEntities(entities.pine4(23.88, 136.75, 0));
	add(entities.treeStump1(13.66, 104.42));
	add(entities.treeStump1(29.03, 100.88));
	add(entities.treeStump1(3.19, 110.88));
	add(entities.treeStump1(35.84375, 97.125));
	add(entities.treeStump1(13.13, 88.33));
	add(entities.treeStump1(35.6875, 86.292));
	add(entities.treeStump1(38.59, 115.58));
	addWoodenFence(9, 95.5, 5);
	addWoodenFence(13.5, 90, 1, false, false, true);
	addWoodenFence(13.5, 91, 3);
	add(entities.lanternOn(12.69, 90.08));
	add(entities.lanternOn(8.88, 94.42));
	add(entities.lanternOn(8.97, 90.75));
	addEntities(entities.pine(72.63, 153.08, 0));
	addEntities(entities.pine(70.41, 157.92, 0));
	addEntities(entities.pine5(80.75, 158, 0));
	addEntities(entities.pine3(78.5, 153, 0));
	addEntities(entities.pine4(77.0625, 156.5, 0));
	addEntities(entities.tree5(76.75, 149.5, 0));
	addTree(58.34375, 156.5, 8, false, isHalloween);

	addEntities(entities.pine5(4.84, 125.75, 0));
	addEntities(entities.pine5(30.91, 154.46, 0));
	addEntities(entities.pine5(42.56, 155.46, 0));
	addEntities(entities.pine5(31.88, 106.21, 0));
	addEntities(entities.pine5(1.28, 128.04, 0));
	addEntities(entities.pine5(37.41, 94.33, 0));
	addEntities(entities.pine5(29.63, 84.88, 0));
	addEntities(entities.pine5(13.41, 101.63, 0));
	addEntities(entities.pine5(4.25, 108.21, 0));
	addEntities(entities.pine5(27.28, 115.88, 0));
	addEntities(entities.pine5(36.00, 139.08, 0));
	addEntities(entities.pine5(36.41, 61.08, 0));
	addEntities(entities.pine5(26.69, 57.04, 0));
	addEntities(entities.pine5(6.28, 54.46, 0));
	addEntities(entities.pine5(7.22, 43.50, 0));
	addEntities(entities.pine5(6.41, 30.54, 0));
	addEntities(entities.pine5(7.88, 14.13, 0));
	addEntities(entities.pine5(132.75, 38.08, 0));
	addEntities(entities.pine5(157.96875, 20.5, 0));

	addEntities(entities.tree5(41.69, 85.00, 0));
	addEntities(entities.tree5(24.91, 79.29, 1));
	addEntities(entities.tree5(24.06, 68.17, 2));
	addEntities(entities.tree5(10.5625, 59, 0));
	addEntities(entities.tree5(8.94, 47.38, 1));
	addEntities(entities.tree5(33.06, 56.04, 2));
	addEntities(entities.tree5(32.94, 35.21, 0));
	addEntities(entities.tree5(39.88, 15.58, 1));
	addEntities(entities.tree5(42.38, 29.96, 2));
	addEntities(entities.tree5(69.53, 30.46, 0));
	addEntities(entities.tree5(85.94, 21.08, 1));
	addEntities(entities.pine(89.5, 11.375, 0));
	addEntities(entities.pine5(81, 12, 0));
	addEntities(entities.tree4(85, 15, 0));
	addEntities(entities.tree5(103.91, 22.46, 0));
	addEntities(entities.tree5(110.50, 33.71, 1));
	addEntities(entities.tree5(103.63, 46.04, 2));
	addEntities(entities.tree5(62.81, 46.25, 0));

	addEntities(entities.tree7(136.78, 8.79, 0));
	addEntities(entities.tree4(127.63, 38.21, 2));
	addEntities(entities.tree4(117.03, 8.42, 0));
	addEntities(entities.tree4(109.47, 25.83, 1));
	addEntities(entities.tree4(100.47, 20.96, 2));
	addEntities(entities.tree4(108.94, 1.83, 0));
	addEntities(entities.tree4(76.25, 15.42, 1));
	addEntities(entities.tree7(77.81, 5.88, 2));
	addEntities(entities.tree4(42.78, 15.25, 0));
	addEntities(entities.tree4(27.84, 28.21, 1));
	addEntities(entities.tree4(28.25, 43.75, 2));
	addEntities(entities.tree7(1.4375, 46, 0));
	addEntities(entities.tree4(29.34, 66.25, 1));
	addEntities(entities.tree4(25.59, 84.79, 2));
	addEntities(entities.pine4(10.625, 74, 0));
	add(entities.tree2(7.40625, 74.5));
	add(entities.tree3(14.75, 68));
	addEntities(entities.pine4(10.81, 99.63, 0));
	addEntities(entities.pine4(19.47, 127.13, 0));
	addEntities(entities.pine4(3.19, 130.63, 0));
	addEntities(entities.pine4(28.06, 155.58, 0));
	addEntities(entities.pine4(39.81, 147.38, 0));
	addEntities(entities.pine4(40.75, 132.83, 0));
	addEntities(entities.pine4(25.63, 113.83, 0));
	addEntities(entities.pine4(36.47, 102.96, 0));
	addEntities(entities.pine4(5.75, 109.96, 0));
	addEntities(entities.pine(37.38, 158.75, 0));
	addEntities(entities.pine(0.75, 139.38, 0));
	addEntities(entities.pine5(2.00, 137.63, 0));
	addEntities(entities.pine4(35.28, 157.71, 0));
	addEntities(entities.pine5(34.09, 148.13, 0));
	addEntities(entities.pine3(22.28, 143.50, 0));
	addEntities(entities.pine3(2.09, 141.83, 0));
	addEntities(entities.pine3(42.22, 121.67, 0));
	addEntities(entities.pine3(29.94, 121.00, 0));
	addEntities(entities.pine3(16.47, 120.25, 0));
	addEntities(entities.pine3(38.50, 105.08, 0));
	addEntities(entities.pine3(15.38, 103.58, 0));
	addEntities(entities.pine3(41.34, 94.21, 0));
	addEntities(entities.pine3(27.84, 87.21, 0));
	addEntities(entities.pine3(25.63, 58.58, 0));
	addEntities(entities.pine3(6.66, 15.96, 0));
	addEntities(entities.pine3(1.47, 39.46, 0));
	addEntities(entities.pine3(28.63, 6.08, 0));
	add(entities.rock(15.78, 34.00));
	add(entities.rock(32.63, 25.42));
	add(entities.rock(8.91, 7.29));
	add(entities.rock(59, 13.17));
	add(entities.rock(86.15, 22.29));
	add(entities.rock(104.91, 7.92));
	add(entities.rock(108.53, 24.21));
	add(entities.rock(98.63, 38.04));
	add(entities.rock(117.22, 24.63));

	add(createSignWithText(70.5, 70.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

	addEntities(createToyStash(46.65625, 54.75));
	add(entities.lanternOn(47.46875, 55.459));
	add(entities.skeleton1(47, 55));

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


	add(createSign(70, 61.5, 'Letter Sign', give(entities.letter.type, `Here's your letter!`), entities.sign));
	//manholes for sewers
	const tmX = 0.094;
	const tmY = 0.292;

	add(entities.manhole(52.25, 32));
	add(entities.triggerManhole(52.25 + tmX, 32 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance1');

	add(entities.manhole(67.5, 13));
	add(entities.triggerManhole(67.5  + tmX, 13 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-top');

	add(entities.manhole(11, 92));
	add(entities.triggerManhole(11 + tmX, 92 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-left');

	add(entities.manhole(31, 138));
	add(entities.triggerManhole(31 + tmX, 138 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomleft');

	add(entities.manhole(120.5, 127));
	add(entities.triggerManhole(120.5 + tmX, 127 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomright');

	add(entities.manhole(127.8125, 46.75));
	add(entities.triggerManhole(127.8125 + tmX, 46.75 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-topright');


	house3(118.59375, 35.75, 2	, true, true, true, world, map);
	add(entities.boards1B(119.21875, 35.75));
	house4(33.25, 7, world, map);
	add(entities.boards1B(33.75, 7));

	//cages
	add(entities.cage3(91.79, 92.95));

	add(entities.cage3(131.09375, 149.666666666667));

	add(entities.cage1(48.4, 135.9));
	add(entities.cage1top(48.4, 136.5));

	add(entities.cage1(47.4, 136.8));
	add(entities.cage1top(47.4, 137.417));

	add(entities.cage1(56, 135.7));
	add(entities.cage1top(56, 136.292));

	add(entities.cage2new(54, 134));
	add(entities.cage2newtop(54, 134.916666666667));

	add(entities.cage2new(55.5, 142));
	add(entities.cage2newtop(55.5, 142.916666666667));

	add(entities.cage2new(47.8, 142));
	add(entities.cage2newtop(47.8, 142.916666666667));

	//bomb

	//add(entities.bomb1(54.875, 25.125));
	//add(entities.bomb1(93, 135.8));
	add(entities.bomb1(152.75, 38.9));

	add(entities.bomb1(152.75, 38.9));

	//skulls
	add(entities.skullBuried1(64.47, 137.5));
	add(entities.skull6(51.18, 135.5));
	add(entities.skullStick1(54.34, 145));
	add(entities.skull4(43.5, 152.125));

	//graves

	//add(entities.grave(85.5, 34.4));
	//add(entities.grave(1.375, 7));
	add(entities.rose(1.21875, 7.25));
	//add(entities.grave(30, 155));
	//add(entities.grave(31.5, 155));
	//add(entities.grave(33, 155));
	//add(entities.grave(95.6, 82));
	add(entities.deadPony(96.5625, 82.45));
	add(entities.bloodwall3(96.625, 82.375));
	//aaaaaaaaaaaa add(entities.lilMac(96.375, 83));
	add(entities.shells7(96.7, 83));
	//add(entities.grave(156.2, 47));

	add(entities.grave(85.5, 34.4));
	add(entities.grave(1.375, 7));
	add(entities.grave(30, 155));
	add(entities.grave(31.5, 155));
	add(entities.grave(33, 155));
	add(entities.grave(95.6, 82));
	add(entities.grave(156.2, 47));

	//campfires
	const addHam = (x: number, y: number) => {
		const entity = add(entities.campfiresticksham(x + 0.03125, y));
		entity.boopX = -0.25;
		entity.boopY =  0.4;
		entity.boop = (client) => {
			if (client.pony.options!.hold === entities.stick1empty.type) {
				holdItem(client.pony, entities.stick1meat1.type);
			} else if	(client.pony.options!.hold === entities.stick2empty.type) {
				holdItem(client.pony, entities.stick2meat1.type);
			}

			entity.interact = (_, client) => {
				if (client.pony.options!.hold === entities.stick1empty.type) {
					holdItem(client.pony, entities.stick1meat1.type);
				} else if	(client.pony.options!.hold === entities.stick2empty.type) {
					holdItem(client.pony, entities.stick2meat1.type);
				}
	};
};
	};
	const addCampfire = (x: number, y: number) => {
		add(entities.campfire(x - 0.03125, y - 0.75)).interact = (_, client) => {
			if (client.pony.options!.hold === entities.stick1meat1.type) {
				holdItem(client.pony, entities.stick1meat2.type);
			} else if
			(client.pony.options!.hold === entities.stick2meat1.type) {
				holdItem(client.pony, entities.stick2meat2.type);
			}
	};
};

const addCampfireHam = (x: number, y: number) => {
	addCampfire(x, y);
	addHam(x + 0.375, y - 0.375);
		add(entities.campfiresticks(x - 0.125, y - 0.45));
		//add(entities.collider05(x + 0.28125, y - 0.125095));
};


	//addCampfire(17.6875, 8.125);
	addCampfire(79, 17.125);
	addCampfire(119.125, 93);

	addCampfireHam(27.5, 108);

	add(entities.campfire(24.5, 132));

	addCampfireHam(52.5, 139.5);
	add(entities.benchSeat(52.5, 137));
	add(entities.benchSeat(52.5, 140.5));

	addCampfire(67, 105);
	addCampfire(84.5, 85);
	addCampfire(76, 52);
	addCampfire(39.75, 35);

	addCampfireHam(155, 143);
	add(entities.pistol10mm(158.6, 120.5));
	add(entities.shells7(158.25, 120.5));

	//addCampfireHam(143.375, 14.675);

	add(entities.campfireOff(159, 121));


	//utility poles and wires
	const utilityPoleWireDown = (x: number, y: number, addFix = false) => {
		add(entities.utilitywiredown(x, y));
		if (addFix) {
			add(entities.utilitywiredownfix(x, y));
		}
	};

	const utilityPoleWire1 = (x: number, y: number) => {
		const wX = 7.5;
		const wY = 0.25;

		add(entities.utilitywire1(x + wX, y + wY));
		add(entities.utilitywireshadow1(x + wX, y + wY + 0.442));
	};

	const utilityPoleWire2 = (x: number, y: number) => {
		const wX = 7.5;
		const wY = 0.25;

		add(entities.utilitywire2(x + wX, y + wY));
		add(entities.utilitywireshadow2(x + wX, y + wY + 0.342));
	};

	add(entities.polebroken(37, 45));
	add(entities.utilitywire4(50.844, 44.792));
	add(entities.utilitypole(52, 45));
	utilityPoleWire1(52, 45);
	add(entities.powergenerator1(50.71875, 45.17));
	add(entities.utilitypole(67, 45));
	utilityPoleWire1(67, 45);
	add(entities.utilitypole(82, 45));
	utilityPoleWire2(82, 45);
	add(entities.utilitywire3(84.90625, 44.75));
	add(entities.utilitywire4(95.875, 44.792));
	add(entities.utilitypole(97, 45));
	utilityPoleWire1(97, 45);
	add(entities.utilitypole(112, 45));
	utilityPoleWire1(112, 45);
	add(entities.utilitypole(127, 45));
	add(entities.utilitywire3(129.9375, 44.542));
	add(entities.polebroken(142, 45));
	add(entities.utilitywire4(155.875, 44.792));
	add(entities.utilitypole(157, 45));

	add(entities.utilitypole(127, 15));
	add(entities.utilitywire3(129.5, 14.2083333333333));
	add(entities.utilitypole(127, 30));
	utilityPoleWireDown(126.219, 41.375, false);
	add(entities.utilitywireshadow3(126.1875, 44.6666666666667));
	utilityPoleWireDown(126.219, 33.875, false);
	utilityPoleWireDown(126.219, 26.375, true);
	utilityPoleWireDown(126.219, 18.875, true);
	utilityPoleWireDown(127.78125, 41.375, false);
	add(entities.utilitywireshadow3(127.75, 44.6666666666667));
	utilityPoleWireDown(127.78125, 33.875, false);
	utilityPoleWireDown(127.78125, 26.375, true);
	utilityPoleWireDown(127.78125, 18.875, true);


	add(entities.saloonLogoLightRed(33.25, 64.125));
	add(entities.saloonLogoLightRed(37.34375, 63.25));
	add(entities.saloonLogoLightBlue(32.40625, 63.875));
	add(entities.saloonLogoLightBlue(35.8125, 64.125));
	add(entities.saloonLogoLightBlue(36, 65.5));
	add(entities.saloonLogoLightGreen(34.25, 64.292));
	add(entities.saloonLogoLightGreen(31.875, 64.09));
	add(entities.saloonLogoLightGreen(37.21875, 65.667));
	add(entities.saloonLogoLightYellow(35.125, 64.25));
	add(entities.saloonLogoLightYellow(36.8125, 63.959));

	//saloon
	const saloon = (x: number, y: number) => {
		const sPos1 = 69.875;
		add(entities.buildingSaloonShadow(x + 7.03125, sPos1));
		add(entities.saloonLightsDoor(x + 7.625, y - 0.5));
		add(entities.collider3x1nofly(x - 0.5, y - 4.5));
		add(entities.collider3x1nofly(x + 2.5, y - 4.5));
		add(entities.collider3x1nofly(x + 5.5, y - 4.5));
		add(entities.collider3x1nofly(x + 6.5, y - 4.5));
		add(entities.collider3x1nofly(x - 0.5, y - 0.5));
		add(entities.collider3x1nofly(x + 2.5, y - 0.5));
		add(entities.collider3x1nofly(x + 5.5, y - 0.5));
		add(entities.collider3x1nofly(x + 6.5, y - 0.5));
		add(entities.collider1x3nofly(x + 9.4, y - 4.5));
		add(entities.collider1x3nofly(x + 9.4, y - 2.5));
		add(entities.collider1x3nofly(x - 0.5, y - 4.5));
		add(entities.collider1x3nofly(x - 0.5, y - 2.5));
		add(entities.saloonLights(x + 1.905, y - 0.792));
		add(entities.saloonLights(x + 3.407, y - 0.792));
		add(entities.saloonLights(x + 5.185, y - 0.792));

		const sRo1 = 31.71875;
		const sRo2 = 0.50;
		add(entities.buildingSaloonRoof(sRo1, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 2, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 3, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 4, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 5, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 6, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 7, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 8, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 9, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 10, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 11, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 12, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 13, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 14, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 15, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 16, sPos1));
		add(entities.buildingSaloonRoof(sRo1 + sRo2 * 17, sPos1));
		add(entities.buildingSaloonRoof(40.4375, sPos1));

		add(entities.buildingSaloonEntrance(38.28125, sPos1));
		add(entities.buildingSaloonPiece5(39.63, sPos1));
		add(entities.buildingSaloonPiece4(37.13, sPos1));
		add(entities.buildingSaloonPiece3(35.34375, sPos1));
		add(entities.buildingSaloonPiece2(33.84375, sPos1));
		add(entities.buildingSaloonPiece1(31.38, sPos1));
		add(entities.buildingSaloonWindow(32.78125, sPos1));
		add(entities.buildingSaloonWindow(34.28125, sPos1));
		add(entities.buildingSaloonWindow(36.0625, sPos1));
		add(entities.buildingSaloonRoofLeft(31.38, sPos1));
		add(entities.buildingSaloonRoofRight(40.94, sPos1));
		add(entities.buildingSaloonSign(31.72, 70.042));

		lockTile(map, x, y);
		lockTile(map, x + 1, y);
		lockTile(map, x + 2, y);
		lockTile(map, x + 3, y);
		lockTile(map, x + 4, y);
		lockTile(map, x + 5, y);
		lockTile(map, x + 6, y);
		lockTile(map, x + 7, y);
		lockTile(map, x + 8, y);
		lockTile(map, x + 9, y);
		lockTile(map, x + 10, y);
		lockTile(map, x, y + 1);
		lockTile(map, x + 1, y + 1);
		lockTile(map, x + 2, y + 1);
		lockTile(map, x + 3, y + 1);
		lockTile(map, x + 4, y + 1);
		lockTile(map, x + 5, y + 1);
		lockTile(map, x + 6, y + 1);
		lockTile(map, x + 7, y + 1);
		lockTile(map, x + 8, y + 1);
		lockTile(map, x + 9, y + 1);
		lockTile(map, x + 10, y + 1);
	};
	saloon(31.375, 69.5);
	add(entities.triggerHouseDoor(38.9, 69.875)).trigger = (_, client) => goToMap(world, client, 'saloon', 'saloonMain');
	add(entities.collider3x3nofly(31.875, 66));
	add(entities.collider3x3nofly(34.875, 66));
	add(entities.collider3x3nofly(37.875, 66));

	add(entities.powergenerator1(26.8125, 67.625));
	add(entities.utilitypole(28, 68));
	add(entities.utilitywire4(26.84375, 67.0416666666667));
	add(entities.utilitywire3(30.90625, 67.5416666666667));

	add(entities.polebase(42, 71));
	add(entities.polemega(42, 71.5));
	add(entities.polelamp(42, 71.0416666666667));

	//guardpost
	add(entities.guardpost1(98.21875, 4.75));
	add(entities.guardpost2(98.25, 2.125));
	add(entities.guardpost3(98.21875, 4.84));
	add(entities.guardpostBlock(92.75, 	2.375));
	add(entities.skeleton1(98.4375, 3));
	add(entities.fencemetalleft(81.5, 2.25));
	add(entities.fencemetalcenter1(82.3125, 2.25));
	add(entities.fencemetalcenter2(84.8125, 2.25));
	add(entities.fencemetalcenter3(87.3125, 2.25));
	add(entities.fencemetalcenter2(89.8125, 2.25));
	add(entities.fencemetalright(92.25, 2.25));

	add(entities.fencemetalleft(96.6875, 2.25));
	add(entities.fencemetalcenter2(97.5, 2.25));
	add(entities.fencemetalcenter3(100, 2.25));
	add(entities.fencemetalcenter1(102.5, 2.25));
	add(entities.fencemetalcenter2(105, 2.25));
	add(entities.fencemetalright(107.4375, 2.25));

	add(entities.collider3x1nofly(80.875, 1.625));
	add(entities.collider3x1nofly(83.875, 1.625));
	add(entities.collider3x1nofly(86.875, 1.625));
	add(entities.collider3x1nofly(89.875, 1.625));
	add(entities.collider3x1nofly(92.875, 1.625));
	add(entities.collider3x1nofly(95.875, 1.625));
	add(entities.collider3x1nofly(98.875, 1.625));
	add(entities.collider3x1nofly(101.875, 1.625));
	add(entities.collider3x1nofly(104.875, 1.625));
	add(entities.collider3x1nofly(105.25, 1.625));
	add(entities.collider1x2nofly(107.25, 0));
	add(entities.collider1x2nofly(80.875, 0));
	add(entities.pizzalyingspoiled(102.125, 8.292));

	add(entities.collider3x1nofly(92, 0));
	add(entities.collider3x1nofly(92, 1));
	add(entities.collider3x1nofly(95, 0));
	add(entities.collider3x1nofly(95, 1));

	add(entities.roadblock1(91.9375, 5.5));
	add(entities.roadblock1(94.9375, 3.375));
	add(entities.hedgehog(92.75, 17.5));
	add(entities.hedgehog(96.03125, 8.75));
	add(entities.hedgehog(83.25, 6));
	add(entities.hedgehog(96.09375, 0.625));
	add(entities.hedgehog(106, 2.5));

	//rad junkyard
	add(entities.fencemetalleft(11.65625, 148.625));
	add(entities.fencemetalcenter2(12.46875, 148.625));
	add(entities.fencemetalcenterhole(14.96875, 148.625));
	add(entities.fencemetalcenter1(17.46875, 148.625));
	add(entities.fencemetalright(19.90625, 148.625));
	add(entities.guardpostBlock(7.15625, 148.5));

	add(entities.fencemetalcenteroffmap(1.34375, 148.625));
	add(entities.fencemetalcenter3(1.5, 148.625));
	add(entities.fencemetalcenter2(4, 148.625));
	add(entities.fencemetalright(6.4375, 148.625));

	add(entities.fencemetalwire(19.75, 148.75));
	add(entities.fencemetalstick(19.75, 153));
	add(entities.fencemetalwire(19.75, 153.125));
	add(entities.fencemetalstick(19.75, 157.25));
	add(entities.fencemetalwire(19.75, 157.375));
	add(entities.fencemetalstickoffmap (19.75, 160));
	add(entities.fencemetalwireoffmap (19.75, 160));

	add(entities.collider4x1nofly (0, 148));
	add(entities.collider3x1nofly (3.5, 148));
	add(entities.collider3x1nofly (6, 148));
	add(entities.collider3x1nofly (9, 148));
	add(entities.collider3x1nofly (11, 148));
	add(entities.collider2x1nofly (13.75, 148));
	add(entities.collider3x1nofly (16.75, 148));

	add(entities.collider2x4nofly (19, 148));
	add(entities.collider2x4nofly (19, 152));
	add(entities.collider2x4nofly (19, 156));

	add(entities.katushka(3.5, 151.25));

	add(entities.barrel (2.125, 156.5));
	addRadiationParticles(2.125 - 0.5, 156.5 - 0.46);
	add(entities.barrel (2.9375, 156.625));
	addRadiationParticles(2.9375 - 0.5, 156.625 - 0.46);
	add(entities.barrel2redleak1 (2.375, 157.25));
	addRadiationParticles(2.375 - 0.5, 157.25 - 0.46);
	add(entities.barrel (6.40625, 153.15));
	addRadiationParticles(6.40625 - 0.5, 153.15 - 0.46);
	add(entities.barrel (11.9375, 155.75));
	addRadiationParticles(11.9375 - 0.5, 155.75 - 0.46);
	add(entities.barrel1red (12.84375, 154.875));
	add(entities.barrel2redleak1 (16.25, 156.5));
	addRadiationParticles(16.25 - 0.5, 156.5 - 0.46);
	add(entities.barrel (18.3125, 155));
	addRadiationParticles(18.3125 - 0.5, 155 - 0.46);
	add(entities.barrel (18.6875, 159));
	addRadiationParticles(18.6875 - 0.5, 159 - 0.46);
	add(entities.barrel1yellow (19.1875, 150));
	add(entities.barrelburied1 (4.75, 155.5));
	addRadiationParticles(4.75 - 0.5, 155.5 - 0.46);
	add(entities.barrelburied1 (7.46875, 157.5));
	addRadiationParticles(7.46875 - 0.5, 157.5 - 0.46);
	add(entities.barrelburied1 (12.15625, 153.625));
	addRadiationParticles(12.15625 - 0.5, 153.625 - 0.46);
	add(entities.barrelburied1 (0.53125, 153.792));
	addRadiationParticles(0.53125 - 0.5, 153.792 - 0.46);
	add(entities.barrel1red (5.75, 158.75));
	add(entities.barrel1blue (5.125, 149.25));
	add(entities.barrel1khaki (1, 150.25));
	add(entities.barrel1yellow (0.6875, 158.25));

	add(entities.barrelTall (2.40625, 156.625));
	addRadiationParticles(2.40625 - 0.5, 156.625 - 0.46);
	add(entities.barrel (9.5, 159.25));
	addRadiationParticles(9.5 - 0.5, 159.25 - 0.46);
	add(entities.barrel1redTall (9.71875, 159.25));
	add(entities.barrel1khaki (10.3125, 159));
	add(entities.barrelTall (16.4375, 156.541666666667));
	addRadiationParticles(16.4375 - 0.5, 156.541666666667 - 0.46);
	add(entities.barrelburied2 (15.84375, 152.25));
	addRadiationParticles(15.84375 - 0.5, 152.25 - 0.46);
	add(entities.barrelburied2red (18, 157.375));
	add(entities.barrelburied2red (6.65625, 156.041666666667));
	add(entities.barrelburied2blue (13.75, 156));

	add(entities.barrel1yellow (12.875, 149.5));
	add(entities.barrel (13.625, 149.875));
	//addRadiationParticles(13.625 - 0.5, 49.875 - 0.46);
	add(entities.barrel (13.8125, 149));
	addRadiationParticles(13.8125 - 0.5, 149 - 0.46);
	add(entities.barrel (14.65625, 149.25));
	addRadiationParticles(14.65625 - 0.5, 149.25 - 0.46);
	add(entities.barrelTall (13.25, 149.875));
	add(entities.barrel1redTall (14.03125, 149.25));

	add(entities.barrelburied2 (18.5625, 150));
	addRadiationParticles(18.5625 - 0.5, 150 - 0.46);

	add(entities.barrelLightLeak1 (15.9375, 156.417));
	addRadiationParticles(15.9375 - 0.5, 156.417 - 0.46);
	add(entities.barrelLightLeak1 (2.15625, 157.17));
	addRadiationParticles(2.15625 - 0.5, 157.17 - 0.46);

	add(entities.skull4 (15.8125, 152.791666666667));
	add(entities.deadPony2 (11.375, 155.125));

	//cruxi
	//add(entities.cruxi2(93.625, 95.5));
	//add(entities.deadPony2(57, 26));
	add(entities.deadPony2(123.09375, 128.375));
	add(entities.deadPony2(159.03125, 141.75));
	add(entities.deadPony2(159.4375, 142.041666666667));
	add(entities.deadPony2(158.53125, 143.041666666667));
	add(entities.deadPony2(26.65625, 141.45));
	add(entities.deadPony2(52.9375, 8));
	add(entities.deadPony2(112, 13.8));


	//add(entities.mistletoe(43.00, 48.00));
	//add(entities.mistletoe(78.00, 85.70));
	add(entities.fence3(46.50, 53.00));
	add(entities.fence3(65.00, 71.00));
	add(entities.fence3(64.00, 76.00));
	add(entities.fence3(55.00, 76.50));
	add(entities.fence2(92.00, 96.00));
	add(entities.fence2(85.00, 97.00));
	add(entities.fence1(48.00, 75.00));

	// pine trees
	//add(entities.pine1(48.50, 65.50));
	//add(entities.pine2(51.00, 65.00));

	addEntities(entities.pine3(52.00, 63.00, 0));
	addEntities(entities.pine4(53.00, 67.00, 0));
	addEntities(entities.pine5(43.00, 62.00, 0));
	addEntities(entities.pine(48.50, 63.00, 0));
	addTree(42.00, 47.00, 2 + 4, false, isHalloween);

	addEntities(entities.pine3(113.00, 104.00, 0));
	add(createCookieTable2(74.00, 66.00));

	addEntities(entities.pine(93.00, 53.00, 0));
	addEntities(entities.pine(97.00, 57.00, 0));
	addEntities(entities.pine(94.00, 62.00, 0));
	addEntities(entities.pine(64.00, 91.00, 0));
	addEntities(entities.pine(59.00, 95.00, 0));
	addEntities(entities.pine(63.00, 98.00, 0));

	// small trees
	add(entities.trees1[0](51.50, 69.00));
	add(entities.trees1[1](77, 72));
	add(entities.trees1[2](93.00, 67.00));
	add(entities.trees1[0](87.60, 47.00));
	add(entities.trees2[0](71.78125, 76));
	add(entities.trees2[1](94.80, 94.60));
	add(entities.trees2[2](87.00, 52.70));
	add(entities.trees3[2](87.50, 45.50));
	add(entities.trees3[0](88.30, 82.50));
	add(entities.trees3[2](95.50, 94.00));
	add(entities.trees3[0](84.50, 97.50));
	add(entities.trees3[1](74.00, 83.80));
	add(entities.trees3[2](46.00, 77.50));

	addEntities(entities.tree7(61.70, 70.50, 0));
	addEntities(entities.tree4(47.50, 74.50, 1));
	addEntities(entities.tree4(69.00, 53.50, 2));
	addEntities(entities.tree4(88.50, 57.70, 0));
	addEntities(entities.tree4(83.50, 64.50, 1));
	addEntities(entities.tree4(76.00, 82.00, 2));
	addEntities(entities.tree7(90.00, 82.70, 1));
	addEntities(entities.tree4(95.00, 80.00, 2));
	addEntities(entities.tree4(97.00, 88.00, 0));
	addEntities(entities.tree4(83.50, 96.50, 0));
	addEntities(entities.tree4(84.00, 91.00, 1));
	addEntities(entities.tree5(86.00, 46.50, 0));
	addEntities(entities.tree5(84.00, 55.00, 1));
	addEntities(entities.tree5(63.00, 71.60, 1));
	addEntities(entities.tree5(45.00, 76.00, 0));
	addEntities(entities.tree4(35.96875, 30.5, 0));
	addEntities(entities.tree5(82.00, 80.50, 0));
	addEntities(entities.tree5(89.00, 81.50, 2));
	addEntities(entities.tree5(98.00, 85.50, 2));
	addEntities(entities.tree5(90.00, 95.00, 0));
	addEntities(entities.tree5(78.00, 90.50, 0));

	addEntities(entities.tree4(71.50, 47.00, 0));
	addEntities(entities.tree5(70.00, 46.00, 1));
	add(entities.trees2[2](68.50, 48.00));

	// trees - bottom right
	addTree(85.00, 82.00, 0 + 8, isHalloween);
	addTree(81.00, 92.00, 3, isHalloween, isHalloween);
	addTree(93.00, 92.00, 0 + 8, isHalloween);
	addTree(97.00, 82.00, 1 + 4, false, isHalloween);

	// tree stumps - right
	add(entities.treeStump2(91.5, 68.5));


	// trees - 80x80
	addTree(107.28, 114.20, 2, isHalloween);
	addTree(81.81, 112.12, 0 + 8, isHalloween);
	// top right
	addTree(149.38, 78.33, 1 + 4, isHalloween);

	addEntities(entities.pine4(141.25, 48.25, 0));
	addEntities(entities.pine(138.31, 52.33, 0));
	addEntities(entities.pine(148.25, 49.00, 0));
	addEntities(entities.pine(155.06, 46.17, 0));
	addEntities(entities.pine(157.38, 49.17, 0));
	addEntities(entities.pine(150.56, 60.42, 0));
	addEntities(entities.tree5(147.88, 80.42, 2));
	addEntities(entities.tree5(154.31, 93.33, 0));
	addEntities(entities.pine5(155.72, 52.13, 0));
	addEntities(entities.pine5(139.66, 54.50, 0));
	addEntities(entities.pine4(149.72, 51.04, 0));
	addEntities(entities.pine4(142.09, 57.75, 0));
	addEntities(entities.pine4(153.34, 48.21, 0));
	addEntities(entities.pine3(147.63, 53.96, 0));
	addEntities(entities.pine3(143.47, 44.25, 0));
	addEntities(entities.pine3(139, 57, 0));
	add(entities.treeStump1(125.5, 48.25));
	add(entities.treeStump2(132, 52));
	add(entities.treeStump1(133.5, 46));
	//add(entities.lanternOn(136.09, 67.29));
	add(entities.rock(151.16, 63.21));
	add(entities.rock(148.66, 79.38));
	add(entities.treeStump1(154.72, 54.83));
	add(entities.treeStump2(152.22, 63.29));
	add(entities.treeStump1(149.84, 67.58));
	add(entities.treeStump2(152.81, 70.54));
	add(entities.treeStump1(154.06, 64.63));
	add(entities.treeStump2(156.50, 67.38));
	add(entities.treeStump1(156.56, 61.29));
	add(entities.treeStump2(155.44, 60.38));
	add(entities.treeStump1(157.41, 56.67));

	// forest
	addTree(130.94, 122.33, 2 + 4, isHalloween);
	addTree(134.94, 137.42, 2, isHalloween, isHalloween);
	addTree(111.46875, 128.292, 0 + 4, isHalloween);
	addTree(147.19, 113.58, 2, isHalloween);
	addTree(132.31, 148.75, 0, isHalloween);
	addEntities(entities.tree5(125.81, 109.00, 0));
	addEntities(entities.tree5(119.31, 122.75, 1));
	addEntities(entities.tree5(141.88, 114.58, 2));
	addEntities(entities.tree5(118.69, 138.50, 2));
	addEntities(entities.tree5(133.56, 121.67, 0));
	addEntities(entities.tree7(130.50, 97.17, 0));
	addEntities(entities.tree4(116.00, 116.08, 1));
	addEntities(entities.tree4(133.44, 108.00, 2));
	addEntities(entities.tree4(107.78125, 130.5, 0));
	addEntities(entities.tree7(149.40, 129.33, 2));
	addEntities(entities.tree4(141.81, 85.67, 0));
	addEntities(entities.tree4(158.19, 108.67, 1));
	add(entities.tree3(123.50, 122.50));
	add(entities.tree3(139.63, 116.25));
	add(entities.tree3(112.75, 130.83));
	add(entities.tree3(156.63, 92.42));
	add(entities.rock(133.81, 137.54));
	add(entities.rock(122.97, 139.54));
	add(entities.rock(130.22, 121.79));
	add(entities.rock(126.25, 109.54));
	add(entities.rock(151.00, 129.83));
	add(entities.treeStump2(139.31, 132.38));
	add(entities.treeStump1(117.78, 125.63));
	add(entities.treeStump2(125.66, 111.50));
	add(entities.treeStump1(123.06, 113.79));
	add(entities.treeStump2(124.13, 117.71));
	add(entities.treeStump1(129.25, 99.88));
	add(entities.lanternOn(52.97, 134.75));
	add(entities.lanternOn(49.19, 138.25));
	add(entities.lanternOn(49.25, 142.08));
	add(entities.lanternOn(54.97, 142.96));
	add(entities.lanternOn(45.53, 146.04));
	//add(entities.flare1(128.8125, 140.84));

	// graveyard
	addStoneWall(142, 98, 2, false, true); // left (1)
	addStoneWall(142, 104, 2, false, false, true); // left (2)
	addStoneWall(142, 98, 5); // top
	addStoneWall(152, 98, 5, false, true, true); // right
	addStoneWall(142, 108, 5); // bottom

	//add(entities.lanternOnWall(148.00, 98.20));
	//add(entities.lanternOnWall(144.00, 108.20));
	//add(entities.lanternOnWall(152.00, 108.20));
	addCat(149, 108.19);

	// forest path
	//add(entities.boxLanterns(52.50, 133.96)).interact = giveLantern;
	add(entities.boxLanterns(124.53, 112.67)).interact = giveLantern;


	addWoodenFence(132, 108, 6, false);
	addWoodenFence(125, 121, 3, false);

	addWoodenFence(118, 100, 6);
	addWoodenFence(117, 105, 3);

	add(entities.lanternOn(123.59, 112.67));
	add(entities.lanternOn(124.03, 116.42));
	//add(entities.lanternOn(94.41, 132.92));
	//add(entities.lanternOn(95.53, 136.17));
	//add(entities.lanternOn(91.31, 133.71));
	//add(entities.lanternOn(90.56, 136.58));
	//add(entities.lanternOn(93.34, 138.17));

	// bottom left
	addEntities(entities.pine(45.00, 126.33, 0));
	addEntities(entities.pine(52.69, 130.42, 0));
	addEntities(entities.pine(49.81, 133.58, 0));
	addEntities(entities.pine(46.75, 140.92, 0));
	addEntities(entities.pine(57.56, 143.92, 0));
	addEntities(entities.pine(52.38, 150.42, 0));
	addEntities(entities.pine(41.50, 144.83, 0));
	addEntities(entities.pine(44.06, 151.17, 0));
	addEntities(entities.pine(103.19, 131.00, 0));
	addEntities(entities.pine(97.88, 133.33, 0));
	addEntities(entities.pine5(45.31, 143.75, 0));
	addEntities(entities.pine5(53.94, 153.50, 0));
	addEntities(entities.pine5(41.56, 130.83, 0));
	addTree(58.63, 132.58, 1);
	addEntities(entities.pine5(60.06, 147.17, 0));
	addEntities(entities.pine5(43.69, 133.25, 0));
	addEntities(entities.pine4(55.63, 133.92, 0));
	addEntities(entities.pine4(50.31, 152.83, 0));
	addEntities(entities.pine4(62.31, 143.92, 0));
	addEntities(entities.pine4(98.03125, 138, 0));
	addEntities(entities.pine4(64.19, 149.00, 0));
	addEntities(entities.pine3(57.00, 127.75, 0));
	addEntities(entities.pine3(62.31, 151.17, 0));
	addEntities(entities.pine3(51.00, 155.58, 0));
	addEntities(entities.pine3(90.06, 130.33, 0));

	addEntities(entities.tree7(67.25, 148, 0));
	addEntities(entities.tree5(66.1875, 155.5, 0));


	// bottom right
	addWoodenFence(118, 140, 4);
	addWoodenFence(121, 145, 4);
	addWoodenFence(134, 144, 6);
	addWoodenFence(143, 144.5, 2);

	// pumpkin field
	addEntities(entities.pine5(93.31, 128.58, 0));
	addEntities(entities.pine5(100.90625, 135.292, 0));

	//addWoodenFence(76, 125, 13); // top
	//addWoodenFence(76, 125, 2, false, true); // left 1
	//addWoodenFence(76, 129, 7, false, false); // left 2
	//addWoodenFence(88, 120, 10, false, true); // right 1
	//addWoodenFence(88, 130, 1, true, true, true); // right 2
	//addWoodenFence(89, 130, 7, false, false, true); // right 3
	//addWoodenFence(76, 136, 6); // bottom 1
	//addWoodenFence(82, 136, 1, false, true, true); // bottom 2
	//addWoodenFence(82, 137, 7); // bottom 3

	//addWoodenFence(82, 147, 6); // top
	//addWoodenFence(75, 147, 4); // top
	//addWoodenFence(88, 147, 10, false, true); // right
	//addWoodenFence(75, 157, 13, true, false, true); // bottom
	//addWoodenFence(75, 147, 10, false, true, true); // left

	//if (true) {
	//	add(entities.pumpkin(80.56, 134.00));
	//	add(entities.pumpkin(84.56, 132.50));
	//	add(entities.pumpkin(84.19, 133.83));
//		add(entities.pumpkin(84.75, 135.83));
//		add(entities.pumpkin(87.13, 132.50));
//		add(entities.pumpkin(86.56, 134.00));
//		add(entities.pumpkin(87.70, 134.50));
//		add(entities.pumpkin(88.31, 135.67));
//
//	}

	add(entities.treeStump1(92.56, 131.42));

	// rock circle 2
	add(entities.rock(111.63, 152.33));
	add(entities.rock(107.63, 147.92));
	add(entities.rock(105.31, 152.33));
	add(entities.rock(108.50, 156.33));
	add(entities.rock(115.44, 155.67));
	add(entities.rock(115.38, 149.67));
	add(entities.rock(113.69, 147.33));
	//add(entities.rock(105.63, 150.50));
	add(entities.rock(112.88, 157.25));
	add(entities.rock(117.38, 152.83));
	addEntities(entities.pine3(106.38, 148.58, 0));
	addEntities(entities.pine4(115.94, 148.25, 0));
	addEntities(entities.pine4(114.13, 157.92, 0));
	addEntities(entities.pine5(104.25, 150.50, 0));


	addEntities(entities.tree5(112.96, 107.33, 1));
	addEntities(entities.tree5(100.84, 92.20, 2));
	addEntities(entities.tree5(105.0625, 78, 0));
	addEntities(entities.tree5(97.43, 64.04, 1));
	addEntities(entities.tree5(116.28, 44.75, 2));
	addEntities(entities.tree5(118.68, 70.62, 0));
	addEntities(entities.tree4(89.81, 103.54, 0));
	addEntities(entities.tree4(110.78, 92.29, 1));
	addEntities(entities.tree4(117.09, 69.66, 2));


	addEntities(entities.pine(92.28, 104.58, 0));
	addEntities(entities.pine(116.15, 105.75, 0));
	addEntities(entities.pine(112.12, 103.45, 0));
	addEntities(entities.pine(118.93, 88.95, 0));
	addEntities(entities.pine(111.34, 77.33, 0));
	addEntities(entities.pine(114.62, 75.66, 0));
	addEntities(entities.pine(42.59, 115.91, 0));
	addEntities(entities.pine(47.09, 117.70, 0));
	addEntities(entities.pine5(44.59, 104.50, 0));
	addEntities(entities.pine4(100.46875, 105.25, 0));
	addEntities(entities.pine3(47.78, 104.75, 0));
	addEntities(entities.pine3(58.78, 110.04, 0));

	//add(entities.pine2(57.50, 109.00));
	add(entities.fence3(86.43, 100.58));
	//add(entities.fence3(93.96, 100.50));

	add(entities.treeStump1(105.31, 89.12));
	add(entities.treeStump2(108.25, 88.16));
	add(entities.treeStump1(113.37, 91.54));
	add(entities.treeStump2(114.12, 95.45));
	add(entities.treeStump1(108.84375, 105.292));
	add(entities.treeStump2(107.46, 100.62));
	add(entities.treeStump1(99.34, 101.04));
	add(entities.treeStump2(101.12, 95.12));
	add(entities.treeStump1(102.43, 91.79));
	add(entities.treeStump1(46.93, 106.70));
	add(entities.treeStump2(51.81, 117.41));
	add(entities.treeStump1(53.50, 115.58));
	add(entities.treeStump2(117.03, 48.66));

	add(entities.rock(104.81, 88.83));
	add(entities.rock(114.53, 95.25));
	add(entities.rock(103.96, 106.25));
	add(entities.rock(77.75, 125));
	add(entities.rock(54.25, 116.58));
	add(entities.rock(118.06, 49.20));
	add(entities.rock(104.56, 47.65));

	add(entities.boxLanterns(113.45, 95.16)).interact = giveLantern;
	add(entities.box(105.90, 88.81));
	add(entities.lanternOn(125, 88.375));
	add(entities.lanternOn(105.98, 89.17));
	add(entities.lanternOn(106.81, 100.67));
	add(entities.lanternOn(102.94, 92.25));

	add(entities.fence1(104.46875, 100.584));
	add(entities.fence2(74.81, 100.79));

	// rocks
	add(entities.rock(46.00, 50.00));
	add(entities.rock(48.50, 81.50));
	add(entities.rock(45.50, 84.50));
	add(entities.rock(44.50, 88.50));
	add(entities.rock(46.50, 93.50));
	add(entities.rock(50.50, 94.50));
	add(entities.rock(55.50, 93.50));
	add(entities.rock(56.50, 91.50));
	add(entities.rock(56.50, 86.50));
	add(entities.rock(55.50, 83.50));
	add(entities.rock(52.50, 81.50));
	add(entities.rock(70.50, 62.30));
	add(entities.rock(74.50, 67.50));
	add(entities.rock(86.50, 52.50));
	add(entities.rock(91.50, 55.50));
	add(entities.rock(88.1875, 58.50));
	add(entities.rock(52.00, 68.50));
	add(entities.rock(52.50, 69.50));
	add(entities.rock(61.50, 71.50));
	add(entities.rock(83.50, 91.50));
	add(entities.rock(90.50, 83.50));



	// pumpkins
	add(entities.pumpkin(74.50, 88.50));
	add(entities.pumpkin(74.00, 90.00));
	add(entities.pumpkin(68.00, 87.00));
	add(entities.pumpkin(69.00, 93.00));
	add(entities.pumpkin(68.00, 95.00));
	add(entities.pumpkin(69.70, 61.80));

	addCat(67.06, 71);

	//bottomright
	add(entities.bloodfloor2(159, 142.375));
	add(entities.bloodfloor3(152.8125, 140.417));
	add(entities.skeleton1(153.53125, 140.5));

	// lights
	add(entities.lanternOn(66.75, 62));
	add(entities.lanternOn(67.7, 62.8));
	add(entities.lanternOn(69.5, 62.2));
	add(entities.boxLanterns(67.6, 62.6)).interact = giveLantern;
	add(entities.boxLanterns(66.5, 63.3)).interact = giveLantern;

	add(entities.treeStump1(70, 62.5));

	add(createSign(77.06, 60.16, 'Rose sign', give(entities.rose.type, `Here's your rose!`), entities.sign));


	add(entities.ammobox1greenTall(50.5, 133.5));
	add(entities.ammobox1green(50.5, 133.5));
	add(entities.ammobox1brown(50.9375, 134.125));
	add(entities.ammobox1556yellow(50.5, 133.5));
	add(entities.ammobox1556yellowTall(50.5, 133.5));


	const boxOfGunsRaiders = add(entities.boxGuns(47.125, 140.875));
	setEntityName(boxOfGunsRaiders, 'Box of guns!');
	const boxOfMeleeRaiders = add(entities.boxMelee(47.9, 141.8));
	setEntityName(boxOfMeleeRaiders, 'Box of melee weapons!');
	const boxOfExplosivesRaiders = add(entities.boxExplosives(46.5, 142.7));
	setEntityName(boxOfExplosivesRaiders, 'Box of explosives!');

	const boxOfGunsTopright = add(entities.boxGuns(120.8125, 23));
	setEntityName(boxOfGunsTopright, 'Box of guns!');
	const boxOfMeleeTopright = add(entities.boxMelee(121.875, 23));
	setEntityName(boxOfMeleeTopright, 'Box of melee weapons!');
	const boxOfExplosivesTopright = add(entities.boxExplosives(119.75, 23));
	setEntityName(boxOfExplosivesTopright, 'Box of explosives!');


	const addHouseTeleport = (x: number, y: number) => {
		add(entities.mmWallLeft(x, y));
		add(entities.mmWallMiddle2(x + 5.03125, y));
		add(entities.mmWallRight(x + 6.4375, y));
		add(entities.mmWallMiddle1(x + 1.375, y));
		add(entities.mmWallDoorway(x + 2.78125, y));
		add(entities.mmPillar1(x + 0.59375, y + 0.125));
		add(entities.mmPillar2(x + 4.9375, y + 0.125));
		add(entities.mmPillar3(x + 6.40625, y + 0.125));
		add(entities.mmTruba(x + 0.34375, y + 1));
		//add(entities.mmDoor(x + 3.28125, y + 0.042));
		add(entities.mmWindow(x + 1.09375, y));
		add(entities.mmVines1(x + 5.65625, y));
		//add(entities.mmBanner(x + 5.0625, y + 0.584));
		//add(entities.mmRoofhole(x + 1.65625, y + 0.8));

		add(entities.collider3x3nofly(128.71875, 12));
		add(entities.collider3x3nofly(131.3125, 12));

		add(entities.collider1x1nofly(128, 11));
		add(entities.collider3x1nofly(129, 11));
		add(entities.collider3x1nofly(132, 11));
		add(entities.collider1x3nofly(127.6875, 11));
		add(entities.collider1x3nofly(134.3125, 11));

		lockTile(map, x, y);
		lockTile(map, x + 1, y);
		lockTile(map, x + 2, y);
		lockTile(map, x + 3, y);
		lockTile(map, x + 4, y);
		lockTile(map, x + 5, y);
		lockTile(map, x + 6, y);
		lockTile(map, x, y - 1);
		lockTile(map, x + 1, y - 1);
		lockTile(map, x + 2, y - 1);
		lockTile(map, x + 3, y - 1);
		lockTile(map, x + 4, y - 1);
		lockTile(map, x + 5, y - 1);
		lockTile(map, x + 6, y - 1);
	};
	addHouseTeleport(128.0625, 15);
	add(entities.triggerHouseDoor(131.75, 15.125)).trigger = (_, client) => goToMap(world, client, 'house2');

	add(entities.mmInbox2(133.3125, 16.0417));

	add(createSignWithText(130.5, 15.375, 'Party House',
	`A party house that is unique to your party`));

	if (BETA) {
		const objects = [
			entities.fence1, entities.box, entities.boxLanterns, entities.gift3, entities.pumpkin, entities.sign,
			entities.rope,
		].map(e => e.type);

		add(createSign(62.7, 58.2, 'Jack-o-Lanterns', give(entities.jackoLanternOn.type, 'Have a lantern'), entities.signDebug));
		add(createSign(62.7, 60.2, 'Pickable objects', (_, client) => holdItem(client.pony, sample(objects)!), entities.signDebug));
		//add(createSign(77.0, 69.0, 'Palette', (_, client) => goToMap(world, client, 'palette'), entities.signDebug));
	}


	function fence1a(x: number, y: number) {
		const af1 = 0.25; //between fences
		const af2 = 0.21875; //fence then gap
		add(entities.woodenfence1(x, y));
		add(entities.woodenfencegap(x + af2, y));
		add(entities.woodenfence2(x + af1, y));
		add(entities.woodenfencegap(x + af1 + af2, y));
		add(entities.woodenfence3(x + af1 * 2, y));
		add(entities.woodenfencegap(x + af1 * 2 + af2, y));
		add(entities.woodenfencebroken1(x + af1 * 3, y));
		add(entities.woodenfencegap(x + af1 * 3 + af2, y));
		add(entities.woodenfence4(x + af1 * 4, y));
	}
	fence1a(152.125, 137.875);

	function mm2house(x: number, y: number) {
		add(entities.mm2base(x, y));
		add(entities.mm2homefront(x + 1, y + 0.46));
		add(entities.mm2window(x + 4.59375, y));
		add(entities.mm2broke3(x + 5.875, y));
		add(entities.mm2broke1(x + 3.90625, y));

		add(entities.collider3x3nofly(x - 0.46875, y - 3.875));
		add(entities.collider3x3nofly(x + 2.53125, y - 3.875));
		add(entities.collider3x3nofly(x + 4.4375, y - 3.875));
		add(entities.collider3x1nofly(x - 0.46875, y - 0.875));
		add(entities.collider3x1nofly(x + 2.53125, y - 0.875));
		add(entities.collider3x1nofly(x + 4.4375, y - 0.875));
		add(entities.collider3x3nofly(x + 0.46875, y - 2.375));
		add(entities.collider1x1nofly(x + 3.40625, y - 0.375));
	}
	mm2house(145.5625, 138.125);
	add(entities.triggerLadder(147.3125, 138.542)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior2');
	add(entities.trashcontainer1(151.4375, 139));
	//add(entities.boards1B(147.34375, 138.709));

	//posters
	add(entities.posterPeace(72, 24.25));
	add(entities.posterPinkie(99, 13.25));
	add(entities.posterPinkie(15, 50.25));

	// center lakes
	add(entities.waterRock1(77.66, 61.67));
	add(entities.waterRock7(76.56, 65.58));
	add(entities.waterRock8(76.97, 65.79));
	add(entities.waterRock10(83.47, 67.63));

	//smol lake by tents
	add(entities.waterRock1(108.875, 79.25));
	add(entities.waterRock2(110.125, 80.25));
	add(entities.waterRock8(109.71875, 80.5));
	add(entities.waterRock3(108, 83.25));

	// sea
	add(entities.waterRock1(3.875, 76));
	add(entities.waterRock1(9.09375, 77.125));
	add(entities.waterRock1(5.34, 95.42));
	add(entities.waterRock3(4.91, 95.71));

	add(entities.waterRock2(3.31, 100.88));
	add(entities.waterRock4(9.5625, 88.5));
	add(entities.waterRock10(9.96875, 88.25));
	add(entities.waterRock4(12.125, 77.58));
	add(entities.waterRock5(7.22, 90.79));
	add(entities.waterRock6(3.66, 100.25));
	add(entities.waterRock6(11.71875, 78.04));
	add(entities.waterRock3(15.44, 85.79));
	add(entities.waterRock2(15.97, 86.00));
	add(entities.waterRock7(15.25, 86.38));
	add(entities.waterRock8(8.5, 76.75));
	add(entities.waterRock8(1.31, 101.71));
	add(entities.waterRock9(21, 77.25));
	add(entities.waterRock10(18.6875, 84.5));
	add(entities.waterRock11(19.1875, 84.25));
	add(entities.waterRock11(7.00, 91.25));

	// river
	add(entities.waterRock1(114.06, 1.96));
	add(entities.waterRock1(112.13, 17.92));
	add(entities.waterRock1(112.84, 28.38));
	add(entities.waterRock1(111.66, 35.75));
	add(entities.waterRock2(109.15, 16.50));
	add(entities.waterRock2(114.66, 32.50));
	add(entities.waterRock3(112.91, 20.33));
	add(entities.waterRock3(110.38, 9.75));
	add(entities.waterRock4(109.59, 16.75));
	add(entities.waterRock4(113.41, 7.96));
	add(entities.waterRock4(111.63, 35.13));
	add(entities.waterRock5(114.34, 33.04));
	add(entities.waterRock5(110.63, 9.38));
	add(entities.waterRock6(109.63, 16.58));
	add(entities.waterRock6(113.28, 28.58));
	add(entities.waterRock7(114.50, 1.54));
	add(entities.waterRock7(111.97, 35.38));
	add(entities.waterRock8(113.28, 28.17));
	add(entities.waterRock8(111.44, 22.79));
	add(entities.waterRock8(110.72, 9.63));
	add(entities.waterRock9(107.94, 12.75));
	add(entities.waterRock9(113.97, 6.58));
	add(entities.waterRock10(108.38, 12.63));
	add(entities.waterRock10(114.44, 33.46));
	add(entities.waterRock11(112.31, 18.25));
	add(entities.waterRock11(111.34, 12.25));
	add(entities.waterRock11(110.59, 39.75));

	// river+lake
	add(entities.waterRock1(107.75, 45.83));
	add(entities.waterRock1(105.63, 50.92));
	add(entities.waterRock1(118.56, 58.83));
	add(entities.waterRock1(127.59, 59.13));
	add(entities.waterRock1(131.50, 67.58));
	add(entities.waterRock1(124.25, 68.54));
	add(entities.waterRock2(117.44, 53.67));
	add(entities.waterRock2(128.41, 59.17));
	add(entities.waterRock2(105.06, 50.30));
	add(entities.waterRock2(111.56, 43.54));
	add(entities.waterRock3(112.69, 56.08));
	add(entities.waterRock3(105.53, 50.29));
	add(entities.waterRock3(127.88, 59.46));
	add(entities.waterRock3(134.09, 57.88));
	add(entities.waterRock4(111.38, 43.21));
	add(entities.waterRock4(112.97, 55.83));
	add(entities.waterRock4(124.66, 68.88));
	add(entities.waterRock5(110.47, 52.58));
	add(entities.waterRock5(118.16, 58.54));
	add(entities.waterRock5(132.63, 70.75));
	add(entities.waterRock6(108.03, 46.17));
	add(entities.waterRock6(116.94, 54.04));
	add(entities.waterRock6(129.66, 55.92));
	add(entities.waterRock7(109.91, 52.46));
	add(entities.waterRock7(120.31, 53.54));
	add(entities.waterRock7(133.09, 71.08));
	add(entities.waterRock8(132.59, 71.13));
	add(entities.waterRock8(110.22, 52.04));
	add(entities.waterRock8(111.63, 43.00));
	add(entities.waterRock8(110.81, 39.88));
	add(entities.waterRock9(109.81, 48.83));
	add(entities.waterRock10(120.41, 54.08));
	add(entities.waterRock10(131.13, 67.96));
	add(entities.waterRock11(121.75, 64.25));
	add(entities.waterRock10(121.31, 63.60));
	add(entities.waterRock1(121.13, 75.83));
	add(entities.waterRock1(125.47, 78.67));
	add(entities.waterRock1(140.31, 78.96));
	add(entities.waterRock1(146.44, 71.42));
	add(entities.waterRock1(143.47, 50.71));
	add(entities.waterRock1(142.00, 63.75));
	add(entities.waterRock2(139.69, 67.21));
	add(entities.waterRock2(147.75, 61.83));
	add(entities.waterRock2(125.94, 78.92));
	add(entities.waterRock2(140.81, 78.46));
	add(entities.waterRock3(140.06, 67.67));
	add(entities.waterRock3(145.31, 74.92));
	add(entities.waterRock3(137.53, 58.75));
	add(entities.waterRock3(143.84, 50.88));
	add(entities.waterRock3(121.63, 75.42));
	add(entities.waterRock3(133.47, 82.50));
	add(entities.waterRock4(125.94, 78.46));
	add(entities.waterRock4(148.03, 62.17));
	add(entities.waterRock4(143.91, 50.42));
	add(entities.waterRock5(137.81, 59.13));
	add(entities.waterRock5(142.47, 64.04));
	add(entities.waterRock5(146.13, 71.96));
	add(entities.waterRock5(129.16, 80.54));
	add(entities.waterRock5(146.44, 52.88));
	add(entities.waterRock6(140.38, 78.25));
	add(entities.waterRock6(133.06, 82.21));
	add(entities.waterRock6(139.31, 62.96));
	add(entities.waterRock6(138.19, 69.79));
	add(entities.waterRock6(147.38, 65.83));
	add(entities.waterRock7(129.63, 80.79));
	add(entities.waterRock7(145.56, 74.54));
	add(entities.waterRock7(146.88, 52.67));
	add(entities.waterRock8(140.09, 67.21));
	add(entities.waterRock10(133.41, 82.04));
	add(entities.waterRock11(147.66, 62.33));
	add(entities.waterRock8(145.97, 71.42));
	add(entities.waterRock8(121.56, 75.92));
	add(entities.waterRock10(122.38, 73.54));
	add(entities.waterRock8(129.53, 81.46));
	add(entities.waterRock11(136.40, 80.92));
	add(entities.waterRock8(136.88, 80.54));
	add(entities.waterRock11(144.94, 58.71));
	add(entities.waterRock8(133.75, 57.75));
	add(entities.waterRock6(126.63, 80.29));
	add(entities.waterRock1(128.59, 74.63));
	add(entities.waterRock3(129.47, 74.33));
	add(entities.waterRock6(129.16, 74.83));
	add(entities.waterRock8(128.75, 75.00));
	add(entities.waterRock7(140.59, 73.54));
	add(entities.waterRock10(140.94, 73.67));
	add(entities.waterRock8(140.59, 74.08));

	// pine forest lakes
	add(entities.waterRock1(34.81, 118.79));
	add(entities.waterRock1(31.38, 115.79));
	add(entities.waterRock1(51.63, 111.79));
	add(entities.waterRock2(62.38, 111.75));
	add(entities.waterRock2(49.63, 112.83));
	add(entities.waterRock2(31.72, 115.25));
	add(entities.waterRock2(36.69, 109.75));
	add(entities.waterRock3(34.56, 119.04));
	add(entities.waterRock3(32.63, 122.50));
	add(entities.waterRock3(52.03, 112.08));
	add(entities.waterRock4(62.59, 111.38));
	add(entities.waterRock4(51.59, 112.17));
	add(entities.waterRock4(31.91, 115.54));
	add(entities.waterRock5(34.28, 118.46));
	add(entities.waterRock5(33.44, 112.67));
	add(entities.waterRock6(30.66, 118.25));
	add(entities.waterRock6(55.28, 114.13));
	add(entities.waterRock7(33.75, 112.21));
	add(entities.waterRock7(29.94, 116.67));
	add(entities.waterRock7(49.78, 113.29));
	add(entities.waterRock8(49.97, 112.88));
	add(entities.waterRock8(32.72, 122.96));
	add(entities.waterRock9(53.41, 111.63));
	add(entities.waterRock10(64.34, 110.96));
	add(entities.waterRock10(36.91, 110.13));
	add(entities.waterRock10(30.44, 116.50));
	add(entities.waterRock8(30.31, 116.79));
	add(entities.waterRock10(32.94, 122.67));

	// bottom lake
	add(entities.waterRock1(95.34, 148.83));
	add(entities.waterRock2(101.125, 150));
	add(entities.waterRock3(91.25, 154.125));
	add(entities.waterRock4(95.75, 151.58));
	add(entities.waterRock5(92.44, 150.67));
	add(entities.waterRock6(92.72, 150.92));
	add(entities.waterRock8(92.75, 150.50));
	add(entities.waterRock9(106.15625, 136.75));
	add(entities.waterRock10(105.90625, 136.25));
	add(entities.waterRock4(95.03, 148.99));

	// forest puddle
	add(entities.waterRock5(149.0625, 122));
	add(entities.waterRock4(148.625, 122.375));

	add(entities.bench1(18.69, 88.50));
	add(entities.bench1(27.94, 104.21));
	add(entities.bench1(22.56, 70.50));
	add(entities.bench1(25.28, 70.46));
	add(entities.bench1(44.16, 31.46));
	add(entities.bench1(46.84, 31.50));
	add(entities.bench1(30.03, 29.46));
	add(entities.bench1(101.91, 8.25));
	//add(entities.bench1(142.13, 11.54));
	//add(entities.bench1(144.78125, 11.542));
	add(entities.bench1(62, 16));
	//add(entities.benchSeat(142.00, 15.88));
	//add(entities.benchSeat(144.78, 15.83));
	//add(entities.benchBack(142.00, 16.7917));
	//add(entities.benchBack(144.78, 16.71));
	add(entities.benchSeat(45.78, 36.42));
	add(entities.benchBack(45.78, 37.33));
	add(entities.bench1(155, 140.58));
	add(entities.bench1(136.96875, 150.71));
	add(entities.benchSeat(136.9375, 153.71));
	add(entities.benchBack(136.9375, 154.63));
	add(entities.bench1(117.28, 62.13));
	add(entities.benchSeat(117.25, 65.13));
	add(entities.benchBack(117.25, 66.04));
	add(entities.bench1(123.81, 53.08));
	add(entities.bench1(127.09, 53.04));
	add(entities.lanternOn(117.09, 64.08));
	add(entities.lanternOn(20.34, 89.04));
	//add(entities.benchSeatH(147.14, 13.02));
	//add(entities.benchBackH2(147.6875, 15.666));
	//add(entities.benchSeatBars(147.5, 13.417));
	add(entities.benchSeatH(27.44, 117.21));
	add(entities.benchBackH(26.9375, 120.084));
	add(entities.benchSeatBars(27.0625, 117.625));
	add(entities.benchSeatH(140.63, 151.29));
	add(entities.benchSeatH(133.34, 151.25));
	add(entities.benchBackH(132.8125, 154.125));
	add(entities.benchSeatBars(132.9375, 151.667));
	add(entities.benchBackH2(141.1875, 153.875));
	add(entities.benchSeatBars(141, 151.667));

	//dock
	const jjd = 2.59375;
	const jdj = 12;
	add(entities.buildingDockPlank1(8 - jjd, 68));
	add(entities.buildingDockPlank1(8.28125 - jjd, 68));
	add(entities.buildingDockPlank2(8.5625 - jjd, 68));
	add(entities.buildingDockPlank4(8.84375 - jjd, 68));
	add(entities.buildingDockPlank1(9.125 - jjd, 68));
	add(entities.buildingDockPlank3(9.40625 - jjd, 68));
	add(entities.buildingDockPlank2(9.6875 - jjd, 68));
	add(entities.buildingDockPlank4(9.96875 - jjd, 68));
	add(entities.buildingDockPlank3(10.25 - jjd, 68));
	add(entities.buildingDockPlank1(10.53125 - jjd, 68));
	add(entities.buildingDockPlank1(10.8125 - jjd, 68));
	add(entities.buildingDockPlank3(11.09375 - jjd, 68));
	add(entities.buildingDockPlank2(11.375 - jjd, 68));
	add(entities.buildingDockPlank4(11.65625 - jjd, 68));
	add(entities.buildingDockPlank3(11.9375 - jjd, 68));
	add(entities.buildingDockPlank2(12.21875 - jjd, 68));
	add(entities.buildingDockPlank1(12.5 - jjd, 68));
	add(entities.buildingDockPlank2(12.78125 - jjd, 68));
	add(entities.buildingDockPlank4(13.0625 - jjd, 68));
	add(entities.buildingDock(10.4375 - jjd, 68));
	add(entities.buildingDockNaves(10.4375 - jjd, 69));
	const buildingDockSign1 = add(entities.buildingDockSign(13.1875 - jjd, 68));
	setEntityName(buildingDockSign1, 'Boat rentals ');
	add(entities.boards1B(9.78125 - jjd, 68));

	add(entities.collider3x1nofly(7.5 - jjd, 53 + jdj));
	add(entities.collider3x1nofly(10.5 - jjd, 53 + jdj));
	add(entities.collider3x3nofly(7.5 - jjd, 53.25 + jdj));
	add(entities.collider3x3nofly(10 - jjd, 53.25 + jdj));
	add(entities.collider3x1nofly(10.5 - jjd, 55.25 + jdj));
	add(entities.collider1x3nofly(7.5 - jjd, 53 + jdj));
	add(entities.collider1x3nofly(13 - jjd, 53 + jdj));
	add(entities.collider1x1nofly(13 - jjd, 55.25 + jdj));

	add(entities.hotdogStand1(11.53125, 54.375));
	add(entities.hotdogStand2(11.53125, 54.375));

	//park

	add(entities.hotdogStand1(99.4375, 95.25));
	add(entities.hotdogStand2(99.4375, 95.25));

	const lamppostLeft = (x: number, y: number) => {
	add(entities.lamppostPole(x, y));
	add(entities.lamppostLeft(x - 1.34375, y));
	add(entities.lamppostLeftShadow(x - 1.34375, y));
	};
	const lamppostRight = (x: number, y: number) => {
	add(entities.lamppostPole(x, y));
	add(entities.lamppostRight(x - 0.25, y));
	add(entities.lamppostRightShadow(x + 0.375, y));
	};
	lamppostLeft(105.75, 117.75);
	lamppostLeft(105.75, 123);
	lamppostRight(81.75, 117.75);
	lamppostRight(81.75, 123);


	add(entities.largeLeafedBush1(84.84375, 115.459));
	add(entities.largeLeafedBush2(104.875, 117));
	add(entities.largeLeafedBush3(81.5625, 122));
	add(entities.largeLeafedBush4(93.90625, 112.709));
	add(entities.largeLeafedBush2(93.09375, 112.959));
	add(entities.largeLeafedBush1(85.5, 129));
	add(entities.largeLeafedBush4(87.21875, 112.292));


	add(entities.bench1(92, 114.5));
	add(entities.bench1(101, 114.5));
	add(entities.bench1(87, 114.5));

	add(entities.benchSeat(92, 125.5));
	add(entities.benchBack(92, 126.417));
	add(entities.benchSeat(101, 125.5));
	add(entities.benchBack(101, 126.417));
	add(entities.benchSeat(87, 125.5));
	add(entities.benchBack(87, 126.417));

	add(entities.benchSeatH(106, 119));
	add(entities.benchBackH2(106.5625, 121.625));
	add(entities.benchSeatBars(106.375, 119.417));

	add(entities.benchSeatH(82, 119));
	add(entities.benchBackH(81.5625, 121.625));
	add(entities.benchSeatBars(81.625, 119.417));

	add(entities.statueluna(96.46875, 119.875));

	add(entities.statuelunapieces1(94, 119));
	add(entities.statuelunapieces2(98.21875, 118.375));
	add(entities.statuelunapieces3(94.46875, 118.375));
	add(entities.statuelunapieces3(94.9375, 120.375));
	add(entities.statuelunapieces3(97.875, 122));
	add(entities.campfire(87, 119));

	add(entities.collider1x1SEnofly(94.40625, 118.0417));
	add(entities.collider1x1SWnofly(97.71875, 118.0417));
	add(entities.collider1x1NEnofly(94.34375, 121.125));
	add(entities.collider1x1NWnofly(97.78125, 121.125));
	add(entities.collider2x2nofly(95.5, 117.875));
	add(entities.collider2x2nofly(94.03125, 119.0417));
	add(entities.collider2x2nofly(97.125, 119.084));
	add(entities.collider2x2nofly(95.5, 120.25));


//	add(entities.stoneWallPole1gray(94, 119));
//	add(entities.stoneWallBeamH1gray(95, 119));
//	add(entities.stoneWallBeamH1gray2(96.5625, 119));
//	add(entities.stoneWallBeamH1gray(98, 119));
//	add(entities.stoneWallPole1gray(99, 119));
//	add(entities.stoneWallPole1gray(94, 122));
//	add(entities.stoneWallBeamH1gray(95, 122));
//	add(entities.stoneWallBeamH1gray2(96.5625, 122));
//	add(entities.stoneWallBeamH1gray(98, 122));
//	add(entities.stoneWallPole1gray(99, 122));
//	add(entities.stoneWallBeamV1gray(94, 119));
//	add(entities.stoneWallBeamV1gray(99, 119));
//	add(entities.stoneWallBeamV1gray(94, 120.5));
//	add(entities.stoneWallBeamV1gray(99, 120.5));

	addEntities(entities.pine(89.90625, 126.084, 0));
	addEntities(entities.tree5(97.125, 126.542, 0));
	addEntities(entities.pine4(107.625, 122.125, 0));
	addEntities(entities.pine3(105.75, 124.75, 0));

	addEntities(entities.tree5(84.53125, 115.125, 1));
	add(entities.treeStump1(101.15625, 127.75));
	addTree(85, 128.375, 0);
	//addEntities(entities.pine5(106.03125, 117.67, 0));
	addEntities(entities.tree5(103.09375, 115.125, 0));
	addEntities(entities.pine(93.28125, 112.25, 0));
	addEntities(entities.pine5(90, 114.5, 0));
	add(entities.tree3(88.4375, 127.625));
	add(entities.tree3(82.3125, 116.75));
	add(entities.tree3(105.1875, 113.75));
	addEntities(entities.pine4(108.5, 126.5, 0));
	addEntities(entities.pine(108.84375, 119.125, 0));
	addEntities(entities.tree5(79.90625, 118.25, 0));
	addEntities(entities.tree5(99.21875, 112, 0));
	addEntities(entities.pine4(87.5, 111.5, 0));
	addEntities(entities.pine(80, 130.5, 0));
	addEntities(entities.tree7(76.875, 115.5, 0));

	//addWoodenFence(79, 109, 9, false);
	//addWoodenFence(79, 111, 31, true, true, false);
	//addWoodenFence(110, 111, 19, false, true, false);
	//addWoodenFence(79, 124, 12, false);

	addParkFence(79, 111, 14, false);
	addParkFence(79, 111, 16, true, true, false);
	addParkFence(110, 111, 19, false, false, true);
	addParkFence(98, 111, 12, true, true, false);
	addParkFence(79, 127, 3, false);
	addParkFence(79, 130, 26, true, true, false);
	addParkFence(107, 130, 3, true, false, false);
	add(entities.parkFenceEntrance1 (95, 111));
	add(entities.parkfenceBeamHBroken1(105.125, 130));
	add(entities.parkfenceBeamHBroken2(106.40625, 130));
	add(entities.colliderFence(98.1875, 111));
	add(entities.colliderFence(107, 130));

	addTree(119, 112, 4);
	addTree(102.3125, 102, 3);

	//above middle map lake
	addEntities(createRadroach([
		point(70.453125, 49.9375),
		point(69, 49.3125),
		point(75, 48),
		point(74.5, 45.5),
		point(83.5, 46.5),
		point(88.5, 48.3125),
		point(91.75, 49.25),
		point(90.5, 53.3125),
		point(86, 57.1875),
		point(82, 55.5),
		point(77.5, 55.3125),
		point(72.5, 56.75),
		point(69, 55.25),
		point(75.25, 54),
	]));

	//goes around huge lake on the right
	addEntities(createRadroach([
		point(111.84, 63.92),
		point(114.81, 64.79),
		point(115.94, 69.58),
		point(112.09, 75.42),
		point(101, 76),
		point(102.5, 90),
		point(106.5, 92),
		point(111.5, 89),
		point(114, 89.25),
		point(116.5, 92.25),
		point(120, 97),
		point(127.5, 99),
		point(124.5, 103.5),
		point(137, 104.5),
		point(132.38, 96.21),
		point(137.06, 96.50),
		point(142.28, 95.75),
		point(140.19, 89.46),
		point(145.56, 87.33),
		point(150.13, 89.83),
		point(151.75, 84.92),
		point(148.28, 82.29),
		point(150.13, 80.04),
		point(153.78, 79.17),
		point(150.44, 70.71),
		point(153.19, 67.96),
		point(152.38, 65.08),
		point(154.38, 62.63),
		point(152.44, 58.17),
		point(148.56, 57.00),
		point(149.56, 53.58),
		point(152.41, 51.21),
		point(151.03, 47.79),
		point(148.66, 45.25),
		point(143.31, 46.46),
		point(141.96875, 49.58),
		point(132.75, 49.75),
		point(128.63, 48.67),
		point(123.65625, 50),
		point(124.56, 44.46),
		point(122.47, 45.83),
		point(121.50, 42.83),
		point(117.72, 45.63),
		point(115.34, 46.13),
		point(114.97, 43.25),
		point(115.94, 40.38),
		point(114.19, 37.83),
		point(108.16, 37.75),
		point(108.66, 40.25),
		point(108.53, 41.63),
		point(107.59, 42.67),
		point(101.5, 44.5),
		point(94.5, 49.5),
		point(95.75, 54),
		point(104.75, 55.75),
		point(108.25, 55.67),
		point(106.88, 57.92),
		point(106.97, 62.38),
		point(111.09, 60.42),
		point(112.84, 62.63),
	]));

	//goes near the park and around the tents
	addEntities(createRadroach([
		//point(85.00, 88.54),
		point(85.25, 90),
		point(85.81, 95.04),
		point(88.88, 93.58),
		point(92.66, 94.04),
		point(95.06, 92.21),
		point(98.00, 92.96),
		point(96, 94.92),
		point(98.13, 100.46),
		point(96.94, 102.71),
		point(96.09, 104.46),
		point(98.00, 106.46),
		point(100.41, 103.96),
		point(102.25, 107.50),
		point(103.97, 109.42),
		point(105.66, 108.04),
		point(107.19, 106.13),
		point(107.69, 102.42),
		point(108.78, 101.96),
		point(109.88, 104.42),
		point(111.125, 106),
		point(111.22, 109.50),
		point(114.34, 109.58),
		point(114.75, 112.63),
		point(114.28, 116.50),
		point(117.38, 118.50),
		point(117.88, 123.04),
		point(119.38, 124.38),
		point(127, 125.5),
		point(128, 121.5),
		point(128.625, 135),
		point(126.5, 141.5),
		point(111.5, 143.5),
		point(117, 145.83),
		point(117, 149.5),
		point(120.56, 151.42),
		point(119.28, 154.29),
		point(121.28, 154.71),
		point(123.44, 152.13),
		point(123.34, 150.17),
		point(126.38, 150.25),
		point(131.81, 157.13),
		point(139.19, 156.83),
		point(144.88, 153.63),
		point(147.00, 150.38),
		point(145.63, 149.13),
		point(150.34, 148.50),
		point(150.78, 151.04),
		point(149.28, 154.17),
		point(145.00, 151.04),
		point(142, 147),
		point(130.5, 145.5),
		point(127.234375, 132.8125),
		point(128, 120),
		point(125.6875, 113),
		point(133, 117),
		point(140, 113),
		point(145.09, 113.92),
		point(142.81, 110.83),
		point(140.09, 109.42),
		point(135.94, 105.75),
		point(138.91, 98.96),
		point(141.97, 94.92),
		point(143.66, 92.50),
		point(141.00, 91.29),
		point(144.03, 89.58),
		point(141.38, 87.79),
		point(138.75, 90.54),
		point(129.5, 86.5),
		point(128.25, 83.5),
		point(122.5, 82.5),
		point(120.25, 82.5),
		point(119.22, 87.17),
		point(113.50, 83.25),
		point(98.09, 78.04),
		point(99.97, 75.92),
		point(95.53, 76.25),
		point(94.31, 78.00),
		point(91.00, 75.92),
		point(86.34, 77.46),
		point(87.31, 80.75),
		point(86.19, 83.83),
		point(89.47, 84.04),
		point(86.28, 86.33),
	]));

	//goes around small pounds above raidcamp
	addEntities(createRadroach([
		point(60.94, 119.21),
		point(60.44, 116.92),
		point(57.34, 117.92),
		point(58.25, 114.08),
		point(57.41, 111.25),
		point(55.63, 109.79),
		point(53.94, 104.42),
		point(51.97, 105.04),
		point(53.31, 101.04),
		point(51.34, 96.96),
		point(49.16, 96.54),
		point(43.22, 97.79),
		point(43.47, 99.42),
		point(40.50, 99.17),
		point(41.00, 96.54),
		point(38.16, 98.25),
		point(33.91, 98.88),
		point(30.03, 101.04),
		point(29.25, 102.17),
		point(26.34, 102.71),
		point(24.63, 102.96),
		point(23.81, 106.83),
		point(21.50, 108.38),
		point(22.63, 110.17),
		point(20.72, 111.79),
		point(23.06, 113.33),
		point(24.44, 117.58),
		point(25.19, 120.79),
		point(28.19, 121.92),
		point(26.88, 123.79),
		point(32.19, 126.29),
		point(31.97, 128.25),
		point(34.28, 130.54),
		point(35.91, 130.00),
		point(38.59, 129.88),
		point(37.25, 125.92),
		point(40.75, 123.96),
		point(42.25, 128.00),
		point(45.91, 129.33),
		point(46.59, 132.08),
		point(48.53, 129.29),
		point(52.03, 126.50),
		point(47.31, 122.00),
		point(50.09, 118.42),
		point(52.94, 119.54),
		point(55.59, 119.38),
	]));

	//goes around raidcamp
	addEntities(createRadroach([
		point(65.28, 127.13),
		point(62.63, 129.54),
		point(67.25, 130.13),
		point(64.53, 130.38),
		point(62.81, 133.17),
		point(67.31, 133.25),
		point(69.09, 134.88),
		point(64.97, 136.25),
		point(67.03, 139.29),
		point(64.94, 141.13),
		point(64.66, 143.71),
		point(66.75, 144.08),
		point(67.56, 141.71),
		point(69.50, 142.04),
		point(70, 150),
		point(63, 154),
		point(58.94, 153.00),
		point(57.66, 151.92),
		point(55.47, 149.42),
		point(55.91, 147.79),
		point(53.06, 147.25),
		point(50.38, 144.21),
		point(47.00, 145.54),
		point(44.06, 145.33),
		point(42.84, 143.79),
		point(43.78, 142.50),
		point(42.38, 140.29),
		point(44.84, 138.46),
		point(45.84, 133.29),
		point(48.72, 132.13),
		point(50.16, 128.92),
		point(52.63, 129.42),
		point(54.78, 127.42),
		point(56.31, 129.00),
		point(56.22, 130.42),
		point(59.56, 130.38),
	]));


	//goes to the right of the raidcamp
	addEntities(createRadroach([
		point(62.75, 128.29),
		point(66.16, 128.46),
		point(67.94, 129.42),
		point(67.47, 133.38),
		point(63.84, 132.25),
		point(65.50, 130.67),
		point(67.78, 136.50),
		point(66.28, 139.96),
		point(64.69, 141.96),
		point(65.88, 146.08),
		point(68.63, 143.75),
		point(84, 139),
		point(94, 136),
		point(93, 145.5),
		point(80.5, 147),
		point(67.41, 134.38),
	]));

	//goes to the right around raidcamp too
	addEntities(createRadroach([
		point(66.56, 130.17),
		point(67.41, 128.33),
		point(66.25, 127.21),
		point(64.41, 128.00),
		point(62.97, 128.46),
		point(63.53, 130.92),
		point(62.16, 131.96),
		point(64.66, 133.42),
		point(67.34, 134.13),
		point(68.25, 134.83),
		point(64.47, 137.50),
		point(65.09, 139.58),
		point(64.59, 142.83),
		point(66.56, 144.63),
		point(67.75, 141.71),
		point(69.63, 142.79),
		point(68.34, 144.83),
		point(63.63, 146.50),
		point(62.03, 148.67),
		point(58.63, 149.83),
		point(58.78, 152.63),
		point(60.06, 150.38),
		point(62.19, 146.71),
		point(65.66, 146.75),
		point(69.34, 144.58),
		point(71.59, 143.54),
		point(72.19, 141.54),
		point(68.09, 141.21),
		point(66.75, 138.88),
		point(67.09, 135.96),
		point(63.63, 133.46),
	]));

	//goes on the left side of the map, above the rad wastes
		addEntities(createRadroach([
		point(9.09, 102.54),
		point(6.84, 104.00),
		point(8.75, 105.00),
		point(6.94, 106.58),
		point(8.59, 110.33),
		point(7.56, 112.79),
		point(6.00, 114.46),
		point(4.63, 113.46),
		point(2.34, 113.75),
		point(1.19, 116.25),
		point(2.50, 117.54),
		point(5.00, 115.92),
		point(6.16, 119.08),
		point(7.44, 123.25),
		point(6.53, 124.42),
		point(7.13, 128.13),
		point(6.00, 131.71),
		point(7.56, 136.38),
		point(10.88, 139.00),
		point(10.91, 140.54),
		point(12.69, 141.08),
		point(14.06, 141.92),
		point(16.09, 141.42),
		point(14.59, 140.08),
		point(14.78, 137.63),
		point(12.34, 137.79),
		point(10.38, 138.25),
		point(7.97, 136.75),
		point(6.69, 131.33),
		point(8.56, 127.42),
		point(7.25, 123.58),
		point(7.00, 119.13),
		point(4.34, 117.67),
		point(3.53, 114.75),
		point(4.75, 114.58),
		point(6.34, 115.63),
		point(7.19, 113.21),
		point(7.81, 108.46),
		point(9.22, 106.58),
		point(11.47, 104.83),
		point(11.63, 102.63),
		point(10.34, 103.17),
	]));

	//goes around saloon
	addEntities(createRadroach([
		point(21.72, 63.5),
		point(23.09, 65.46),
		point(24.53, 63.54),
		point(25.59, 65.13),
		point(25.09, 66.75),
		point(28.38, 64.5),
		point(38.31, 61.83),
		point(39.25, 59.29),
		point(40.59, 56.21),
		point(43.47, 55.17),
		point(47.81, 58.67),
		point(41.88, 59.79),
		point(39.34, 62.88),
		point(37.28, 62.2),
		point(34.44, 62.67),
		point(32.44, 61.17),
		point(32.53, 59.63),
		point(29.41, 58.88),
		point(29.22, 61.79),
		point(26.5, 61.83),
		point(24.53, 61.58),
		point(22.88, 61.5),
		point(23, 63.38),
		point(25.78, 62.88),
	]));

	//goes all around top hills
	addEntities(createRadroach([
		point(21.22, 23.75),
		point(23.19, 25.29),
		point(25.09, 22.92),
		point(25.81, 25.79),
		point(26.56, 22.83),
		point(28.31, 19.92),
		point(29.41, 16.79),
		point(34.25, 19.75),
		point(36.46875, 15.625),
		point(38.81, 13.92),
		point(41.16, 14.88),
		point(43.09, 13.96),
		point(50, 10),
		//point(46.19, 12.46),
		//point(45.22, 7.96),
		//point(46.31, 5.96),
		//point(45.34, 5.08),
		//point(47.00, 4.50),
		//point(47.41, 5.58),
		point(55.22, 4.75),
		point(56.09, 7.83),
		point(57.91, 8.00),
		point(60.94, 7.58),
		point(62.13, 6.50),
		point(63.09, 7.38),
		point(65.15625, 7.5),
		point(67.06, 11.17),
		point(65.78, 12.29),
		point(68.40625, 12),
		point(70.09, 12.71),
		point(71.13, 14.67),
		point(70.22, 16.04),
		point(73.09, 16.75),
		point(74.78, 14.00),
		point(74.47, 17.83),
		point(73.19, 21.04),
		point(74.38, 21.50),
		point(77.09, 20.13),
		point(77.72, 19.17),
		point(79.22, 20.88),
		point(80.19, 22.88),
		point(79.78, 13.00),
		point(81.81, 12.54),
		point(83.19, 12.29),
		point(84.22, 10.38),
		point(87.00, 10.83),
		point(87.91, 10.08),
		point(89.41, 10.625),
		point(90.38, 8.83),
		point(91.91, 6.96),
		point(97.44, 8.38),
		point(99.56, 9.46),
		point(98.50, 10.83),
		point(97.72, 7.42),
		point(95.28, 7.83),
		point(95.06, 11.75),
		point(94.84, 16.21),
		point(96.50, 17.17),
		point(98.66, 17.71),
		point(99.00, 19.54),
		point(97.06, 20.92),
		point(95.50, 20.63),
		point(90.22, 21.67),
		point(89.28, 24.21),
		point(89.22, 26.50),
		point(88.66, 26.50),
		point(88.38, 28.63),
		point(85.84, 28.46),
		point(85.31, 30.67),
		point(83.59, 31.71),
		point(81.63, 31.25),
		point(79.53, 31.88),
		point(73.91, 31.63),
		point(71.19, 31.08),
		point(69.97, 32.08),
		point(66.94, 31.63),
		point(65.47, 34.58),
		point(62.72, 36.08),
		point(60.00, 34.92),
		point(57.09, 32.92),
		point(53.5, 33.25),
		point(52.59, 36.88),
		point(50.75, 39.54),
		point(48.63, 39.33),
		point(48.72, 41.38),
		point(47.03, 40.46),
		point(43.28, 41.63),
		point(40.88, 44.96),
		point(35.88, 44.00),
		point(32.72, 46.67),
		point(32.13, 50.00),
		point(33.47, 52.88),
		point(32.91, 54.71),
		point(30.38, 55.67),
		point(28.06, 54.71),
		point(25.66, 53.38),
		point(24.03, 54.21),
		point(22.78, 53.50),
		point(21.19, 56.54),
		point(18.25, 56.83),
		point(16.47, 55.33),
		point(18.31, 53.42),
		point(19.25, 51.54),
		point(19.38, 49.29),
		point(21.84, 44.83),
		point(22.34, 43.04),
		point(24.00, 43.04),
		point(25.31, 44.71),
		point(25.03, 45.83),
		point(26.38, 46.88),
		point(27.28, 45.67),
		point(26.94, 43.83),
		point(26.88, 41.58),
		point(28.31, 39.96),
		point(24.16, 35.54),
		point(13.625, 30),
		point(11.15625, 24.375),
		point(19.03125, 22),
	]));

	//goes around village
	addEntities(createRadroach([
		point(133.75, 6.38),
		point(131.81, 5.29),
		point(128.88, 5.42),
		point(128.69, 7),
		point(133.38, 8.13),
		point(129.44, 8.04),
		point(125.84, 9.96),
		point(124.91, 8.96),
		point(122.41, 10.83),
		point(119.44, 10.46),
		point(117, 10.25),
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
		point(120.56, 29.5),
		point(122.09, 27.58),
		point(124.81, 28.96),
		point(129.16, 28.17),
		point(133.72, 29.83),
		point(133.97, 26.46),
		point(135.84, 25.38),
		point(136.22, 23.29),
		point(136.91, 21.29),
		point(139.66, 21.21),
		point(147.72, 24.5),
		point(150.97, 21.46),
		point(145.16, 17.63),
		point(139.94, 19.17),
		point(136.41, 17),
		point(136.78, 14.25),
	]));

	//bottom right
	const woodenbridge = (x: number, y: number) => {
		const a = 1.334;
		const b = 0.125;
		add(entities.bridgeplanks(x, y - b));
		add(entities.bridgeplanks(x, y - b + a));
		add(entities.bridgeplanks(x, y - b + a * 2));
		add(entities.bridgeplanks(x, y - b + a * 3));
		add(entities.bridgeplanks(x, y - b + a * 4));
		add(entities.bridgeplanks(x, y - b + a * 5));
		add(entities.bridgeplanks(x, y - b + a * 6));
		add(entities.bridgeplanksbottom(x, y + 9.209));

		add(entities.bridgeperila(x - 0.3125, y + 0.0417));
		add(entities.bridgebottomleft(x - 0.375, y - 0.25));
		add(entities.bridgebottom(x - 0.3125, y + 8.917));
		add(entities.bridgebottomright(x - 0.0625, y - 0.25));

		add(entities.bridgeperila(x + 3.3125, y + 0.0417));
		add(entities.bridgebottomleft(x + 3.25, y - 0.25));
		add(entities.bridgebottom(x + 3.3125, y + 8.917));
		add(entities.bridgebottomright(x + 3.5625, y - 0.25));

		add(entities.bridge1hole3(x + 2.40625, y + 0.459));
		add(entities.bridge1hole1(x + 0.25, y + 1.792));
		add(entities.bridge1hole2(x + 1.125, y + 5.3));
		add(entities.bridge1hole4(x + 2.5625, y + 4.542));
		add(entities.bridge1hole4(x + 0.1875, y + 7.209));

		add(entities.collider2x3nofly(x - 1.21875, y - 0.25));
		add(entities.collider2x3nofly(x - 1.21875, y + 2.75));
		add(entities.collider2x3nofly(x - 1.21875, y + 5.75));
		add(entities.collider2x3nofly(x - 1.21875, y + 7));

		add(entities.collider2x3nofly(x + 2.5, y - 0.25));
		add(entities.collider2x3nofly(x + 2.5, y + 2.75));
		add(entities.collider2x3nofly(x + 2.5, y + 5.75));
		add(entities.collider2x3nofly(x + 2.5, y + 7));

	};
	woodenbridge(126.25, 126.375);
	house4(138.96875, 139, world, map);
	add(entities.boards1B(139.375, 139));
	add(entities.bench1(141.59375, 139.125));
	add(entities.largeLeafedBush2(143.875, 135.79));
	add(entities.largeLeafedBush1(143.5625, 136.75));
	add(entities.largeLeafedBush4(144.09375, 137.46));
	addEntities(entities.tree7(144.40625, 136.292, 0));
	addTree(157.46875, 119.5, 4);
	add(entities.cloverPatch3(153.9375, 122));
	add(entities.largeLeafedBush1(156.71875, 120.417));
	tent2blue(34.59375, 96.75, world, map);
	add(entities.bedrollopen (34.09375, 93.75));
	add(entities.bedroll(35.9375, 94.875));
	addWoodenFence(131, 140, 6, true);

//rivertown

	house3(86.90625, 142.917, 3, false, false, true, world, map);
	add(entities.triggerLadder(87.53125, 143)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior3');

	cargo(96.21875, 142.25, true, 1, false, 2);
	house6(96.21875, 143.34, world, map);
	house5(82.5, 154.375, world, map);
	add(entities.lanternOn(91.125, 143.5));
	add(entities.benchSeatBars(89.6875, 149.959));
	add(entities.benchSeatH(90.0625, 149.542));
	add(entities.benchBackH(89.5625, 152.417));
	add(entities.grave(72.4375, 153.625));

	add(entities.crate1A(98.656, 140.042));
	add(entities.crate1AHigh(98.469, 140.500));
	add(entities.crate2B(99.188, 140.708));
	add(entities.crateCover3Tall(98.469, 140.500));
	add(entities.crate1B(98.063, 141.042));


	add(entities.mmWallLeft(146.41, 15));
	add(entities.mmWallMiddle1(151.44, 15));
	add(entities.mmWallMiddle2(150.03125, 15));
	add(entities.mmWallDoorway(147.78125, 15));

	add(entities.mmPillar2(150.06, 15.125));
	add(entities.mmPillar3(147.44, 15.125));


	add(entities.collider4x4nofly(137.25, 11.209));
	add(entities.collider4x4nofly(139.90625, 11.209));

	add(entities.mmWallMiddle3(139.22, 15));
	add(entities.mmWallDoorway(140.63, 15));
	add(entities.mmWallLeft(137.84375, 15));
	add(entities.mmWallRight(142.88, 15));
	add(entities.mmWindow(138.75, 15));
	add(entities.mmWindowBroken(138.84375, 15));
	add(entities.mmDoor(148.28125, 15.042));
	add(entities.mmDoor(141.13, 15));
	add(entities.mmBoards1(140.97, 15));


	add(entities.mmRoofLeft(127.78125, 15.542));
	placeInRow(128.625, 15.542, 8, 0.75, entities.mmRoofMiddle, world, map);
	add(entities.mmRoofRight(134.625, 15.542));

	add(entities.mmRoofLeft(137.59375, 15.542));
	placeInRow(138.4375, 15.542, 6, 0.75, entities.mmRoofMiddle, world, map);
	add(entities.mmRoofRight(142.9375, 15.542));


	add(entities.collider4x4nofly(145.78125, 11.209));
	add(entities.collider4x4nofly(149.78125, 11.209));
	add(entities.collider4x4nofly(153.5625, 11.209));
	add(entities.collider4x4nofly(152.1875, 15));
	add(entities.collider2x3nofly(155.5625, 16));
	add(entities.collider2x2nofly(155.5625, 14));
	add(entities.mmRoofLeft(146.125, 15.542));
	placeInRow(146.96875, 15.542, 13, 0.75, entities.mmRoofMiddle, world, map);
	add(entities.mmRoofRight(156.71875, 15.542));


	add(entities.mmWallLeft(152.5625, 19.417));
	add(entities.mmWallMiddle1(153.9375, 19.417));
	add(entities.mmWallMiddle3(155.34375, 19.417));
	add(entities.mmWallRight(156.75, 19.417));
	add(entities.mmPillar3(152.03125, 18.875));
	add(entities.mmWindow(154.09375, 19.417));
	add(entities.mmBoards4(154.0625, 19.417));
	add(entities.mmWindowBroken(154.1875, 19.417));
	add(entities.mmShadow1(151.46875, 17.084));

	add(entities.mmRoofLeft(151.375, 19.959));
	placeInRow(152.21875, 19.959, 6, 0.75, entities.mmRoofMiddle, world, map);
	add(entities.mmRoofRight(156.71875, 19.959));

	add(entities.mmRoofLeft(152.875, 28.875));
	placeInRow(153.71875, 28.875, 4, 0.75, entities.mmRoofMiddle, world, map);
	add(entities.mmRoofRight(156.71875, 28.875));

	add(entities.collider4x1nofly(153.8125, 23.917));
	add(entities.collider4x4nofly(153.8125, 24.917));
	add(entities.collider4x4nofly(141.9375, 28.875));
	add(entities.collider2x4nofly(152.53125, 23.917));
	add(entities.collider2x2nofly(152.53125, 27));
	add(entities.collider4x4nofly(141.9375, 28.875));
	add(entities.collider4x4nofly(145.9375, 28.875));
	add(entities.collider4x4nofly(149.9375, 28.875));
	add(entities.collider4x4nofly(153.8125, 28.917));
	add(entities.mmRoofLeft(142.40625, 33.25));
	placeInRow(143.25, 33.25, 18, 0.75, entities.mmRoofMiddle, world, map);
	add(entities.mmRoofRight(156.71875, 33.25));
	add(entities.mmVines1(156.34375, 32.75));
	add(entities.mmVines2Tall(149.09375, 33));


	add(entities.mmWallLeft(142.65625, 32.71));
	add(entities.mmWallMiddle1(144.03125, 32.71));
	add(entities.mmWallMiddle2(145.4375, 32.71));
	add(entities.mmWallMiddle3(146.84375, 32.71));
	add(entities.mmWallMiddle2(148.25, 32.71));
	add(entities.mmWallMiddle1(149.65625, 32.71));
	add(entities.mmWallMiddle1(151.0625, 32.71));
	add(entities.mmWallMiddle3(152.46875, 32.71));
	add(entities.mmWallMiddle2(153.875, 32.71));
	add(entities.mmWallMiddle2(155.28125, 32.71));
	add(entities.mmWallRight(156.6875, 32.71));


	add(entities.mmWallLeft(118.96875, 22.25));
	add(entities.mmWallMiddle3(120.34375, 22.25));
	add(entities.mmWallMiddle1(121.75, 22.25));
	add(entities.mmWallMiddle2(123.15625, 22.25));
	add(entities.mmWallRight(124.5625, 22.25));
	add(entities.mmRoofLeft(118.75, 22.792));
	placeInRow(119.59375, 22.792, 8, 0.75, entities.mmRoofMiddle, world, map);
	add(entities.mmRoofRight(125.59375, 22.792));
	add(entities.mmWindow(122.6875, 22.25));
	add(entities.mmWindowBroken(122.78125, 22.25));
	add(entities.mmBoards4(122.625, 22.25));
	add(entities.mmPillar1(125.46875, 21.75));
	add(entities.mmPillar1(125.46875, 19));
	add(entities.collider4x4nofly(118.40625, 18.5));
	add(entities.collider4x4nofly(121.375, 18.5));
	add(entities.mmShadow2(124.90625, 19.917));

	add(entities.mmInbox2(142.84375, 15.375));
	add(entities.mmInbox2(149.375, 27.17));
	add(entities.mmInbox1(146.90625, 15.84));
	add(entities.mmInbox1(126.28125, 22.375));

	add(entities.lanternOn(130.1875, 15.5));


	//removed by water
	//add(entities.largeLeafedBush2(91.53, 151.42));
	//add(entities.largeLeafedBush1(90.81, 150.75));
	//add(entities.largeLeafedBush4(90.69, 151.54));
	//add(entities.bench1(93.59, 146.33));
	//addEntities(entities.pine3(110.25, 140.25, 0));
	//addEntities(entities.pine(108.13, 137.92, 0));
	//addEntities(entities.pine(105.13, 139.50, 0));
	//add(entities.cloverPatch4(103.41, 137.33));
	//addEntities(entities.tree5(139.13, 138.50, 0));
	//add(entities.tree3(137.00, 138.08));
	//addWoodenFence(136, 140, 6);
	//add(entities.largeLeafedBush4(158.34, 113.71));
	//addStoneWall(93, 141.5, 3);
	//addStoneWall(101, 141.5, 3);
	//addStoneWall(90, 146, 3);
	//addStoneWall(103, 146.5, 3);
	//add(entities.largeLeafedBush2(99.44, 153.25));
	//add(entities.largeLeafedBush1(99.03, 153.96));
	//add(entities.largeLeafedBush3(99.72, 154.13));
	//addWoodenFence(131, 130, 3, false);
	//addWoodenFence(125, 132, 4, false);
	//addTree(148.13, 125.67, 2, isHalloween, isHalloween);
	//addEntities(entities.tree4(145.31, 120.25, 1));
	//addEntities(entities.tree5(150.25, 115.92, 1));
	//add(entities.treeStump1(141.53, 117.29));
	//add(entities.boxLanterns(142.59, 118.54)).interact = giveLantern;
	//add(entities.lanternOn(141.50, 118.25));
	//add(entities.lanternOn(138.25, 116.63));
	//add(entities.lanternOn(145.63, 121.33));
	//add(entities.lanternOn(135.78, 122.00));
	//add(entities.lanternOn(137.78, 124.17));
	//add(entities.lanternOn(138.53, 120.54));
	//add(entities.lanternOn(143.44, 119.04));
	//add(entities.largeLeafedBush4(145.72, 120.67));

	add(entities.tombstone3(144.5, 100.5));
	add(entities.tombstone2(147, 100.5));
	add(entities.tombstone5(149.5, 100.5));
	add(entities.tombstone1(144.5, 105.75));
	add(entities.tombstone4(147, 105.5));
	add(entities.tombstone3(149.5, 105.5));


	caveElevator(75.6875, 24.75, false, world, map);
	add(entities.caveEDoor(78.59375, 28.375));
	add(entities.collider3x1(75, 26));
	add(entities.collider1x1(78, 26));

	function addCart(x: number, y: number) {
		lockTiles(map, x, y - 1, 2, 2);
		add(entities.cartBodyBuriedAutumn(x, y));
	}
	function addGoo(x: number, y: number) {
		lockTiles(map, x, y + 1, 1, 1);
		add(entities.deadGoo(x, y));
	}
	addCart(74.9375, 104.75);
	addGoo(76.6875, 103.625);
	addCart(121, 72.75);
	add(entities.cartWheel(121.75, 72.917));

	add(entities.cartBody(122.71875, 36.625));
	add(entities.cartBodyBack(122.71875, 36));
	add(entities.cartCover1(122.71875, 36.625));
	add(entities.crate1A(123.21875, 35.625));

	add(entities.cartBody(83.59375, 155.25));
	add(entities.cartBodyBack(83.59375, 154.625));
	add(entities.cartCover2(83.59375, 155.25));

	antennae(113.25, 78.125, false, false, world, map);
	antennae(115.25, 78.125, false, true, world, map);

	antennae(3.125, 103.625, true, false, world, map);
	add(entities.crateEnclave(2.5, 104.375));
	add(entities.crateEnclaveTall(2.5, 104.375));
	add(entities.crateEnclave(2.71875, 105.25));
	add(entities.rock(5.1875, 102));
	add(entities.radio1tall(5.09375, 102.0417));
	add(entities.ammobox2(4.8125, 106.5));

	
	add(entities.cage1(100.125, 43.5));
	//add(entities.skull1left(100.09375, 43.875));
	add(entities.skull4(103.875, 46.5));
	//add(entities.cruxi2(102.34375, 45.375));
	//add(entities.bloodfloortriangle(98.5125, 45.625));
	add(entities.cageBroken1(101.28125, 44.75));
	add(entities.cageBroken2(99.46875, 46));
	//add(entities.whiskey1(100.78125, 44.5));
	//add(entities.vodka1(102.0625, 45.5));

	//addEntities(createNpcKILL([
	//	point(98.3, 46),
	//	point(102.2, 46.5),
	//	point(99.85, 49.2),
	//]));
	add(entities.deadHanged1(97.09375, 45));
	add(entities.deadHangedShadow(97.09375, 44.459));
	add(entities.deadHangedBlood(97.09375, 45));
	add(createSignWithText(97.5625, 39.5, 'Hanged pony', `Word "RAIDER" is written on the chest of the pony, \npossibly with their own blood.`, entities.deadHangedInteract));
	add(entities.shells7(99.0625, 46.375));
	add(entities.combatKnifeBlood(104.125, 46.875));

		add(entities.deadChar1(7.6875, 32.75));

	const apples = [entities.apple, entities.apple2, entities.apple, entities.apple2, entities.appleGreen, entities.appleGreen2];
	const otherFruits = [entities.orange, entities.orange2, entities.pear, entities.banana];
	const guns = [entities.flaregun, entities.blowtorch];
	const sticks = [entities.stick1empty, entities.stick2empty];

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));
	ctrls.push(new ctrl.LightController(world, map));
	ctrls.push(new ctrl.CloudController(world, map, 5));
	ctrls.push(new ctrl.CollectableController(world, map, apples, 3, pickEntity, checkNotCollecting));
	ctrls.push(new ctrl.CollectableController(world, map, otherFruits, 1, pickEntity, checkNotCollecting));
	ctrls.push(new ctrl.CollectableController(world, map, guns, 3, pickEntity, checkNotCollecting));
	ctrls.push(new ctrl.CollectableController(world, map, sticks, 8, pickEntity, checkNotCollecting));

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
		world, map, [entities.cap], 5, pickCap, checkNotCollecting, 1, undefined, undefined, 0.1));

	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(135.65625, 29.125, 5.84375, 2.5),
		count: 25,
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

	updateMainMapSeason(world, map, world.season, world.holiday);

	map.controllers.push(new FlyingCritterController(world, map, entities.spritebot, 2, 10, () => true, true));
//	if (!DEVELOPMENT || DEVELOPMENT) {
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.bat, 2, 20, () => isNightTime(world.time)));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.firefly, 1, 40, () => world.season !== Season.Winter && isNightTime(world.time)));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.spritebot, 1.5, 3, () => world.season !== Season.Winter ));
	//}

	if (BETA) {
		ctrls.push(new ctrl.WallController(world, map));
	}

	function spawnTestGhoul(points: Point[]) {
		if (DEVELOPMENT) {
			points.forEach(p => add(entities.spawnPole(p.x, p.y)));
		}
		let trigger: ServerEntity | undefined;
		let lastPoint: Point | undefined;
		const removeTrigger = () => {
			if (trigger) {
				world.removeEntity(trigger, map);
				trigger = undefined;
			}
		};
	
		const createRandomTriger = () => {
		removeTrigger();
		lastPoint = sample([...points.filter(p => p !== lastPoint)])!;
		trigger = add(entities.trigger2x2(lastPoint.x, lastPoint.y));
		trigger.trigger = (_, client) => {
			removeTrigger();
			let x = client.pony.x;
			let ghoul: ServerEntity;
			if (!hasFlag(client.pony.state, EntityState.FacingRight)) {
				ghoul = add(entities.halloweenGhoul(x + 3, client.pony.y)); // replace this with flipped
			} else {
				ghoul = add(entities.halloweenGhoulFlipped(x - 3, client.pony.y));
			}
			// it should use ghoul.serverUpdate but function is never called this works.
			setTimeout(() => {
				world.removeEntity(ghoul, map);
				setTimeout(() => {
					createRandomTriger();
				}, random(MINUTE * 40, MINUTE * 70));
			}, SECOND * 1.75);
		};
	};
	createRandomTriger();

}
spawnTestGhoul([
	point(141.96875, 102.75),
	point(135.15625, 141.75),
	point(149, 110),
	point(89.1875, 98),
	point(90.53125, 123),
	point(61, 104),
	point(15, 107),
	point(20, 139),
	point(45, 108.5),
	point(85.1875, 134),
	point(147.4375, 86),
	point(137.03125, 41),
	point(132, 7),
	point(61.84375, 9.75),
	point(15.59375, 16.75),
]);

	return map;
}
