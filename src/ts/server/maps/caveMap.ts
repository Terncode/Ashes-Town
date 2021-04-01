import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity, IClient, NPC } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createBloatSprite } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, Holiday, ServerFlags, WallType, Season, EntityFlags, Trade, TradeData, TradeType, EntityState, LeaveReason, MessageType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import { LightController, FlyingCritterController, UpdateController } from '../controllers';
import * as entities from '../../common/entities';
import { WallController } from '../controllers/wallController';
import { /*createBoxOfLanterns, */createCoolDownGive } from '../controllerUtils';
//import { holdItem } from '../playerUtils';
import { hasFlag, point } from '../../common/utils';
import { setEntityAnimation, setEntityName } from '../entityUtils';
import { animatedskeletonAnimation, ParticleRadiationAnimation } from '../../common/entities';
import { random } from 'lodash';
import { caveElevator } from '../mapBuildings';
import { SECOND, MINUTE } from '../../common/constants';
import { spawnGhoul } from '../serverUtils';
import { updateAccountState } from '../accountUtils';
import { encryptInfo } from '../characterUtils';
import { saySystem } from '../chat';
import { toys, hasToyUnlocked, unlockToy, killPlayer } from '../playerUtils';
import { createTrade } from '../trade';
import { setPonyState } from '../../common/entityUtils';
import { createSpeechDialogue } from '../dialogues';
//import { definedLocalization } from '../../client/gameUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'cave2.json'), 'utf8'));

function addSeasonalObjects(world: World, map: ServerMap, holiday: Holiday) {
	const isHalloween = holiday === Holiday.Halloween;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	//animatedskeleton
	const addanimatedskeleton = (x: number, y: number) => {
		const entity = add(entities.halo_animatedskeleton(x, y));
		let lieDelay = 600;
		let turnDelay = 2;
		let shouldTurn = 1;
		let lieDown = 5;
		let lying = true;


		entity.serverUpdate = delta => {
			lieDelay -= delta;
			turnDelay -= delta;
			lieDown -= delta;

			if (lieDelay <= 0) {
				lying = false;
				setEntityAnimation(entity, animatedskeletonAnimation.Wake);
				turnDelay = 2;
				lieDelay = random(600, 900, true);
				shouldTurn = random(0, 1, true);
				lieDown = 5;
			} else if (lieDown <= 0) {
				lying = true;
				setEntityAnimation(entity, animatedskeletonAnimation.Lie);
			}

			if (lying === false) {
				if (turnDelay <= 0 && shouldTurn <= 0.5) {
					setEntityAnimation(entity, animatedskeletonAnimation.Turn);
					shouldTurn = 1;
				}
			}
		};
	};

	if (isHalloween) {
		add(entities.deadPony(13.6875, 3.33333333333333));
		add(entities.bloodwall4(11.75, 3.29166666666667));
		add(entities.bloodfloor2(11.5, 3.16666666666667));
		add(entities.bloodfloor3(12.53125, 3.25));

		addanimatedskeleton(20.438, 10.417);
		add(entities.skeleton1Right(18.125, 11.583));
		add(entities.skull3(21.500, 14.750));
		add(entities.skull4(22.188, 10.542));
		add(entities.skull1left(17.688, 15.125));
		add(entities.bloodfloor2(17.938, 14.000));
		add(entities.bloodfloor2(20.406, 11.958));
		add(entities.bloodfloor3(17.813, 11.458));
		add(entities.bloodwall1(18.750, 10.34));
		add(entities.bloodwall2(19, 10.125));
		add(entities.bloodwall4(21.844, 10.34));
		add(entities.posterPinkieTall(20.6875, 10.17));
		add(entities.bloodPoster(20.25, 10.17));
		add(entities.jackoStable1(38.40625, 25.5));
	} else {
		add(entities.posterPinkie(22, 19.5));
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

export function updateCaveMapSeason(world: World, map: ServerMap, _season: Season,  holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, holiday);
}

export function createCaveMap(world: World): ServerMap {
	const map = createServerMap('cave', MapType.Cave, 7, 7, TileType.None, MapUsage.Public);

	map.spawnArea = rect(34.0625, 25.75, 2, 0.5);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableEntrance', rect(9, 8, 4, 2));

	// for (let y = 0; y < map.height; y++) {
	// 	for (let x = 0; x < map.width; x++) {
	// 		const tile = getTile(map, x, y);
	// 		if (tile === TileType.Dirt) {
	// 			setTile(map, x, y, TileType.None);
	// 		} else if (tile === TileType.Grass) {
	// 			setTile(map, x, y, TileType.Dirt);
	// 		}
	// 	}
	// }

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	const caveDecals = [entities.caveDecal1, entities.caveDecal3, entities.caveDecal2];

	function cracksS(x: number, y: number) {
		const code = (Math.random() * 1000) % 4;
		const index1 = code & 0b11;
		const index2 = (code >> 2) & 0b11;
		const index3 = (code >> 4) & 0b11;
		index1 && index1 !== 3 && add(caveDecals[index1 - 1](x + 0.5, y - 1)); // no decal 2 here
		index2 && add(caveDecals[index2 - 1](x + 0.5, y));
		index3 && add(caveDecals[index3 - 1](x + 0.5, y + 1));
	}

	function cracksSLeft(x: number, y: number) {
		const code = (Math.random() * 1000) % 2;
		(code & 0b01) && add(entities.caveDecalL(x + 0.5, y - 1));
		(code & 0b10) && add(entities.caveDecalL(x + 0.5, y));
	}

	function cracksSRight(x: number, y: number) {
		const code = (Math.random() * 1000) % 1;
		(code & 0b01) && add(entities.caveDecalR(x + 0.5, y - 1));
		(code & 0b10) && add(entities.caveDecalR(x + 0.5, y));
	}

	function caveSW(x: number, y: number) {
		add(entities.caveSW(x + 0.5, y - 2));
		cracksSLeft(x, y);
	}

	function caveSE(x: number, y: number) {
		add(entities.caveSE(x + 0.5, y - 2));
		cracksSRight(x, y);
	}

	function caveS(x: number, y: number) {
		add(entities.caveS2(x + 0.5, y - 1));
		cracksS(x, y);
	}

	function caveSStart(x: number, y: number) {
		add(entities.caveS1(x + 0.5, y - 1));
		cracksS(x, y);
	}

	function caveSEnd(x: number, y: number) {
		add(entities.caveS3(x + 0.5, y - 1));
		cracksS(x, y);
	}

	function caveS1(x: number, y: number) {
		add(entities.caveSb(x + 0.5, y - 1));
		cracksS(x, y);
	}

	function caveN(x: number, y: number) {
		add(entities.caveTopN(x + 0.5, y));
	}

	function caveNE(x: number, y: number) {
		add(entities.caveTopNE(x + 0.5, y));
	}

	function caveNW(x: number, y: number) {
		add(entities.caveTopNW(x + 0.5, y));
	}

	function caveRightWithTrimNoEdge(x: number, y: number, h: number) {
		caveRight(x, y, h);
		caveTrimRight(x + 1, y, h, false);
	}

	function caveLeftWithTrimNoEdge(x: number, y: number, h: number) {
		caveLeft(x, y, h);
		caveTrimLeft(x, y, h, false);
	}

	function caveRightWithTrim(x: number, y: number, h: number) {
		caveRight(x, y - 3, h - 3);
		caveTrimRight(x + 1, y, h);
	}

	function caveLeftWithTrim(x: number, y: number, h: number) {
		caveLeft(x, y - 3, h - 3);
		caveTrimLeft(x, y, h);
	}

	function caveLeft(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.caveTopW(x + 0.5, y - i));
		}
	}

	function caveRight(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.caveTopE(x + 0.5, y - i));
		}
	}

	function caveTrimLeft(x: number, y: number, h: number, botTrim = true) {
		if (botTrim) {
			add(entities.caveBotTrimLeft(x - 0.5, y));
		} else {
			add(entities.caveMidTrimLeft(x - 0.5, y));
		}

		for (let i = 0; i < (h - 2); i++) {
			add(entities.caveMidTrimLeft(x - 0.5, y - 1 - i));
		}

		if (h > 1) {
			add(entities.caveTopTrimLeft(x - 0.5, y - h + 1));
		}
	}

	function caveTrimRight(x: number, y: number, h: number, botTrim = true) {
		if (botTrim) {
			add(entities.caveBotTrimRight(x + 0.5, y));
		} else {
			add(entities.caveMidTrimRight(x + 0.5, y));
		}

		for (let i = 0; i < (h - 2); i++) {
			add(entities.caveMidTrimRight(x + 0.5, y - 1 - i));
		}

		if (h > 1) {
			add(entities.caveTopTrimRight(x + 0.5, y - h + 1));
		}
	}

	function caveSSection(x: number, y: number, w: number) {
		caveSStart(x, y);

		for (let i = 1; i < (w - 1); i++) {
			caveS(x + i, y);
		}

		caveSEnd(x + w - 1, y);
	}

	function caveSESection(x: number, y: number, w: number) {
		for (let i = 0; i < w; i++) {
			caveSE(x + i, y - i);
		}
	}

	function caveSWSection(x: number, y: number, w: number) {
		for (let i = 0; i < w; i++) {
			caveSW(x + i, y + i);
		}
	}

	//neon
	add(entities.neon1(11.25, 4));

	// large crypt
	//caveS1(6, 1);
	//caveRightWithTrim(5, 3, 4);
	caveSESection(6, 7, 2);
	caveRightWithTrimNoEdge(5, 10, 5);
	caveRightWithTrimNoEdge(7, 2, 2);
	caveSE(8, 4);

	caveLeftWithTrimNoEdge(16, 10, 9);
	caveRightWithTrim(7, 6, 4);
	caveSW(15, 4);
	//caveNE(4, 9);
	//caveNE(5, 10);
	caveNE(6, 11);
	caveN(7, 12);
	caveNE(8, 12);
	caveNE(9, 13);
	caveRightWithTrim(9, 19, 6);
	caveSE(9, 19);
	caveSSection(7, 19, 2);
	caveSE(6, 20);
	caveRightWithTrim(5, 22, 4);
	caveSESection(4, 23, 2);
	caveRightWithTrimNoEdge(3, 27, 6);
	caveNE(4, 28);
	caveRightWithTrimNoEdge(4, 31, 3);
	caveNE(5, 32);
	caveN(6, 33);
	caveNW(7, 32);
	caveN(8, 32);
	caveN(9, 32);
	caveN(10, 32);
	caveNW(11, 31);
	caveNW(12, 30);
	caveLeftWithTrimNoEdge(13, 29, 2);
	caveNW(13, 27);
	caveNW(14, 26);
	caveLeftWithTrimNoEdge(15, 25, 1);
	caveNW(15, 24);
	caveN(16, 24);
	caveN(17, 24);
	caveNE(18, 24);
	caveNE(19, 25);
	caveN(20, 26);
	caveNE(21, 26);
	caveN(22, 27);
	caveNE(23, 27);
	caveNE(24, 28);
	caveNE(25, 29);
	caveNE(26, 30);
	caveRightWithTrimNoEdge(26, 31, 1);
	caveNE(27, 32);
	caveNE(28, 33);
	caveRightWithTrim(28, 38, 5);
	caveSE(28, 38);
	caveS1(27, 38);
	caveSW(26, 38);
	caveLeftWithTrim(26, 38, 4);
	caveSW(25, 36);
	caveSSection(23, 35, 2);
	caveSE(22, 36);
	caveRightWithTrimNoEdge(21, 37, 3);
	caveNE(22, 38);
	caveRightWithTrim(22, 41, 3);
	caveSE(22, 41);
	caveSW(21, 41);
	caveLeftWithTrim(21, 41, 4);
	caveSWSection(18, 37, 3);
	caveS1(17, 36);
	caveSE(16, 37);
	caveRightWithTrim(15, 39, 4);
	caveS1(15, 38);
	caveSWSection(13, 37, 2);
	caveS1(12, 36);
	caveSESection(10, 38, 2);
	caveRightWithTrimNoEdge(9, 39, 3);
	caveNE(10, 40);
	caveRightWithTrim(10, 44, 4);
	caveSE(10, 44);
	caveSSection(5, 44, 2);
	caveSE(7, 44);
	caveSW(8, 44);
	caveS1(9, 44);
	caveSE(4, 45);
	caveRightWithTrimNoEdge(3, 46, 3);
	caveNE(4, 47);
	caveN(5, 48);
	caveN(6, 48);
	caveN(7, 48);
	caveN(8, 48);
	caveN(9, 48);
	caveN(10, 48);
	caveNE(11, 48);
	caveN(12, 49);
	caveNE(13, 49);
	caveRightWithTrimNoEdge(13, 50, 1);
	caveNE(14, 51);
	caveN(15, 52);
	caveNW(16, 51);
	caveN(17, 51);
	caveNW(18, 50);
	caveNW(19, 49);
	caveNW(20, 48);
	caveLeftWithTrimNoEdge(21, 47, 2);
	caveNW(21, 45);
	caveN(22, 45);
	caveNE(23, 45);
	caveRightWithTrimNoEdge(23, 47, 2);
	caveNE(24, 48);
	caveRightWithTrimNoEdge(24, 49, 1);
	caveNE(25, 50);
	caveNE(26, 51);
	caveN(27, 52);
	caveN(28, 52);
	// entrance to caves
	caveNW(29, 51);
	caveNW(30, 50);
	caveN(31, 50);
	caveN(32, 50);
	caveNW(33, 49);
	caveLeftWithTrimNoEdge(34, 48, 1);
	caveNW(34, 47);
	caveLeftWithTrimNoEdge(35, 46, 3);
	caveNW(35, 43);
	caveN(36, 43);
	caveN(37, 43);
	caveNW(38, 42);
	caveN(39, 42);
	caveN(40, 42);
	caveN(41, 42);
	caveN(42, 42);
	caveNE(43, 42);
	caveN(44, 43);
	caveNE(45, 43);
	caveN(46, 44);
	caveNW(47, 43);
	caveN(48, 43);
	caveNW(49, 42);
	caveN(50, 42);
	caveNW(51, 41);
	caveNW(52, 40);
	caveLeftWithTrimNoEdge(53, 39, 1);
	caveNW(53, 38);
	caveLeftWithTrimNoEdge(54, 37, 4);
	caveSW(53, 35);
	caveLeftWithTrim(53, 35, 4);
	caveSW(52, 33);
	caveLeftWithTrim(52, 33, 5);
	caveSWSection(50, 29, 2);
	caveS1(49, 28);
	caveSW(48, 28);
	caveS1(47, 27);
	caveSESection(45, 29, 2);
	caveS1(44, 29);
	caveRightWithTrim(43, 31, 4);
	caveSESection(42, 32, 2);
	caveRightWithTrim(41, 35, 5);
	caveSE(41, 35);
	caveRightWithTrim(40, 37, 4);
	caveSE(40, 37);
	caveSSection(37, 37, 3);
	caveSE(36, 38);
	caveSSection(33, 38, 3);
	caveSW(32, 38);
	caveLeftWithTrim(32, 38, 4);
	// small crypt

	// large crypt
	caveLeftWithTrim(13, 18, 4);
	caveSW(13, 18);
	caveLeftWithTrim(14, 20, 4);
	caveSW(14, 20);
	caveSESection(15, 20, 2);
	caveS1(17, 18);
	caveSW(18, 19);
	caveS1(19, 19);
	caveSW(20, 20);
	caveSSection(21, 20, 2);
	caveSESection(23, 20, 3);
	caveRightWithTrim(25, 18, 4);
	caveSE(26, 16);
	caveRightWithTrim(26, 16, 4);
	caveNE(26, 12);
	caveRightWithTrimNoEdge(25, 11, 2);
	caveNE(25, 9);
	caveRightWithTrimNoEdge(24, 8, 4);
	caveSE(25, 6);
	caveRightWithTrim(25, 6, 4);
	caveSESection(26, 4, 2);
	caveS1(28, 2);
	caveSE(29, 2);
	caveSSection(30, 1, 4);
	caveSW(34, 2);
	caveS1(35, 2);
	caveSW(36, 3);
	caveLeftWithTrim(37, 5, 4);
	caveSW(37, 5);
	caveLeftWithTrim(38, 7, 4);
	caveSWSection(38, 7, 3);
	caveS1(41, 9);
	caveSESection(42, 9, 2);
	caveS1(44, 7);
	caveSE(45, 7);
	caveSSection(46, 6, 2);
	caveSW(48, 7);
	caveS1(49, 7);
	caveSW(50, 8);
	caveS1(51, 8);
	caveSW(52, 9);
	caveLeftWithTrim(53, 11, 4);
	caveSW(53, 11);
	caveLeftWithTrimNoEdge(54, 15, 6);
	caveNW(53, 16);
	caveLeftWithTrimNoEdge(53, 18, 2);
	caveNW(52, 19);
	caveNW(51, 20);
	caveNW(50, 21);
	caveN(49, 22);
	caveNW(48, 22);
	caveN(47, 23);
	caveNE(46, 22);
	caveN(45, 22);
	caveNE(44, 21);
	caveNE(43, 20);
	caveRightWithTrimNoEdge(42, 19, 1);
	caveNE(42, 18);
	caveN(41, 18);
	caveN(40, 18);
	caveNE(39, 17);
	caveRightWithTrimNoEdge(38, 16, 1);
	caveNE(38, 15);
	caveN(37, 15);
	caveNE(36, 14);
	caveN(35, 14);
	caveNW(34, 14);
	caveNW(33, 15);
	caveN(32, 16);
	caveNW(31, 16);
	caveN(30, 17);
	caveNW(29, 17);
	caveLeftWithTrimNoEdge(29, 18, 1);
	caveNW(28, 19);
	caveLeftWithTrim(28, 23, 4);
	///qqqqq
	caveSW(28, 23);

	caveLeftWithTrim(30, 31, 4);

	caveSW(31, 32);
	caveLeftWithTrimNoEdge(32, 34, 4);

	caveS1(29, 23);

	add(entities.mineRailsVEnd(30.09375, 33.959));
	add(entities.mineRailsVEnd(30.875, 33.959));

	caveSWSection(30, 31, 2);

//	const toyTraderMessage = definedLocalization.define({
//		default: 'Ya tired of collecting gifts?',
//		ru: 'Не надоело носиться за подарками?'
//	});
	const createToyTrader = (x: number, y: number) => {
		const traderMethods = createTrade(x, y);
		const msg = 'Ya tired of collecting gifts?';
		traderMethods.trader.message = msg;
	
		const trades: Trade[] = traderMethods.trader.trades = [
			{ type: TradeType.Toy, id: 'hat0', buyPrice: 0, name: 'Hearth\'s Warming hat (red)'},
			{ type: TradeType.Toy, id: 'hat1', buyPrice: 0, name: 'Hearth\'s Warming hat (green)'},
			{ type: TradeType.Toy, id: 'hat2', buyPrice: 0, name: 'Hearth\'s Warming hat (blue)'},
			{ type: TradeType.Toy, id: 'hat3', buyPrice: 0, name: 'Hearth\'s Warming hat (pink)' },
	
			// snowpony
			{ type: TradeType.Toy, id: 'snow_pony0',  buyPrice: 0, name: 'Snowpony' },
			{ type: TradeType.Toy, id: 'snow_pony1', buyPrice:  0, name: 'Snowpony (clothes)' }, // clothes
			{ type: TradeType.Toy, id: 'snow_pony3', buyPrice:  0, name: 'Snowpony (evil)' }, // evil
			// gift
			{ type: TradeType.Toy, id: 'stable_gift0', buyPrice: 0, name: 'Gift ' },
			{ type: TradeType.Toy, id: 'stable_gift1', buyPrice: 0, name: 'Gift' },
			{ type: TradeType.Toy, id: 'stable_gift2', buyPrice: 0, name: 'Gift' },
			{ type: TradeType.Toy, id: 'stable_gift3', buyPrice: 0, name: 'Gift' },
			{ type: TradeType.Toy, id: 'stable_gift4', buyPrice: 0, name: 'Gift (Stable-Tec)' },
	
			// hanging thing
			{ type: TradeType.Toy, id: 'bell',      buyPrice: 0, name: 'Bell' },
			{ type: TradeType.Toy, id: 'mistletoe', buyPrice: 0, name: 'Mistletoe' },
			{ type: TradeType.Toy, id: 'cookie',    buyPrice: 0, name: 'Cookie' },
			{ type: TradeType.Toy, id: 'spider',    buyPrice: 0, name: 'Spider' },
	
			{ type: TradeType.Toy, id: 'teddy0', buyPrice: 0, name: 'Teddy (brown)' },
			{ type: TradeType.Toy, id: 'teddy1', buyPrice: 0, name: 'Teddy (brown, angel)' },
			{ type: TradeType.Toy, id: 'teddy2', buyPrice: 0, name: 'Teddy (black)' },
			{ type: TradeType.Toy, id: 'teddy3', buyPrice: 0, name: 'Teddy (black, angel)' },
			{ type: TradeType.Toy, id: 'teddy4', buyPrice: 0, name: 'Teddy (brown, clothes)' },
			{ type: TradeType.Toy, id: 'teddy5', buyPrice: 0, name: 'Teddy (black, clothes)' },
			{ type: TradeType.Toy, id: 'teddy6', buyPrice: 0, name: 'Teddy (white, clothes)' },
	
			{ type: TradeType.Toy, id: 'xmas_tree0', buyPrice: 0, name: 'Hearth\'s Warming tree' },
			{ type: TradeType.Toy, id: 'xmas_tree1', buyPrice: 0, name: 'Hearth\'s Warming tree' },
	
			{ type: TradeType.Toy, id: 'deer0', buyPrice: 0, name: 'Deer' },
			{ type: TradeType.Toy, id: 'deer1', buyPrice: 0, name: 'Deer (clothes)' },
	
			{ type: TradeType.Toy, id: 'candy_horns0', buyPrice: 0, name: 'Candy cane' },
			{ type: TradeType.Toy, id: 'candy_horns1', buyPrice: 0, name: 'Candy canes' },
			{ type: TradeType.Toy, id: 'candy_horns2', buyPrice: 0, name: 'Candy canes' },
	
			{ type: TradeType.Toy, id: 'start', buyPrice: 0, name: 'Star' },
	
			{ type: TradeType.Toy, id: 'halo', buyPrice: 0, name: 'Halo' },
	
			{ type: TradeType.Toy, id: 'kepler0', buyPrice: 0, name: 'Stable Kitty' },
			{ type: TradeType.Toy, id: 'kepler1', buyPrice: 0, name: 'Stable Kitty (Nightmare Night)' },
			{ type: TradeType.Toy, id: 'kepler2', buyPrice: 0, name: 'Stable Kitty (Hearth\'s Warming)' },
	
			{ type: TradeType.Toy, id: 'cap',      buyPrice: 0, name: 'Cap' },
			{ type: TradeType.Toy, id: 'landmine', buyPrice: 0, name: 'Landmine' },
			{ type: TradeType.Toy, id: 'grenade',  buyPrice: 0, name: 'Grenade' },
			{ type: TradeType.Toy, id: 'raven',    buyPrice: 0, name: 'Raven' },
		];
		if (trades.length !== toys.length) {
			throw new Error('Incorrectly specified toys');
		}
	
		// auto generate prices
		const priceMultiplayer = 12;
		const basePrice = 2;
		const highestMultiplier = [...toys].sort((a, b) => a.multiplier < b.multiplier ? 1 : -1)[0].multiplier;
		for (let i = 0; i < trades.length; i++) {
			if (toys[i]) {
				const m = highestMultiplier - toys[i].multiplier;
				trades[i].buyPrice = Math.round((m * priceMultiplayer) + basePrice);
			}
		}
	
		// set types
		for (let i = 0; i < trades.length; i++) {
			if (toys[i]) {
				trades[i].entity = toys[i].type;
			}
		}
		// prefix toys with their id numbers
		for (let i = 0; i < trades.length; i++) {
			if (trades[i].name) {
				trades[i].name = `${i + 1}: ${trades[i].name}`;
			}
		}
	
		const interactMethod = (client: IClient) => {
			const collectedToys = client.account.state && client.account.state.toys;
			const filteredToys = trades.filter((_, i) => !hasToyUnlocked(toys[i].type, collectedToys));
	
			if (!filteredToys.length) {
				return saySystem(client, `You have unlocked all the toys!`);
			}
	
			const tradeData: TradeData = {
				id: traderMethods.trader.id,
				trades: filteredToys,
			};
			tradeData.message = msg;
			client.openTradeInterface(tradeData);
		};
	
		traderMethods.trader.onTrade = (event) => {
			if (event.sell)
				return;
			const client = event.client;
			const collectedToys = client.account.state && client.account.state.toys;
			const index = trades.indexOf(event.trade) + 1;
			client.openTradeInterface(undefined);
			if (hasToyUnlocked(index, collectedToys)) {
				event.preventDefault();
				saySystem(client, `You already have this toy unlocked`);
				interactMethod(client);
				return;
			} else {
				updateAccountState(client.account, state => {
					state.toys = unlockToy(index, state.toys);
				});
				saySystem(client, `Bought ${event.trade.name || ''}`);
				interactMethod(client);
			}
		};
	
		const entities = createTradeNpc(x, y,
			'Ping-Pong', 'IBPXqeMApf9wZc2novU3meSYV7UAZt9WSW6hQ5DohNf////+4mhXRm2dOI/25m9PO2UnLV66h8fLacuTAJKhEAACGEApIAJ+AAYABulIMkchCDlhgSEGOaFApjhpDAISpbAjBQa58IVAg9MIPQxQCIve+IAYDY2UgAEIJJvA',
				interactMethod
			);
	
		entities.forEach(e => add(e));

		const npc = entities[0] as NPC;
		npc.state = setPonyState(npc.state, EntityState.PonySitting);

		const dialogue = createSpeechDialogue({
			speech: [
				[
					{message: 'muny', type: MessageType.NPC, rare: 75},
				],
				[
					{message: 'heh', type: MessageType.NPC, rare: 100},
				],
				[
					{ message: 'You don\'t have to buy all forty, you know.', type: MessageType.NPC},
					{ message: 'Oh no, did I say forty?', type: MessageType.Thinking},
					{ message: 'You can\'t get forty because there is no forty.', type: MessageType.NPC},
					{ message: 'I assure you.', type: MessageType.NPC},
				],
				[
					{ message: 'The raven and the kittens are the most wanted ones.', type: MessageType.NPC},
				],
				[
					{ message: 'The landmine and the grenade are just props. You can\'t "use" them.', type: MessageType.NPC},
					{ message: 'They used to work in the pastbut I pulled out all the explosives.', type: MessageType.NPC},
					{ message: 'I mean, I may have forgotten to do so once...', type: MessageType.NPC},
					{ message: 'Or twice... or...', type: MessageType.NPC},
				],
				[
					{ message: 'Once I had a dream about a pink pony with a puffy mane.', type: MessageType.NPC},
					{ message: 'She said that you can say "slash toy number" outloud.', type: MessageType.NPC},
					{ message: 'Don\'t ask me, I dunno what that means.', type: MessageType.NPC},
				],
				[
					{ message: 'No refunds.', type: MessageType.NPC},
				],
				[
					{ message: 'ACCESS DENIED', type: MessageType.Supporter1},
					{ message: 'That\'s what that hall door says.', type: MessageType.NPC},
					{ message: 'Did I do good parodying it? 😵', type: MessageType.NPC},
				],
			],
			entity: npc,
			maxTime: 45, // seconds
			minTime: 20, //
		});

		npc.serverUpdate = (delta) => {
			dialogue.update(delta);
		};
	};


	//bloatnests
	add(entities.bloatnest(6.0625, 45.625));
	add(entities.bloatnest(46.625, 7.625));
	add(entities.bloatnest(33.125, 2.625));

	//nest 1
	addEntities(createBloatSprite([
		point(5.125, 45),
		point(7, 49),
		point(7.8125, 47.5),
		point(5.125, 50),
		point(6.5, 46),
		point(4.4375, 47),
	]));

	addEntities(createBloatSprite([
		point(7.5, 48.5),
		point(6.825, 44.5),
		point(7.5, 45),
		point(5.125, 50),
		point(4.4375, 47),
		point(7.8125, 47.5),
	]));

	addEntities(createBloatSprite([
		point(4.4375, 47),
		point(7, 49),
		point(5.125, 50),
		point(7.8125, 47.5),
		point(5.125, 45),
		point(6.5, 46),
	]));

	//nest 2
	addEntities(createBloatSprite([
		point(31.125, 5),
		point(33, 4),
		point(33.8125, 2.5),
		point(31.125, 1),
		point(32.5, 3),
		point(30.4375, 5),
	]));

	addEntities(createBloatSprite([
		point(35, 8),
		point(30.4375, 5),
		point(35.8125, 1.5),
		point(34.125, 2),
		point(32.5, 3),
		point(31.125, 6),
	]));

	addEntities(createBloatSprite([
		point(33.8125, 1.75),
		point(31.125, 5),
		point(30.4375, 3),
		point(33, 4),
		point(32.5, 1),
		point(31.125, 2.5),
	]));

	//nest 3
	addEntities(createBloatSprite([
		point(46.125, 10),
		point(48, 9),
		point(46.125, 6.5),
		point(47.5, 8),
		point(45.4375, 11),
		point(48.8125, 12),
	]));

	addEntities(createBloatSprite([
		point(45.4375, 11),
		point(47.5, 8),
		point(46.125, 6.5),
		point(48.8125, 12),
		point(48, 9),
		point(46.125, 10),
	]));

	addEntities(createBloatSprite([
		point(46.125, 10),
		point(46.125, 6.5),
		point(48.8125, 12),
		point(48, 9),
		point(47.5, 8),
		point(45.4375, 11),
	]));

	//water lights
	add(entities.waterLight(30.65625, 6));
	add(entities.waterLight(29.1875, 7.5));
	add(entities.waterLight(32.875, 6.958333333333333));
	add(entities.waterLight(31.1875, 9.708333333333334));
	add(entities.waterLight(29.65625, 8.166666666666666));
	add(entities.waterLight(32.625, 8.916666666666666));
	add(entities.waterLightSmall(39.59375, 12.416666666666666));
	add(entities.waterLightSmall(39.1875, 12.458333333333334));
	add(entities.waterLightSmall(38.5625, 12.458333333333334));
	add(entities.waterLightSmall(38.5, 11.875));
	add(entities.waterLightSmall(38.34375, 11.625));
	add(entities.waterLightSmall(37.8125, 11.5));
	add(entities.waterLightSmall(37.40625, 11.083333333333334));
	add(entities.waterLightSmall(37.3125, 10.708333333333334));
	add(entities.waterLightSmall(36.90625, 10.5));
	add(entities.waterLightSmall(36.5625, 10.333333333333334));
	add(entities.waterLightSmall(36.46875, 9.958333333333334));
	add(entities.waterLightSmall(36.375, 9.625));
	add(entities.waterLightSmall(35.875, 9.458333333333334));
	add(entities.waterLightSmall(35.46875, 9.416666666666666));
	add(entities.waterLightSmall(35.03125, 9.375));
	add(entities.waterLightSmall(34.6875, 9.458333333333334));
	add(entities.waterLightSmall(34.125, 9.5));
	add(entities.waterLightSmall(33.84375, 9.583333333333334));
	add(entities.waterLight(46.9375, 11.041666666666666));
	add(entities.waterLight(47.71875, 11.916666666666666));
	add(entities.waterLight(45.96875, 14.875));
	add(entities.waterLight(45.375, 13.5));
	add(entities.waterLight(44.90625, 11.958333333333334));
	add(entities.waterLightSmall(43.90625, 12.541666666666666));
	add(entities.waterLightSmall(43.28125, 12.583333333333334));
	add(entities.waterLightSmall(42.71875, 12.541666666666666));
	add(entities.waterLightSmall(42.25, 12.5));
	add(entities.waterLightSmall(41.71875, 12.5));
	add(entities.waterLightSmall(41.21875, 12.5));
	add(entities.waterLightSmall(40.65625, 12.541666666666666));
	add(entities.waterLightSmall(40.15625, 12.458333333333334));
	add(entities.waterLight(48.75, 11.916666666666666));


	// small crypt

	add(entities.caveFill(3, 9));
	add(entities.caveFill(4, 10));
	add(entities.caveFill(5, 11));
	add(entities.caveFill(6, 12));
	add(entities.caveFill(8, 13));
	add(entities.caveFill(3, 28));
	add(entities.caveFill(4, 32));
	add(entities.caveFill(5, 33));
	add(entities.caveFill(7, 33));
	add(entities.caveFill(11, 32));
	add(entities.caveFill(12, 31));
	add(entities.caveFill(13, 30));
	add(entities.caveFill(14, 27));
	add(entities.caveFill(15, 26));
	add(entities.caveFill(18, 25));
	add(entities.caveFill(19, 26));
	add(entities.caveFill(23, 28));
	add(entities.caveFill(24, 29));
	add(entities.caveFill(25, 30));
	add(entities.caveFill(26, 32));
	add(entities.caveFill(27, 33));
	add(entities.caveFill(9, 40));
	add(entities.caveFill(11, 49));
	add(entities.caveFill(13, 51));
	add(entities.caveFill(14, 52));
	add(entities.caveFill(16, 52));
	add(entities.caveFill(18, 51));
	add(entities.caveFill(19, 50));
	add(entities.caveFill(20, 49));
	add(entities.caveFill(21, 48));
	add(entities.caveFill(23, 48));
	add(entities.caveFill(24, 50));
	add(entities.caveFill(30, 51));
	add(entities.caveFill(33, 50));
	add(entities.caveFill(34, 49));
	add(entities.caveFill(35, 47));
	add(entities.caveFill(38, 43));
	add(entities.caveFill(43, 43));
	add(entities.caveFill(45, 44));
	add(entities.caveFill(47, 44));
	add(entities.caveFill(49, 43));
	add(entities.caveFill(51, 42));
	add(entities.caveFill(52, 41));
	add(entities.caveFill(53, 40));
	add(entities.caveFill(54, 38));
	add(entities.caveFill(33, 34));
	add(entities.caveFill(31, 17));
	add(entities.caveFill(33, 16));
	add(entities.caveFill(36, 15));
	add(entities.caveFill(38, 17));
	add(entities.caveFill(39, 18));
	add(entities.caveFill(43, 21));
	add(entities.caveFill(44, 22));
	add(entities.caveFill(46, 23));
	add(entities.caveFill(48, 23));
	add(entities.caveFill(50, 22));
	add(entities.caveFill(51, 21));
	add(entities.caveFill(52, 20));
	add(entities.caveFill(53, 19));
	add(entities.caveFill(54, 16));
	add(entities.caveFill(24, 9));
	add(entities.caveFill(25, 12));
	add(entities.caveFill(21, 27));

	//add(entities.trigger3x1(27.5, 55)).trigger = (_, client) => goToMap(world, client, '', 'cave');
	//add(entities.triggerOops(16, 2)).trigger = (_, client) => goToMap(world, client, 'cave', 'stable');

	add(entities.lanternOn(15.5, 7.375));
	add(entities.lanternOn(8.75, 6.125));
	add(entities.lanternOn(8.53125, 12.375));

	add(entities.lanternOn(10.38, 18.38));
	add(entities.lanternOn(12.66, 18.38));

	add(entities.box(32.03, 49.13));

	/*add(createBoxOfLanterns(30.97, 49.63)).interact = (_, client) => {
		if (client.pony.options!.hold === entities.crystalHeld.type) {
			holdItem(client.pony, entities.crystalLantern.type);
		} else {
			holdItem(client.pony, entities.lanternOn.type);
		}
	};*/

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

	// top rooms
	//add(createBoxOfLanterns(15.3125, 10.625));
	add(entities.vendingToyTrader(18.28125, 13.375));
	createToyTrader(18.78125, 12.9);
	add(entities.collider1x1nofly(16.75, 12.7));
	add(entities.collider1x1nofly(20.40625, 12.7));

	add(entities.chemlightBlue(13.78125, 13.5));
	add(entities.chemlightRed(17.625, 15));
	add(entities.chemlightGreen(20.875, 14));

	add(entities.bed2Right(21.5, 10.2));
	add(entities.posterVictoryTall(21.125, 10.375));
	add(entities.posterVictory2Tall(19.5625, 10.71));
	add(entities.posterPinkieTall(21.8125, 10.3));
	add(entities.posterPeaceTall(20.25, 10.3));
	add(entities.posterHardworkTall(18.625, 10.42));
	add(entities.posterTwilightTall(18, 10.46));

	add(entities.lightsourceToyTrader1(20.6875, 13.375));
	add(entities.lightsourceToyTrader2(17.28125, 13.5));
	add(entities.lightsourceToyTrader3(21.625, 13.375));

	add(entities.trigger3x3(19.28125, 10.125)).trigger = (_, client) => {
		killPlayer(client, LeaveReason.Outbounds, true);
	}
	add(entities.trigger3x3(21.34375, 10.125)).trigger = (_, client) => {
		killPlayer(client, LeaveReason.Outbounds, true);
	}

	add(entities.powergenerator1(22.15625, 14.125));
	add(entities.crate1A(20.34375, 13.25));
	add(entities.crate1B(17.71875, 13.25));
	add(entities.crate1B(21.3125, 13.34));
	add(entities.crate1B(22.375, 13.25));
	add(entities.crate1ATall2(17.78125, 13.25));
	add(entities.crate1BTall2(20.34375, 13.25));
	add(entities.crate1ATall3(21.3125, 13.34));
	add(entities.crate1BTall2(22.3125, 13.3));

	add(entities.toysLightBlue(18.375, 12.125));
	add(entities.toysLightBlue(18.6875, 11.208));
	add(entities.toysLightBlue(19.21875, 11.458));
	add(entities.toysLightBlue(21.53125, 11.083));
	add(entities.toysLightBlue(20.09375, 12.417));
	add(entities.toysLightBlue(21.5625, 10.458));
	add(entities.toysLightBlue(21.6875, 12.417));
	add(entities.toysLightRed(17.4375, 12.042));
	add(entities.toysLightRed(19, 11.083));
	add(entities.toysLightRed(21.21875, 11.333));
	add(entities.toysLightRed(21.5625, 11.917));
	add(entities.toysLightRed(22.125, 12.583));
	add(entities.toysLightRed(20.625, 11.042));
	add(entities.toysLightRed(20.1875, 11.875));
	add(entities.toysLightGreen(17.4375, 12.542));
	add(entities.toysLightGreen(18.84375, 11.417));
	add(entities.toysLightGreen(19.9375, 11.833));
	add(entities.toysLightGreen(21, 10.958));
	add(entities.toysLightGreen(21.59375, 10.792));
	add(entities.toysLightGreen(22.1875, 12.167));
	add(entities.toysLightYellow(17.96875, 12.625));
	add(entities.toysLightYellow(18.28125, 11.375));
	add(entities.toysLightYellow(19.5625, 12.75));
	add(entities.toysLightYellow(19.75, 11.417));
	add(entities.toysLightYellow(21.28125, 10.75));
	add(entities.toysLightYellow(21.75, 11.25));
	add(entities.toysLightYellow(20.375, 11.5));

	add(entities.toytraderToy1(20.53125, 13.25));
	add(entities.toytraderToy2(21.9375, 14.125));
	add(entities.toytraderToy3(20.5, 15));


	add(entities.benchMetal2(21.375, 15));


	function railsH(x: number, y: number, length: number) {
		for (let i = 0; i < length; i++) {
			add(entities.mineRailsH(x + i + 0.5, y));
		}
	}

	function railsV(x: number, y: number, length: number) {
		for (let i = 0; i < length; i++) {
			add(entities.mineRailsV(x + 0.5, y - i));
		}
	}

	railsV(30, 40, 7);

	railsH(5, 46, 13);
	add(entities.mineRailsNW(18.5, 46));
	railsV(18, 45, 1);
	add(entities.mineRailsNSE(18.5, 44));
	railsH(19, 44, 7);
	railsV(18, 43, 1);
	add(entities.mineRailsSW(18.5, 42));

	add(entities.mineCart(49, 40));
	add(entities.crystalsCartPile(49, 40)).interact = createCoolDownGive(entities.crystalHeld.type);
	

	add(entities.mineCart(31.5, 46));
	add(entities.crystalsCartPile(31.5, 46)).interact = createCoolDownGive(entities.crystalHeld.type);

	add(entities.mineRailsEndRight(50.5, 40.5));
	railsH(38, 40, 9);
	add(entities.mineRailsNWE(47.5, 40));
	railsH(48, 40, 2);
	add(entities.mineRailsSE(37.5, 40));
	add(entities.mineRailsNW(37.5, 41));
	railsH(27, 41, 3);
	add(entities.mineRailsNWE(30.5, 41));
	railsH(31, 41, 6);
	add(entities.mineRailsSE(26.5, 41));
	railsV(26, 43, 2);
	add(entities.mineRailsNSW(26.5, 44));
	railsV(26, 45, 1);
	add(entities.mineRailsNE(26.5, 46));
	railsH(26, 46, 7);
	add(entities.mineRailsEndRight(33.5, 46.5));
	railsH(14, 42, 4);
	add(entities.mineRailsEndLeft(13.5, 42.5));

	railsV(47, 39, 8);
	add(entities.mineRailsEndTop(47.5, 32));

	//add(entities.mineRailsSWE(27.5, 46));
	//railsV(27, 55, 9);

	add(entities.ropeRack(31, 25.17)).interact = createCoolDownGive(entities.rope.type);

	add(entities.lanternOnTable(37.375, 24.96));
	add(entities.lanternOn(22.50, 38.33));
	add(entities.sandPileSmall(25.50, 40.33));


	add(entities.sandPileMedium(31.44, 42.67));
	add(entities.sandPileSmall(32.03, 43.54));
	add(entities.sandPileTiny(28.75, 45.33));
	add(entities.sandPileSmall(32.63, 47.50));
	add(entities.sandPileTiny(33.03, 47.96));
	add(entities.sandPileTiny(29.13, 48.38));
	add(entities.sandPileSmall(35.72, 42.46));
	add(entities.sandPileTiny(32.53, 42.42));
	add(entities.sandPileTinier(36.47, 42.71));
	add(entities.sandPileBig(50.00, 34.96));
	add(entities.sandPileMedium(49.16, 36.00));
	add(entities.sandPileSmall(44.13, 34.42));
	add(entities.sandPileMedium(17.88, 40.58));
	add(entities.sandPileSmall(18.69, 41.29));
	add(entities.sandPileSmall(15.63, 49.88));
	add(entities.sandPileTiny(16.31, 50.33));
	add(entities.sandPileTinier(17.63, 41.58));

	add(entities.sandPileMedium(6.19, 46.92));
	add(entities.sandPileTiny(5.03, 47.25));
	add(entities.skull1left(5.13, 46.46));
	add(entities.skull2(7.31, 47.33));
	add(entities.rock3Cave(5.00, 47.13));
	add(entities.rock3Cave(5.72, 46.54));
	add(entities.rock4Cave(16.5625, 47.875));
	add(entities.rock3Cave(17.25, 48.25));
	add(entities.rock2Cave(8.03, 45.75));
	add(entities.rock2Cave(6.71875, 47.75));
	add(entities.rock3Cave(32.03, 49.38));
	add(entities.rock5Cave(51.96875, 40.25));
	add(entities.rock7Cave(23.8125, 38.625));
	add(entities.rock6Cave(42.125, 37.5));
	add(entities.rock1Cave(24.71875, 21.25));
	add(entities.rock3Cave(22.91, 22.29));
	add(entities.rock1Cave(35.63, 4.625));
	add(entities.rock2Cave(44.66, 9.375));
	add(entities.skull3(7.47, 21.33));
	add(entities.rock3Cave(7.81, 22));
	add(entities.rock3Cave(19.875, 22));
	add(entities.rock2Cave(25.21875, 20.75));
	add(entities.rock2Cave(41.65625, 37.75));

	add(entities.rock4Cave(13.46875, 27));
	add(entities.rock3Cave(12.75, 27.375));
	add(entities.rock1Cave(5.46875, 25.25));

	add(entities.caveCover(13.125, 11.625));
	add(entities.caveCover(14.125, 11.625));
	add(entities.caveCover(15.125, 11.625));
	add(entities.caveCover(13.1875, 15.625));
	add(entities.caveCover(14.125, 15.625));
	add(entities.caveCover(15.125, 15.625));
	add(entities.caveCover(15.875, 15.625));
	add(entities.caveCover(16.875, 16.625));
	add(entities.caveCover(17.875, 16.625));
	add(entities.caveCover(18.875, 16.625));
	add(entities.caveCover(19.875, 16.625));
	add(entities.caveCover(20.875, 16.625));
	add(entities.caveCover(21.875, 16.625));
	add(entities.caveCover(22.875, 16.625));
	add(entities.caveCover(33.125, 34.625));
	add(entities.caveCover(34.03, 34.625));
	add(entities.caveCover(35.03, 34.625));
	add(entities.caveCover(36.03, 34.625));
	add(entities.caveCover(37.03, 34.625));
	add(entities.caveCover(32.88, 35.17));

	//qqqqqqq
	add(entities.caveCover(33.5, 33.625));
	add(entities.caveCover(34.125, 33.625));
	add(entities.caveCover(35.125, 33.625));
	add(entities.caveCover(36.125, 33.625));
	add(entities.caveCover(37.125, 33.625));
	add(entities.caveCover(38.125, 33.625));
	add(entities.caveCover(39.125, 33.625));

	add(entities.crystals1(48.50, 10.42));
	add(entities.crystals7(28.4375, 14.25));
	add(entities.crystals6(7.31, 29.83));
	add(entities.crystals3(12.41, 39.33));
	add(entities.crystals6(11.31, 40.75));

	add(entities.crystals1(6.375, 23.875));
	add(entities.crystals2(30.46875, 4.25));
	add(entities.crystals10(47.5625, 42.25));
	add(entities.crystals6(27.5625, 50.875));
	add(entities.crystals9(17.28125, 39.25));
	add(entities.crystals7(17.1875, 49.75));
	add(entities.crystals8(19.5, 41.875));
	add(entities.crystals4(48.5, 20.875));

	//water barrels
	add(entities.barrelWake(49.5625, 16.875));
	add(entities.barrelWakeCave(47.75, 12.5));
	add(entities.barrelWakeCave(29.5625, 7.625));
	add(entities.barrelWakeCave(30.125, 6.625));
	add(entities.barrelWakeCave(32.25, 9.375));
	add(entities.barrelWake(8.21875, 27));
	add(entities.barrel2yellow(49.5625, 16.875));
	add(entities.barrel(47.75, 12.5));
	addRadiationParticles(47.75 - 0.5, 12.5 - 0.46);
	add(entities.barrel(29.5625, 7.625));
	addRadiationParticles(29.5625 - 0.5, 7.625 - 0.46);
	add(entities.barrel(30.125, 6.625));
	addRadiationParticles(30.125 - 0.5, 6.625 - 0.46);
	add(entities.barrel(32.25, 9.375));
	addRadiationParticles(32.25 - 0.5, 9.375 - 0.46);
	add(entities.barrel2blue(8.21875, 27));

	//guardpost
	add(entities.signStop(30.6875, 25.125));
	add(entities.signArea(19.03125, 21.75));
	add(entities.fencemetalwireCave(17.25, 25.417));
	add(entities.fencemetalwireCave(17.25, 27.375));
	add(entities.fencemetalstickShort(17.25, 20.5));
	add(entities.fencemetalstickShort(17.25, 21.459));
	add(entities.fencemetalstickShort(17.25, 23.542));
	add(entities.fencemetalstickCave(17.25, 26.084));
	add(entities.fencemetalstickCaveDoor(16.1875, 21.84));
	add(entities.collider4x1nofly(15.5, 20.5));
	add(entities.collider4x1nofly(15.5, 20.875));
	add(entities.collider1x1nofly(19.5, 20.875));
	add(entities.collider1x1nofly(17.03125, 23.25));

	add(entities.benchtableTaburet (24.25, 21.292));
	add(entities.ammobox3(8.0625, 21.5));
	add(entities.ammobox2(16.65625, 21.17));
	add(entities.cavemushrooms3(16.09375, 21.459));
	add(entities.cavemushrooms2(14.40625, 25.5));
	//add(entities.collider4x1nofly(aaaaaaaa));
	//add(entities.collider4x1nofly(aaaaaaaa));


	add(entities.waterCrystal3(31.00, 7.29));
	add(entities.waterCrystal3(46.72, 11.67));

	add(entities.stalactite3(7, 9));
	add(entities.stalactite2(7.4375, 8.75));

	add(entities.stalactite3(17.875, 20.625));
	add(entities.stalactite3(22.25, 22.83));
	add(entities.stalactite2(21.81, 22.46));
	add(entities.stalactite1(18.21875, 21));
	add(entities.stalactite2(13.69, 20.63));
	add(entities.stalactite3(6.56, 22.04));
	add(entities.stalactite3(7.38, 28.46));
	add(entities.stalactite1(7.66, 28.54));
	add(entities.stalactite2(6.28, 22.42));
	add(entities.stalactite2(9.69, 20.79));
	add(entities.stalactite1(10.06, 20.58));
	add(entities.stalactite2(12.25, 25.79));
	add(entities.stalactite1(12.53125, 26.08));
	add(entities.stalactite3(11.88, 25.71));
	add(entities.stalactite3(22.72, 42.88));
	add(entities.stalactite1(23.06, 42.71));
	add(entities.stalactite3(10.59, 40.21));
	add(entities.stalactite2(12.19, 38.42));
	add(entities.stalactite1(12.63, 38.42));
	add(entities.stalactite3(47.25, 29.46));
	add(entities.stalactite2(44.34, 31.33));
	add(entities.stalactite1(47.69, 29.25));
	add(entities.stalactite1(51.75, 33.50));
	add(entities.stalactite2(26.31, 18.21));
	add(entities.stalactite3(28.22, 4.33));
	add(entities.stalactite3(37.69, 7.29));
	add(entities.stalactite2(39.44, 10.00));
	add(entities.stalactite2(28.75, 4.13));
	add(entities.stalactite1(27.47, 10.88));
	add(entities.stalactite1(37.28, 7.04));
	add(entities.stalactite3(49.88, 9.42));
	add(entities.stalactite3(50.63, 13.92));
	add(entities.stalactite3(42.84, 14.63));
	add(entities.stalactite3(50.78, 20.96));
	add(entities.stalactite3(44.09, 9.46));
	add(entities.stalactite2(43.16, 15.04));
	add(entities.stalactite2(49.44, 9.21));
	add(entities.stalactite2(46.00, 8.42));
	add(entities.stalactite2(51.47, 14.17));
	add(entities.stalactite1(51.06, 14.29));
	add(entities.stalactite1(42.59, 15.13));
	add(entities.stalactite1(44.31, 9.67));
	add(entities.stalactite1(51.78, 10.33));
	add(entities.stalactite1(50.44, 21.29));
	add(entities.stalactite1(47.41, 17.71));
	add(entities.stalactite2(47.06, 17.71));
	add(entities.stalactite3(35.38, 11.83));
	add(entities.stalactite2(35.28, 12.21));
	add(entities.stalactite1(34.94, 11.79));
	add(entities.stalactite3(15.25, 22.34));
	add(entities.stalactite1(15.59375, 21.875));

	// storage room
	add(entities.barrel1blue(32.5625, 24.375));
	add(entities.barrel1yellow(33.1875, 23.75));
	add(entities.barrel1khaki(32.59375, 23.125));
	add(entities.barrel1redTall(32.59375, 23.125));
	add(entities.barrel1khaki(35.5, 32.875));
	add(entities.barrel1yellowTall(34.625, 32.625));

	add(entities.barrel(34.625, 32.625));
	addRadiationParticles(34.625 - 0.5, 32.625 - 0.46);

	//add(entities.toolboxFull(34.28, 22.96)).interact = createCoolDownGive(entities.pickaxe.type);

	add(entities.crate1A(37.0625, 23.25));
	add(entities.crate1BTall(37.28125, 23.625));
	add(entities.crateCover2Tall(37.28125, 23.625));
	add(entities.crate1A(37.375, 24.25));
	add(entities.crateCover3(37.375, 24.25));
	add(entities.crate2A(37.125, 24.875));

	add(entities.table3(37, 32.75));
	add(entities.table3(38.9375, 32.75));

	add(entities.ropeRack(34.31, 39.91)).interact = createCoolDownGive(entities.rope.type);
	add(entities.crate1A(34.22, 43.38));
	add(entities.crateCover2(34.22, 43.38));
	add(entities.crate1A(33.91, 44.50));

	function placeMineCart(x: number, y: number) {
		add(entities.mineCartBack(x + 0.22, y - 0.04));
		add(entities.mineCartFront(x + 0.22, y + 0.83));
	}

	placeMineCart(41, 40);
	placeMineCart(45, 40);
	placeMineCart(16, 42);
	placeMineCart(8, 46);
	placeMineCart(12, 46);
	placeMineCart(15, 46);
	placeMineCart(28, 41);

	map.controllers.push(new LightController(world, map));
	map.controllers.push(new FlyingCritterController(world, map, entities.bat, 2, 10, () => true, true));
	map.controllers.push(new UpdateController(map));

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.top = 3;
	wallController.isTall = (x, y) => {
		if (y === 10 && x >= 17 && x <= 23)
			return true;

		if (x >= 30 && x <= 40 && y >= 22 && y <= 25)
			return true;

		return false;
	};

	if (wallController.toggleWall) {
		// large crypt
		//for (let x = 7; x <= 8; x++) {
		//	wallController.toggleWall(x, 3, true, WallType.Stone);
		//}
		//for (let x = 14.5; x <= 15; x++) {
		//	wallController.toggleWall(x, 3, true, WallType.Stone);
		//}
		//for (let x = 15; x <= 15.5; x++) {
		//	wallController.toggleWall(x, 3, true, WallType.Stone);
		//}

		//for (let y = 3; y <= 10; y++) {
		//	wallController.toggleWall(16, y, false, WallType.Stone);
		//}

		for (let x = 13; x <= 15; x++) {
			wallController.toggleWall(x, 11, true, WallType.Stone);
		}

		wallController.toggleWall(13, 11, false, WallType.Stone);
		wallController.toggleWall(13, 12, false, WallType.Stone);

		for (let x = 13; x <= 16; x++) {
			wallController.toggleWall(x, 13, true, WallType.Stone);
		}

		wallController.toggleWall(17, 10, false, WallType.Stone);
		wallController.toggleWall(17, 11, false, WallType.Stone);
		wallController.toggleWall(17, 12, false, WallType.Stone);

		for (let x = 17; x <= 22; x++) {
			wallController.toggleWall(x, 10, true, WallType.Stone);
		}

		for (let y = 10; y <= 15; y++) {
			wallController.toggleWall(23, y, false, WallType.Stone);
		}

		for (let x = 17; x <= 22; x++) {
			wallController.toggleWall(x, 16, true, WallType.Stone);
		}

		wallController.toggleWall(17, 15, false, WallType.Stone);

		for (let x = 13; x <= 16; x++) {
			wallController.toggleWall(x, 15, true, WallType.Stone);
		}

		// small crypt
		//qqqqqq

		wallController.toggleWall(30, 25, true, WallType.Stone);
		wallController.toggleWall(31, 25, true, WallType.Stone);
		wallController.toggleWall(32, 24, false, WallType.Stone);
		wallController.toggleWall(32, 23, false, WallType.Stone);
		wallController.toggleWall(32, 22, false, WallType.Stone);
		wallController.toggleWall(32, 22, true, WallType.Stone);
		wallController.toggleWall(33, 22, true, WallType.Stone);
		wallController.toggleWall(34, 22, true, WallType.Stone);
		wallController.toggleWall(35, 22, true, WallType.Stone);
		wallController.toggleWall(36, 22, true, WallType.Stone);
		wallController.toggleWall(37, 22, true, WallType.Stone);
		wallController.toggleWall(38, 22, false, WallType.Stone);
		wallController.toggleWall(38, 23, false, WallType.Stone);
		wallController.toggleWall(38, 24, false, WallType.Stone);
		wallController.toggleWall(38, 25, true, WallType.Stone);
		wallController.toggleWall(39, 25, true, WallType.Stone);
		wallController.toggleWall(40, 25, false, WallType.Stone);
		wallController.toggleWall(40, 26, false, WallType.Stone);
		wallController.toggleWall(40, 27, false, WallType.Stone);
		wallController.toggleWall(40, 28, false, WallType.Stone);
		wallController.toggleWall(40, 29, false, WallType.Stone);
		wallController.toggleWall(40, 30, false, WallType.Stone);
		wallController.toggleWall(40, 31, false, WallType.Stone);
		wallController.toggleWall(40, 32, false, WallType.Stone);
		wallController.toggleWall(39, 33, true, WallType.Stone);
		wallController.toggleWall(38, 33, true, WallType.Stone);
		wallController.toggleWall(37, 33, true, WallType.Stone);
		wallController.toggleWall(36, 33, true, WallType.Stone);
		wallController.toggleWall(35, 33, true, WallType.Stone);
		wallController.toggleWall(34, 33, true, WallType.Stone);

		wallController.toggleWall(34, 32, false, WallType.Stone);
		wallController.toggleWall(34, 31, false, WallType.Stone);
		wallController.toggleWall(34, 30, false, WallType.Stone);
		wallController.toggleWall(34, 29, false, WallType.Stone);
		wallController.toggleWall(34, 28, false, WallType.Stone);

		wallController.toggleWall(33, 28, true, WallType.Stone);
		wallController.toggleWall(32, 28, true, WallType.Stone);
		wallController.toggleWall(31, 28, true, WallType.Stone);
		wallController.toggleWall(30, 28, true, WallType.Stone);

		wallController.lockAllWalls = true;
	}

	//add(entities.cctv1 (14.375, 3.2083333333333335));

	//shrooms
	add(entities.cavemushrooms1(6.46875, 9.75));
	add(entities.cavemushrooms3(11.21875, 23.375));
	add(entities.cavemushrooms1(5, 28.125));
	add(entities.cavemushrooms2(9.5, 22));
	add(entities.cavemushrooms1(18.28125, 23.792));
	add(entities.cavemushrooms2(34.71875, 12.584));
	add(entities.cavemushrooms3(33.65625, 3.25));
	add(entities.cavemushrooms2(27.3125, 5.25));
	add(entities.cavemushrooms1(45.6875, 18.125));
	add(entities.cavemushrooms3(50.5625, 14.375));
	add(entities.cavemushrooms2(40.875, 16.5));
	add(entities.cavemushrooms3(39.6875, 15.25));
	add(entities.cavemushrooms1(26.4375, 30));
	add(entities.cavemushrooms3(28.5625, 25.292));
	add(entities.cavemushrooms2(11.875, 42.75));
	add(entities.cavemushrooms3(11.5, 44.5));
	add(entities.cavemushrooms1(7.65625, 48));
	add(entities.cavemushrooms3(20.0625, 48.5));
	add(entities.cavemushrooms1(26.3125, 48));
	add(entities.cavemushrooms3(46.40625, 41.459));
	add(entities.cavemushrooms1(46.15625, 31));
	add(entities.cavemushrooms2(52.0625, 37));
	add(entities.cavemushrooms3(53.21875, 38.5));
	add(entities.cavemushrooms2(38.84375, 39.375));
	add(entities.lanternOn(49.5, 37.625));

	add(entities.deadPony (14.0625, 6.625));
	add(entities.skull1 (44.6875, 41.125));
	add(entities.skeleton2 (49.5, 41.75));
	add(entities.skeleton1 (46.75, 8.625));
	add(entities.sewersBed3 (46.15625, 8.34));
	add(entities.erPanel (15, 7));


	const stableEntrance = add(entities.vaultdoorOutside(8.375, 5.34));
	stableEntrance.interact = (_, client) => goToMap(world, client, 'stable');
	add(entities.triggerHouseDoor(11.25, 6.8)).trigger = (_, client) => goToMap(world, client, 'stable');
	add(entities.collider3x1nofly(8.5, 5.75));
	add(entities.collider3x1nofly(11.28125, 5.875));
	add(entities.collider3x3nofly(9.3125, 3));

	add(entities.collider2x1nofly(12.40625, 2));
	add(entities.collider3x3nofly(9.40625, 2));
	add(entities.collider3x3nofly(12.40625, 3.5));
	add(entities.collider3x3nofly(9.40625, 3.5));

	add(entities.collider1x1NEnofly(28.1875, 24.375));
	add(entities.collider4x1nofly(29.1875, 24.5));

	caveElevator(33.75, 22 - 0.875, true, world, map);

	add(entities.signExitBroken(36.84375, 25.5));

	add(entities.collider3x1nofly(32, 22));
	add(entities.collider1x1nofly(36, 22));
	add(entities.collider1x1nofly(37.03125, 24.5));
	add(entities.collider1x1nofly(32.375, 24.25));

	add(entities.collider1x1NEnofly(32.28125, 24.375));

	add(entities.caveCover(25, 52));
	add(entities.caveCover(26, 53));
	add(entities.caveCover(29, 53));

	add(entities.caveCover(32.875, 28.625));
	add(entities.caveCover(31.875, 28.625));
	add(entities.caveCover(30.875, 28.625));
	add(entities.caveCover(30.1875, 28.625));

	add(entities.caveTopTrim2(29.96875, 28.5));

	add(entities.caveTopTrim2(12.96875, 15.5));

	add(entities.vending2(38.09375, 25.5));
	add(entities.vendingEmpty1(38.3125, 25.5));
	add(entities.vendingEmpty1(38.5625, 25.5));
	add(entities.vendingEmpty1(38.8125, 25.5));
	add(entities.vendingEmpty2(38.3125, 25.5));
	add(entities.vendingEmpty2(38.5625, 25.5));
	add(entities.vendingEmpty2(38.8125, 25.5));
	add(entities.vendingEmpty3(38.3125, 25.5));
	add(entities.vendingEmpty3(38.5625, 25.5));
	add(entities.vendingEmpty3(38.8125, 25.5));

	add(entities.caveTopCorner1B(5.907, 11.959));
	add(entities.caveTopCorner1(6.845, 13));
	add(entities.caveTopCorner1(13.875, 51.959));
	add(entities.caveTopCorner1B(8.845, 13.959));
	add(entities.caveTopCorner1(5.845, 34));
	add(entities.caveTopCorner1B(4.907, 32.959));
	add(entities.caveTopCorner2(7, 34));
	add(entities.caveTopCorner2(11, 33));
	add(entities.caveTopCorner2(12, 32));
	add(entities.caveTopCorner2(13, 31));
	add(entities.caveTopCorner1B(3.907, 29));
	add(entities.caveTopCorner2(14, 28));
	add(entities.caveTopCorner2(15, 27));
	add(entities.caveTopCorner1B(18.845, 25.959));
	add(entities.caveTopCorner1(19.845, 27));
	add(entities.caveTopCorner1(21.845, 28));
	add(entities.caveTopCorner1B(25.845, 30.959));
	add(entities.caveTopCorner1B(23.845, 28.959));
	add(entities.caveTopCorner1B(24.845, 29.959));
	add(entities.caveTopCorner1B(26.875, 32.959));
	add(entities.caveTopCorner1B(27.845, 33.959));
	add(entities.caveTopCorner1B(10.781, 41.917));
	add(entities.caveTopCorner1B(3.907, 47.959));
	add(entities.caveTopCorner1(4.845, 49));
	add(entities.caveTopCorner1(11.845, 50));
	add(entities.caveTopCorner1(14.845, 53));
	add(entities.caveTopCorner1B(13.813, 50.917));
	add(entities.caveTopCorner2(18, 52));
	add(entities.caveTopCorner2(19, 51));
	add(entities.caveTopCorner2(16, 53));
	add(entities.caveTopCorner2(20, 50));
	add(entities.caveTopCorner2(21, 49));
	add(entities.caveTopCorner1B(24.907, 50.959));
	add(entities.caveTopCorner1B(23.907, 49));
	add(entities.caveTopCorner1B(25.845, 52));
	add(entities.caveTopCorner1(26.845, 53));
	add(entities.caveTopCorner2(30, 52));
	add(entities.caveTopCorner2(29, 53));
	add(entities.caveTopCorner2(33, 51));
	add(entities.caveTopCorner2(34, 50));
	add(entities.caveTopCorner2(35, 48));
	add(entities.caveTopCorner2(38, 44));
	add(entities.caveTopCorner2(47, 45));
	add(entities.caveTopCorner2(49, 44));
	add(entities.caveTopCorner1(43.845, 44));
	add(entities.caveTopCorner1(45.845, 45));
	add(entities.caveTopCorner2(54, 39));
	add(entities.caveTopCorner2(53, 41));
	add(entities.caveTopCorner2(52, 42));
	add(entities.caveTopCorner2(51, 43));
	add(entities.caveTopCorner2(31, 18));
	add(entities.caveTopCorner2(33, 17));
	add(entities.caveTopCorner2(34, 16));
	add(entities.caveTopCorner1(44.845, 23));
	add(entities.caveTopCorner1(39.845, 19));
	add(entities.caveTopCorner1(36.845, 16));
	add(entities.caveTopCorner1(46.845, 24));
	add(entities.caveTopCorner1B(43.845, 21.959));
	add(entities.caveTopCorner2(50, 23));
	add(entities.caveTopCorner2(51, 22));
	add(entities.caveTopCorner2(48, 24));
	add(entities.caveTopCorner2(52, 21));
	add(entities.caveTopCorner2(53, 20));
	add(entities.caveTopCorner2(54, 17));
	add(entities.caveTopCorner1B(25.781, 10.917));
	add(entities.caveTopCorner1B(25.907, 12.959));
	add(entities.caveTopCorner1B(24.907, 10));
	add(entities.caveTopCorner2(29, 20));

	add(entities.chemlightGreen(35.750, 23));
	add(entities.chemlightGreen(29.563, 28.292));
	add(entities.chemlightGreen(20.250, 21.958));

	add(entities.deadChar2(49.25, 30.5));
	add(entities.shells7(48.125, 32));
	add(entities.bloodfloor2(48.34375, 30.417));
	add(entities.bloodwall4(48.75, 30.167));
	add(entities.bloodwall5(48.90625, 30.375));
	spawnGhoul({
		points: [
			point(39.65625, 13),
			point(22.28125, 44),
			point(16.0625, 43.75),
			point(40.875, 42),
			point(47.4375, 37.75),
			point(46.96875, 17),
			point(30.90625, 7.875),
			point(9.59375, 27.625),
		],
		map,
		world,
		presenceTime: () => SECOND * 1.75,
		reSpawnTime: () => random(MINUTE * 40, MINUTE * 60),
	});

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	updateCaveMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateCaveMapSeason;

	return map;
}

export function createTradeNpc(x: number, y: number, name: string, info: string, interact: (client: IClient) => void) {
	const entity = entities.pony(x, y) as NPC;
	entity.flags |= EntityFlags.NPC;
	entity.encryptedInfoSafe = encryptInfo(info);
	entity.options = { npc: true, npcInteract: true, npcInteractBounds: rect(-20, -50, 50, 100) };
	setEntityName(entity, name);
	entity.interact = (_, client) => interact(client);
	return [entity];
}