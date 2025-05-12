import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import {
	addSpawnPointIndicators, createAnimatedSkeleton, createBloatSprite, createPingPongGifts
} from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, ServerFlags, WallType } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import { LightController, FlyingCritterController, UpdateController } from '../controllers';
import * as entities from '../../common/entities';
import { WallController } from '../controllers/wallController';
import { /*createBoxOfLanterns, */ createCoolDownGive } from '../controllerUtils';
//import { holdItem } from '../playerUtils';
import { hasFlag, point, random } from '../../common/utils';
import { setEntityAnimation, setEntityName } from '../entityUtils';
import { ParticleRadiationAnimation, RadroachAnimation } from '../../common/entities';
import { caveElevator, placeInColumn, placeInRow } from '../mapBuildings';
import { SECOND, MINUTE } from '../../common/constants';
import { spawnGhoul } from '../serverUtils';
import { lDeathOutOfBounds } from '../localization/langMisc';
import { createNPCPingPong } from '../npc/NPCPingPong';
import { killPlayer } from '../playerUtils';
import { pingPongGiftsTradeItems } from '../tradeItems';
import { Holiday, Season, MapType } from '../../common/interfaces/commonInterfaces';
import { setOverrideZ } from '../../common/entities/entityUtils';
import { mainMinimapMap } from './utils/minimap';
//import { definedLocalization } from '../../client/gameUtils';
const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'cave2.json'), 'utf8'));


function addSeasonalObjects(world: World, map: ServerMap, holiday: Holiday) {
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isNewYears = holiday === Holiday.NewYears;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}
	const addRadroachXmas = (x: number, y: number) => {
		const entity = add(entities.radroachXmas(x, y));
		setEntityName(entity, 'Guard');
		let delay = 5;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.5) {
					setEntityAnimation(entity, RadroachAnimation.Still);
					delay = random(5, 10, true);
				} else {
					setEntityAnimation(entity, RadroachAnimation.WingsIdle);
					delay = random(15, 20, true);
				}
			}
		};
	};
	if (!isHalloween) {
		add(entities.deadPony(14.0625, 6.625));
	}
	if (isHalloween) {
		add(entities.halloweenBannerJackosLow(19.9375, 13.375));
		add(entities.deadPony(13.6875, 3.33333333333333));
		add(entities.bloodwall4(11.75, 3.29166666666667));
		add(entities.bloodfloor2(11.5, 3.16666666666667));
		add(entities.bloodfloor3(12.53125, 3.25));

		createAnimatedSkeleton(14.0625, 6.625, add);
		add(entities.skeleton1Right(18.125, 11.583));
		add(entities.skull3(22.25, 15.09));
		add(entities.skull4(22.188, 10.542));
		add(entities.skull1left(17.688, 15.125));
		add(entities.bloodfloor2(17.938, 14));
		add(entities.bloodfloor2(20.406, 11.958));
		add(entities.bloodfloor3(17.813, 11.458));
		add(entities.bloodwall1(18.750, 10.34));
		add(entities.bloodwall2(19, 10.125));
		add(entities.bloodwall4(21.844, 10.34));
		add(entities.posterPinkieTall(20.6875, 10.17));
		add(entities.bloodPoster(20.25, 10.17));

		add(setOverrideZ(entities.jackoOnNoCollider(38.46875, 26), 89));
		add(setOverrideZ(entities.jackoOnNoCollider(20.21875, 13.25), 71));
	} else {
		add(entities.posterPinkie(22, 19.5));
	}

	if (isChristmas || isNewYears) {
		add(entities.table2metal(20.6875, 13.375));
		addRadroachXmas(21.09375, 14.125);
		createPingPongGifts(20.6875, 13.375, world, map, pingPongGiftsTradeItems);
		add(entities.xmasPingPongGiftsSign(20.6875, 13.375));
		add(entities.saloonLogoLightYellow(21.5, 13.875));
		add(entities.saloonLogoLightYellow(21.46875, 14.625));
		add(entities.saloonLogoLightYellow(21.65625, 15));
		add(entities.saloonLogoLightBlue(20.40625, 12.125));
		add(entities.saloonLogoLightYellow(21.15625, 11.5));
		add(entities.saloonLogoLightGreen(21.3125, 12.125));
		add(entities.saloonLogoLightYellow(20.5, 13.375));
		add(entities.saloonLogoLightYellow(20.5, 13.375));
	} else {
		add(entities.chemlightGreen(20.875, 14));
		add(entities.benchMetal2(21.375, 15));
		add(entities.toytraderToy3(20.5, 15));
	}
}

function removeSeasonalObjects(world: World, map: ServerMap) {
	const remove: ServerEntity[] = [];

	for (const region of map.__regions) {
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
	const map = createServerMap(
		'cave', MapType.Cave, 7, 7, mainMinimapMap(15, 59, world.holiday), TileType.None, MapUsage.Public, world
	);

	map.spawnArea = rect(34.0625, 25.75, 2, 0.5);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableEntranceCave', rect(9.5, 8, 3, 1.5));
	map.spawns.set('toys', rect(17, 14, 0.5, 0.5));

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

	function caveHorizontal(x: number, y: number) {
		add(entities.caveTopN(x + 0.5, y));
	}

	function caveNW(x: number, y: number, cornerTop?: boolean, cornerBottom?: boolean) {
		add(entities.caveTopNW(x + 0.5, y));
		if (cornerTop) {
			add(entities.caveTopCorner4(x + 1, y));
		}
		if (cornerBottom) {
			add(entities.caveTopCorner4(x, y + 1));
		}
	}

	function caveNE(x: number, y: number, cornerTop?: boolean, cornerBottom?: boolean) {
		add(entities.caveTopNE(x + 0.5, y));
		if (cornerTop) {
			add(entities.caveTopCorner3(x - 1, y));
		}
		if (cornerBottom) {
			add(entities.caveTopCorner3(x, y + 1));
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

	function caveLeft(x: number, y: number, h:number, outside: boolean) {
		if (outside) {
			add(entities.caveSideLeft1(x - 0.5, y - h - 2));
			if (h > 0) {
				for (let i = 0; i < (h - 1); i++) {
					add(entities.caveSideLeft2(x - 0.5, y - i - 3));
				}
				add(entities.caveSideLeft2(x - 0.5, y - 2 ));
			}
			add(entities.caveSideLeft2(x - 0.5, y - 1));
			add(entities.caveSideLeft3(x - 0.5, y));

			for (let i = 0; i < h; i++) {
				add(entities.caveTopTrimMidLeft(x + 0.5, y - i - 3));
			}
		} else {
			add(entities.caveSideLeft1(x + 0.5, y - h - 2));
			if (h > 0) {
				for (let i = 0; i < (h - 1); i++) {
					add(entities.caveSideLeft2(x + 0.5, y - i - 3	));
				}
				add(entities.caveSideLeft2(x + 0.5, y - 2 ));
			}
			add(entities.caveSideLeft2(x + 0.5, y - 1));
			add(entities.caveSideLeft2(x + 0.5, y));


			for (let i = 0; i < h; i++) {
				add(entities.caveTopTrimMidLeft(x + 1.5, y - 3 - i));
			}
			add(entities.caveTopTrimMidLeft(x + 1.5, y - 2));
			add(entities.caveTopTrimMidLeft(x + 1.5, y - 1));
			add(entities.caveTopTrimMidLeft(x + 1.5, y));
		}
	}
	function caveRight(x: number, y: number, h:number, outside: boolean) {
		if (outside) {
			add(entities.caveSideRight1(x - 0.5, y - h - 2));
			if (h > 0) {
				for (let i = 0; i < (h - 1); i++) {
					add(entities.caveSideRight2(x - 0.5, y - i - 3));
				}
				add(entities.caveSideRight2(x - 0.5, y - 2));
			}
			add(entities.caveSideRight2(x - 0.5, y - 1));
			add(entities.caveSideRight3(x - 0.5, y));


			for (let i = 0; i < h; i++) {
				add(entities.caveTopTrimMidRight(x - 1.5, y - i - 3));
			}
		} else {
			add(entities.caveSideRight1(x - 0.5, y - h - 2));
			if (h > 0) {
				for (let i = 0; i < (h - 1); i++) {
					add(entities.caveSideRight2(x - 0.5, y - i - 3));
				}
				add(entities.caveSideRight2(x - 0.5, y - 2 ));
			}
			add(entities.caveSideRight2(x - 0.5, y - 1));
			add(entities.caveSideRight2(x - 0.5, y));

			if (h > 0) {
				for (let i = 0; i < h; i++) {
					add(entities.caveTopTrimMidRight(x - 1.5, y - 3 - i));
				}
			}
			add(entities.caveTopTrimMidRight(x - 1.5, y - 2));
			add(entities.caveTopTrimMidRight(x - 1.5, y - 1));
			add(entities.caveTopTrimMidRight(x - 1.5, y));
		}
	}

	//neon
	add(entities.neonStableH(11.25, 4));

	// large crypt
	//caveS1(6, 1);
	//caveRightWithTrim(5, 3, 4);
	caveSESection(6, 7, 2);
	caveSE(8, 4);


	caveSW(15, 4);
	//caveNE(4, 9);
	//caveNE(5, 10);
	caveNE(6, 11, true, true);
	caveHorizontal(7, 12);
	caveNE(8, 12, false, true);
	caveNE(9, 13, false, false);
	caveSE(9, 19);
	caveSSection(7, 19, 2);
	caveSE(6, 20);
	caveSESection(4, 23, 2);
	caveNE(4, 28, true, false);
	caveNE(5, 32, true, true);
	caveHorizontal(6, 33);
	caveNW(7, 32, false, true);
	caveHorizontal(8, 32);
	caveHorizontal(9, 32);
	caveHorizontal(10, 32);
	caveNW(11, 31, true, true);
	caveNW(12, 30, true, false);
	caveNW(13, 27, false, false);
	caveNW(14, 26, true, true);
	caveNW(15, 24, false, false);
	caveHorizontal(16, 24);
	caveHorizontal(17, 24);
	caveNE(18, 24, false, true);
	caveNE(19, 25, false, true);
	caveHorizontal(20, 26);
	caveNE(21, 26, false, true);
	caveHorizontal(22, 27);
	caveNE(23, 27, false, true);
	caveNE(24, 28, false, true);
	caveNE(25, 29, false, true);
	caveNE(26, 30, false, false);
	caveNE(27, 32, true, true);
	caveNE(28, 33, false, false);
	caveSE(28, 38);
	caveS1(27, 38);
	caveSW(26, 38);
	caveSW(25, 36);
	caveSSection(23, 35, 2);
	caveSE(22, 36);
	caveNE(22, 38, false, false);
	add(entities.caveTopCorner3B(21, 38));
	caveSE(22, 41);
	caveSW(21, 41);
	caveSWSection(18, 37, 3);
	caveS1(17, 36);
	caveSE(16, 37);
	caveS1(15, 38);
	caveSWSection(13, 37, 2);
	caveS1(12, 36);
	caveSESection(10, 38, 2);
	caveNE(10, 40, true, false);
	caveSE(10, 44);
	caveSSection(5, 44, 2);
	caveSE(7, 44);
	caveSW(8, 44);
	caveS1(9, 44);
	caveSE(4, 45);
	caveNE(4, 47, true, true);
	caveHorizontal(5, 48);
	caveHorizontal(6, 48);
	caveHorizontal(7, 48);
	caveHorizontal(8, 48);
	caveHorizontal(9, 48);
	caveHorizontal(10, 48);
	caveNE(11, 48, false, true);
	caveHorizontal(12, 49);
	caveNE(13, 49, false, false);
	caveNE(14, 51, true, true);
	caveHorizontal(15, 52);
	caveNW(16, 51, false, true);
	caveHorizontal(17, 51);
	caveNW(18, 50, false, true);
	caveNW(19, 49, false, true);
	caveNW(20, 48, true, true);
	caveNW(21, 45, false, false);
	caveHorizontal(22, 45);
	caveNE(23, 45, false, false);
	caveNE(24, 48, true, false);
	caveNE(25, 50, true, true);
	caveNE(26, 51, false, true);
	caveHorizontal(27, 52);
	caveHorizontal(28, 52);
	// entrance to caves
	caveNW(29, 51, true, true);
	caveNW(30, 50, false, false);
	caveHorizontal(31, 50);
	caveHorizontal(32, 50);
	caveNW(33, 49, true, true);
	caveNW(34, 47, true, false);
	caveNW(35, 43, false, false);
	caveHorizontal(36, 43);
	caveHorizontal(37, 43);
	caveNW(38, 42, false, true);
	caveHorizontal(39, 42);
	caveHorizontal(40, 42);
	caveHorizontal(41, 42);
	caveHorizontal(42, 42);
	caveNE(43, 42, false, true);
	caveHorizontal(44, 43);
	caveNE(45, 43, false, true);
	caveHorizontal(46, 44);
	caveNW(47, 43, false, true);
	caveHorizontal(48, 43);
	caveNW(49, 42, false, true);
	caveHorizontal(50, 42);
	caveNW(51, 41, false, true);
	caveNW(52, 40, true, true);
	caveNW(53, 38, true, false);
	caveSW(53, 35);
	caveSW(52, 33);
	caveSWSection(50, 29, 2);
	caveS1(49, 28);
	caveSW(48, 28);
	caveS1(47, 27);
	caveSESection(45, 29, 2);
	caveS1(44, 29);
	caveSESection(42, 32, 2);
	caveSE(41, 35);
	caveSE(40, 37);
	caveSSection(37, 37, 3);
	caveSE(36, 38);
	caveSSection(33, 38, 3);
	caveSW(32, 38);
	// small crypt

	// large crypt
	caveSW(13, 18);
	caveSW(14, 20);
	caveSESection(15, 20, 2);
	caveS1(17, 18);
	caveSW(18, 19);
	caveS1(19, 19);
	caveSW(20, 20);
	caveSSection(21, 20, 2);
	caveSESection(23, 20, 3);
	caveSE(26, 16);
	caveNE(26, 12, true, false);
	caveNE(25, 9, true, false);
	caveSE(25, 6);
	caveSESection(26, 4, 2);
	caveS1(28, 2);
	caveSE(29, 2);
	caveSSection(30, 1, 4);
	caveSW(34, 2);
	caveS1(35, 2);
	caveSW(36, 3);
	caveSW(37, 5);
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
	caveSW(53, 11);
	caveNW(53, 16, true, false);
	caveNW(52, 19, true, true);
	caveNW(51, 20, false, true);
	caveNW(50, 21, false, true);
	caveHorizontal(49, 22);
	caveNW(48, 22, false, true);
	caveHorizontal(47, 23);
	caveNE(46, 22, false, true);
	caveHorizontal(45, 22);
	caveNE(44, 21, false, true);
	caveNE(43, 20, true, true);
	caveNE(42, 18, false, false);
	caveHorizontal(41, 18);
	caveHorizontal(40, 18);
	caveNE(39, 17, true, true);
	caveNE(38, 15, false, false);
	caveHorizontal(37, 15);
	caveNE(36, 14, false, true);
	caveHorizontal(35, 14);
	caveNW(34, 14, false, false);
	caveNW(33, 15, false, true);
	caveHorizontal(32, 16);
	caveNW(31, 16, false, true);
	caveHorizontal(30, 17);
	caveNW(29, 17, false, false);
	caveNW(28, 19, true, false);
	///qqqqq
	caveSW(28, 23);
	caveSW(31, 32);
	caveS1(29, 23);


	caveRight(9, 6, 1, true);
	caveRight(11, 19, 3, true);
	caveRight(7, 22, 1, true);
	caveRight(30, 38, 2, true);
	caveRight(24, 41, 0, true);
	caveRight(17, 39, 1, true);
	caveRight(12, 44, 1, true);
	caveRight(45, 31, 1, true);
	caveRight(43, 35, 2, true);
	caveRight(42, 37, 1, true);
	caveRight(27, 6, 1, true);
	caveRight(28, 16, 1, true);
	caveRight(27, 18, 1, true);

	caveLeft(16, 10, 5, true);
	caveLeft(26, 38, 1, true);
	caveLeft(21, 41, 1, true);
	caveLeft(53, 35, 1, true);
	caveLeft(52, 33, 2, true);
	caveLeft(32, 38, 5, true);
	caveLeft(30, 31, 1, true);
	caveLeft(28, 23, 1, true);
	caveLeft(53, 11, 1, true);
	caveLeft(37, 5, 1, true);
	caveLeft(38, 7, 1, true);
	caveLeft(14, 20, 1, true);
	caveLeft(13, 18, 1, true);

	caveRight(7, 10, 2, false);
	caveRight(5, 27, 3, false);
	caveRight(6, 31, 0, false);
	caveRight(23, 37, 0, false);
	caveRight(11, 39, 0, false);
	caveRight(5, 46, 0, false);
	caveRight(26, 8, 1, false);

	caveLeft(34, 46, 0, false);
	caveLeft(53, 37, 1, false);
	caveLeft(53, 15, 3, false);

	add(entities.caveTopTrimMidLeft(16.5, 8));
	add(entities.caveTopTrimMidLeft(16.5, 9));
	add(entities.caveTopTrimMidLeft(16.5, 10));

	add(entities.mineRailsVEnd(30.09375, 33.959));
	add(entities.mineRailsVEnd(30.875, 33.959));

	caveSWSection(30, 31, 2);

	//bloatnests
	add(entities.bloatnest(5.78125, 45.625));
	add(entities.bloatnest(46.6875, 7.625));
	add(entities.bloatnest(32.9375, 2.625));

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

	add(entities.caveSideLeft2(12.5, 29));
	add(entities.caveSideLeft1(12.5, 28));
	add(entities.caveSideLeft1(14.5, 25));
	add(entities.caveSideRight1(27.5, 31));
	add(entities.caveSideRight1(14.5, 50));
	add(entities.caveSideRight1(24.5, 46));
	add(entities.caveSideRight1(25.5, 49));
	add(entities.caveSideLeft1(20.5, 46));
	add(entities.caveSideLeft2(20.5, 47));
	add(entities.caveSideRight2(24.5, 47));
	add(entities.caveSideLeft1(33.5, 48));
	add(entities.caveSideLeft1(52.5, 39));
	add(entities.caveSideLeft1(28.5, 18));
	add(entities.caveSideLeft1(52.5, 17));
	add(entities.caveSideRight1(43.5, 19));
	add(entities.caveSideRight1(39.5, 16));
	add(entities.caveSideLeft2(52.5, 18));
	add(entities.caveSideRight1(26.5, 10));
	add(entities.caveSideRight2(26.5, 11));
	add(entities.caveTopTrimMidRight(25.5, 10));
	add(entities.caveTopTrimMidRight(25.5, 11));
	add(entities.caveTopTrimMidLeft(53.5, 18));
	add(entities.caveTopTrimMidRight(38.5, 16));
	add(entities.caveTopTrimMidRight(42.5, 19));
	add(entities.caveTopTrimMidLeft(53.5, 17));
	add(entities.caveTopTrimMidLeft(29.5, 18));
	add(entities.caveTopTrimMidLeft(53.5, 39));
	add(entities.caveTopTrimMidLeft(34.5, 48));
	add(entities.caveTopTrimMidLeft(21.5, 47));
	add(entities.caveTopTrimMidLeft(21.5, 46));
	add(entities.caveTopTrimMidRight(23.5, 46));
	add(entities.caveTopTrimMidRight(23.5, 47));
	add(entities.caveTopTrimMidRight(24.5, 49));
	add(entities.caveTopTrimMidRight(13.5, 50));
	add(entities.caveTopTrimMidRight(26.5, 31));
	add(entities.caveTopTrimMidLeft(15.5, 25));
	add(entities.caveTopTrimMidLeft(13.5, 28));
	add(entities.caveTopTrimMidLeft(13.5, 29));

	//add(entities.trigger3x1(27.5, 55)).trigger = (_, client) => goToMap(world, client, 'main', 'cave');
	//add(entities.triggerOops(16, 2)).trigger = (_, client) => goToMap(world, client, 'cave', 'stable');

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
	add(entities.vendingToyTrader(18.25, 13.375));
	const npcPingPong = createNPCPingPong(18.78125, 12.9, world, map);
	add(npcPingPong);
	add(entities.collider1x1nofly(16.75, 12.7));
	add(entities.collider1x1nofly(20.40625, 12.7));

	add(entities.chemlightBlue(13.78125, 13.5));
	add(entities.chemlightRed(17.625, 15));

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

	add(entities.trigger3x3(18.5, 10.125)).trigger = (_, client) => {
		killPlayer(client, lDeathOutOfBounds);
	};
	add(entities.trigger3x3(21.40625, 10.125)).trigger = (_, client) => {
		killPlayer(client, lDeathOutOfBounds);
	};

	add(entities.powergenerator1(22.15625, 14.125));
	add(entities.crate1A(20.34375, 13.25));
	add(entities.crate1B(17.71875, 13.25));
	add(entities.crate1B(21.3125, 13.34));
	add(entities.crate1B(22.375, 13.25));
	add(entities.crate1ATall2(17.78125, 13.25));
	add(entities.crate1BTall2(20.375, 13.25));
	add(entities.crate1ATall3(21.375, 13.34));
	add(entities.crate1BTall2(22.375, 13.3));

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
	railsH(27, 46, 6);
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
	add(entities.sandPileBig(50, 34.96));
	add(entities.sandPileMedium(49.16, 36));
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
	add(entities.rock3Cave(5, 47.13));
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

	placeInRow(30, 28.625, 3, 1, entities.caveCover, add);
	placeInRow(33, 33.625, 8, 1, entities.caveCover, add);
	placeInRow(13.125, 11.625, 3, 1, entities.caveCover, add);
	placeInRow(13, 15.625, 3, 1, entities.caveCover, add);
	placeInRow(16, 16.625, 8, 1, entities.caveCover, add);
	add(entities.caveCover(15.875, 15.625));
	add(entities.caveCover(32.875, 28.625));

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
	add(entities.signArea(19.5, 21.75));
	placeInColumn(17.03125, 25.25, 5, 1, entities.fencemetalwireCave, add);
	add(entities.fencemetalwireCave(17.03125, 30));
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


	add(entities.waterCrystal3(31, 7.29));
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
	add(entities.stalactite2(39.44, 10));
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
	add(entities.stalactite2(46, 8.42));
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
	add(entities.stalactite3(15.3125, 22.17));
	add(entities.collider1x1SEnofly(16.3125, 23.42));
	add(entities.collider1x1SWnofly(17.71875, 23.42));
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
		add(entities.mineCartBack(x + 0.25, y - 0.1));
		add(entities.mineCartFront(x, y + 0.83));
	}

	placeMineCart(41, 40);
	placeMineCart(45, 40);
	placeMineCart(16, 42);
	placeMineCart(8, 46);
	placeMineCart(12, 46);
	placeMineCart(15, 46);
	placeMineCart(28, 41);

	map.controllers.push(new LightController(world, map));
	map.controllers.push(new FlyingCritterController(world, map, entities.bat.typeName, 2, 10, {}, true));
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

	add(entities.skull1(44.6875, 41.125));
	add(entities.skeleton2(49.5, 41.75));
	add(entities.skeleton1(46.75, 8.625));
	add(entities.sewersBed3(46.15625, 8.34));
	add(entities.erPanel(14.90625, 7.375));
	add(entities.mmWindowLight(14.90625, 8.25));


	const stableEntrance = add(entities.vaultdoorOutside(8.375, 5.34));
	stableEntrance.interact = (_, client) => goToMap(world, client, 'stable', 'stableFloor1Cave');
	add(entities.triggerHouseDoorTall(11.25, 6.8)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1Cave');

	add(entities.collider3x1nofly(8.5, 5.75));
	add(entities.collider3x1nofly(11.28125, 5.875));
	add(entities.collider3x3nofly(9.3125, 3));

	add(entities.collider2x1nofly(12.40625, 2));
	add(entities.collider3x3nofly(9.40625, 2));
	add(entities.collider3x3nofly(12.40625, 3.5));
	add(entities.collider3x3nofly(9.40625, 3.5));

	add(entities.collider1x1NEnofly(28.1875, 24.375));
	add(entities.collider4x1nofly(29.1875, 24.5));

	caveElevator(33.75, 22 - 0.875, true, world, map, add);

	add(entities.signExitBroken(36.84375, 25.5));

	add(entities.collider3x1nofly(32, 22));
	add(entities.collider1x1nofly(36, 22));
	add(entities.collider1x1nofly(37.03125, 24.5));
	add(entities.collider1x1nofly(32.375, 24.25));

	add(entities.collider1x1NEnofly(32.28125, 24.375));


	add(entities.caveTopTrimTopLeft(30, 28.625));
	add(entities.caveTopTrimTopLeft(13, 15.625));

	add(entities.vending2(38.09375, 26));
	add(entities.vendingEmpty1(39.09375, 26));
	add(entities.vendingEmpty1(39.375, 26));
	add(entities.vendingEmpty1(39.657, 26));
	add(entities.vendingEmpty2(39.09375, 26));
	add(entities.vendingEmpty2(39.375, 26));
	add(entities.vendingEmpty2(39.657, 26));

	add(entities.chemlightGreen(35.750, 23));
	add(entities.chemlightGreen(29.563, 28.292));
	add(entities.chemlightGreen(20.25, 21.958));

	add(entities.deadChar2(49.25, 30.5));
	add(entities.shells7(48.125, 32));
	add(entities.bloodfloor2(48.34375, 30.417));
	add(entities.bloodwall4(48.75, 30.167));
	add(entities.bloodwall5(48.90625, 30.375));

	add(entities.trashCan3(33.469, 24.125));
	add(entities.trashCan6(33.219, 24.375));
	add(entities.trashCan5(51.750, 40.5));
	add(entities.trashbottlebroken2(25.688, 39.042));
	add(entities.trashBychki3(25.5, 38.125));
	add(entities.trashBychki1(32.688, 24.625));
	add(entities.drinkWorldBeerGreen(36.875, 25.208));
	add(entities.trashBychki3(46.25, 8.792));
	add(entities.trashCan2(48.406, 9.167));
	add(entities.trashCan3(48.656, 9.417));
	add(entities.trashCan7(47.844, 9.375));
	add(entities.trashCan9(45.5, 9.167));
	add(entities.trashCan1(47.719, 8.333));

	add(entities.collider1x1nofly(8.5, 5));
	add(entities.collider1x1nofly(12, 3));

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

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	updateCaveMapSeason(world, map, world.season, world.holiday);
	map.updateMap = (world, map, season, holiday) => {
		npcPingPong.onWorldStateChange(world, map, season, holiday);
		updateCaveMapSeason(world, map, season, holiday);
	};
	return map;
}
