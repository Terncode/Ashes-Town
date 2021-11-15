//gym: add poster
//pool: improve
//garden: add stuff
//library: unfinished
//security room: remake
//cafeteria: remake
//medbay: remake
//maintance: remake
//power room: remake
//water treatment: add
//overmare: finished, but add something to windows
//classroom: unfinished
//science lab: remake
//body processor
//stable rooms: idk
//warehouse: remake

import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createStableDoor } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { placeInColumn, placeInRow } from '../mapBuildings';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable3.json'), 'utf8'));

export function createStable3Map(world: World): ServerMap {
	const map = createServerMap('stable3', MapType.Stable, 8, 15, TileType.None, MapUsage.Public);

	//function addEntities(entities: ServerEntity[]) {
		//return entities.map(add);
	//}

	map.spawnArea = rect(map.height / 2, map.width / 2, 2, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor3', rect(18, 8, 3, 2));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	//room coordinates
	const schoolX = -1;
	const schoolY = -10;
	const labX = 4;
	const labY = 0;	
	const poolX = 0;
	const poolY = 0;
	const powerX = 0;
	const powerY = 0;
	const overmareX = 0;
	const overmareY = 0;

	//water treatment
	//library
	//body incinerator
	//add(entities.aaaaaaaaaaTree1(20, 77));
	//add(entities.aaaaaaaaaaTree4(22, 77));
	//add(entities.aaaaaaaaaaTree5(24, 77));
	add(entities.superlight(22, 78));
	add(entities.superlight(29.5, 17));
	add(entities.superlight(42, 60));

function security (spawn: number) {
	if (spawn == 1) {
		createStableDoor(53.5, 70, false, world, map);
		createStableDoor(48.5, 79, false, world, map);
		createStableDoor(42.5, 84, false, world, map);
		createStableDoor(48.5, 84, false, world, map);
		add(entities.aaaaaaaaaaStableWallNormal(31.000, 79.000));
		add(entities.aaaaaaaaaaStableWallNormal(34.000, 79.000));
		add(entities.aaaaaaaaaaStableWallNormal(40.000, 79.000));
		add(entities.aaaaaaaaaaStableWallNormal(37.000, 79.000));
		add(entities.stableWallSingle(40.500, 84.000));
		add(entities.stableWallSingle(44.500, 84.000));
		add(entities.stableWallSingle(45.500, 84.000));
		add(entities.stableWallSide(40.000, 81.000));
		add(entities.stableWallSide(37.000, 81.000));
		add(entities.stableWallSide(34.000, 81.000));
		add(entities.stableWallSide(31.000, 81.000));
		add(entities.aaaaaaaaaaStableWallNormal(43.000, 79.000));
		add(entities.stableWallSingle(46.500, 79.000));
		add(entities.stableWallSingle(46.500, 84.000));
		add(entities.stableWallSingle(50.500, 79.000));
		add(entities.stableWallTop(41.500, 84.000));
		add(entities.stableWallTop(44.500, 84.000));
		add(entities.stableWallTop(47.500, 84.000));
		add(entities.stableWallHalfLeft(31.500, 87.000));
		add(entities.stableWallHalfRight(44.500, 87.000));
		add(entities.stableWallSingle(50.500, 84.000));
		add(entities.stableWallSideBehind(51.000, 83.875));
		add(entities.stableWallSideNoCollider(51, 81));
		add(entities.stableWallSideShort(51, 82));
		add(entities.stableWallSideShort(51, 83));
		add(entities.aaaaaaaaaaStableWallNormal(51.000, 79));
		add(entities.aaaaaaaaaaStableWallNormal(54.000, 79));
		add(entities.stableWallSide(31.000, 84.000));
		add(entities.stableWallSide(31.000, 86.000));
		add(entities.stableWallSide(34.000, 83.000));
		add(entities.stableWallSide(37.000, 83.000));
		add(entities.stableWallSide(40.000, 83.000));
		add(entities.stableWallSide(40.000, 86.000));
		add(entities.stableWallSide(31.000, 89.000));
		add(entities.stableWallHalf(33.500, 87.000));
		add(entities.stableWallHalf(36.500, 87.000));
		add(entities.stableWallHalf(39.500, 87.000));
		add(entities.stableWallHalf(42.500, 87.000));
		add(entities.stableWallMiddleCenterBottom(36.875, 84.000));
		add(entities.stableWallMiddleCenterBottom(33.875, 83.958));
		add(entities.stablecagenew1(33.000, 84.000));
		add(entities.stablecagenew1(36.000, 84.000));
		add(entities.stablecagenew1(39.000, 84.000));
		add(entities.stableWallTopLeft(31.000, 79.000));
		add(entities.stableWallMiddleSideLeft(40.000, 84.000));
		add(entities.stableWallMiddleSideLeft(31.000, 87.000));
		add(entities.stableWallMiddleSideRight(51.000, 84.000));
		add(entities.stableWallMiddleSideRight(57.000, 79.000));
		add(entities.stableWallMiddleBottomNoCollision(46.000, 79.000));
		add(entities.stableWallMiddleTop(51.000, 79.000));
		placeInRow(33, 79, 8, 3, entities.stableWallTop, add);
		add(entities.aaaaaaaaaaStableWallNormal(46.000, 70.000));
		add(entities.aaaaaaaaaaStableWallNormal(49.000, 70.000));
		add(entities.stableWallSingleNoCover(55.500, 70.000));
		add(entities.stableWallSingleNoCover(56.500, 70.000));
		add(entities.stableWallTop(48.000, 70.000));
		add(entities.stableWallTop(51.000, 70.000));
		add(entities.stableWallTop(54.000, 70.000));
	}
}

function school (spawn: number) {
	if (spawn == 1) {
	createStableDoor(13.5 + schoolX, 25 + schoolY, false, world, map);
	add(entities.aaaaaaaaaaStableWallNormal(3.000 + schoolX, 25.000 + schoolY));
	add(entities.aaaaaaaaaaStableWallNormal(6.000 + schoolX, 25.000 + schoolY));
	add(entities.aaaaaaaaaaStableWallNormal(9.000 + schoolX, 25.000 + schoolY));
	add(entities.stableWallSingle(15.5 + schoolX, 25.000 + schoolY));
	add(entities.stableWallSingle(16.5 + schoolX, 25.000 + schoolY));
	add(entities.kuler(16.4375 + schoolX, 25.875 + schoolY));
	add(entities.testBoard(6.65625 + schoolX, 25 + schoolY));
	add(entities.stellar1metal(3.96875 + schoolX, 25.625 + schoolY));
	add(entities.shelterBooks1(3.96875 + schoolX, 25.625 + schoolY));
	add(entities.shelterBooks2(3.96875 + schoolX, 25.625 + schoolY));
	add(entities.shelterBooks3(3.96875 + schoolX, 25.625 + schoolY));
	add(entities.testCarpet(7 + schoolX, 33 + schoolY));
	add(entities.testCubes(8.281 + schoolX, 34.167 + schoolY));
	add(entities.testBall(9.3125 + schoolX, 35.5 + schoolY));
	add(entities.testBlocks(5.781 + schoolX, 35.417 + schoolY));
	const q = 1.25;
	const w = 2.75;
	add(entities.table3metal(5 + schoolX, 27 + schoolY));
	add(entities.testSit(5 + schoolX, 27.75 + schoolY));
	add(entities.table3metal(5 + q + schoolX, 27 + schoolY));
	add(entities.testSit(5 + q + schoolX, 27.75 + schoolY));
	add(entities.table3metal(7.46875 + schoolX, 26.96 + schoolY));
	add(entities.testSit(5 + q*2 + schoolX, 27.75 + schoolY));
	add(entities.table3metal(5 + q*3 + schoolX, 27 + schoolY));
	add(entities.testSit(8.6875 + schoolX, 27.84 + schoolY));
	add(entities.table3metal(5 + q*4 + schoolX, 27 + schoolY));
	add(entities.testSit(10.03125 + schoolX, 27.75 + schoolY));
	add(entities.table3metal(5 + q*5 + schoolX, 27 + schoolY));
	add(entities.testSit(5 + q*5 + schoolX, 27.75 + schoolY));
	add(entities.table3metal(5 + schoolX, 27 + w + schoolY));
	add(entities.testSit(5 + schoolX, 27.75 + w + schoolY));
	add(entities.table3metal(5 + q + schoolX, 27 + w + schoolY));
	add(entities.testSit(6.28125 + schoolX, 30.3 + schoolY));
	add(entities.table3metal(5 + q*2 + schoolX, 27 + w + schoolY));
	add(entities.testSit(5 + q*2 + schoolX, 27.75 + w + schoolY));
	add(entities.table3metal(5 + q*3 + schoolX, 27 + w + schoolY));
	add(entities.testSit(5 + q*3 + schoolX, 27.75 + w + schoolY));
	add(entities.table3metal(5 + q*4 + schoolX, 29.46 + schoolY));
	add(entities.testSit(5 + q*4 + schoolX, 27.75 + w + schoolY));
	add(entities.table3metal(5 + q*5 + schoolX, 27 + w + schoolY));
	add(entities.testSit(11.28125 + schoolX, 27.75 + w + schoolY));
	add(entities.posterholderSafe(5 + schoolX, 25 + schoolY));
	add(entities.posterSafeTall(5 + schoolX, 25 + schoolY));

	add(entities.table1metal(16.21875 + schoolX, 28.5 + schoolY));
	add(entities.table1metal(16.21875 + schoolX, 30 + schoolY));
	add(entities.table1metal(16.21875 + schoolX, 31.5 + schoolY));
	add(entities.table1metal(16.21875 + schoolX, 33 + schoolY));
	add(entities.terminal1left(16.21875 + schoolX, 28.542 + schoolY));
	add(entities.terminal1left(16.21875 + schoolX, 30.05 + schoolY));
	add(entities.terminal1left(16.21875 + schoolX, 31.542 + schoolY));
	add(entities.terminal1left(16.21875 + schoolX, 33.05 + schoolY));

	add(entities.testSit(15.0625 + schoolX, 28.75 + schoolY));
	add(entities.testSit(15.125 + schoolX, 30.125 + schoolY));
	add(entities.testSit(15 + schoolX, 31.75 + schoolY));
	add(entities.testSit(15.0625 + schoolX, 33.25 + schoolY));
}
};

function lab (spawn: number) {
	if (spawn == 1) {
	add(entities.aaaaaaaaaaStableWallNormal(22.000 + labX, 7.000 + labY));
	add(entities.aaaaaaaaaaStableWallNormal(25.000 + labX, 7.000 + labY));
	add(entities.aaaaaaaaaaStableWallNormal(28.000 + labX, 7.000 + labY));
	add(entities.aaaaaaaaaaStableWallNormal(31.000 + labX, 7.000 + labY));
	add(entities.stableWallSingleNoCover(34.500 + labX, 7.000 + labY));
	add(entities.stableWallSingleNoCover(35.500 + labX, 7.000 + labY));
	placeInRow(23.5 + labX, 11 + labY, 4, 3, entities.stableWallTop, add);
	add(entities.stableWallTop(34.5 + labX, 11 + labY));
	createStableDoor(24.5 + labX, 11 + labY, false, world, map);
	add(entities.stableWindowLeft(27.000 + labX, 11.000 + labY));
	add(entities.stableWindow1(28.000 + labX, 11.000 + labY));
	add(entities.stableWindow2(29.000 + labX, 11.000 + labY));
	add(entities.stableWindow1(30.000 + labX, 11.000 + labY));
	add(entities.stableWindow2(31.000 + labX, 11.000 + labY));
	add(entities.stableWindow2(32.000 + labX, 11.000 + labY));
	add(entities.stableWindowRight(33.000 + labX, 11.000 + labY));
	add(entities.stableWallSingle(34.500 + labX, 11.000 + labY));
	add(entities.stableWallSingle(35.500 + labX, 11.000 + labY));
	add(entities.stableWallSingle(26.500 + labX, 11.000 + labY));
	add(entities.stableWallSingle(22.500 + labX, 11.000 + labY));

	add(entities.stableLabCabinet(33.500 + labX, 7.083 + labY));
	add(entities.stableLabMachine1(22.5 + labX, 7 + labY));
	add(entities.stableLabMachine2(24.25 + labX, 7 + labY));
	add(entities.stableLabTable(27.21875 + labX, 12 + labY));
	add(entities.stableLabMicroscope(31.84375 + labX, 12 + labY));
	add(entities.stableLabShelf(29.250 + labX, 7.042 + labY));
	add(entities.stableLabShelf(27 + labX, 7.042 + labY));
	add(entities.stableLabShelfStuff(27.25 + labX, 7.042 + labY));
	add(entities.stableLabWhiteboard(31.46875 + labX, 11.125 + labY));
	add(entities.stableLabTable(31.28125 + labX, 12 + labY));
	add(entities.stableLabCabinetHanging(31.40625 + labX, 7 + labY));
	add(entities.stableLabCabinetHanging(33.84375 + labX, 11 + labY));
	add(entities.stableLabGorelka(28.75 + labX, 12 + labY));
	add(entities.stableLabGoggles(32.75 + labX, 12 + labY));
	add(entities.stableLabPotion1Green(31.5 + labX, 12 + labY));
	add(entities.stableLabPotion1Red(27.5 + labX, 12 + labY));
	add(entities.stableLabPotionMixing(27.75 + labX, 12 + labY));
	add(entities.stableLabPotion2Yellow(31.75 + labX, 12.125 + labY));
	add(entities.stableLabPotion2Red(29.469 + labX, 7.083 + labY));
	add(entities.stableLabPotion1Yellow(29.813 + labX, 7.208 + labY));
	add(entities.stableLabPotion3Green(33.25 + labX, 12 + labY));
	add(entities.stableLabPencil(33.25 + labX, 12.84 + labY));
	add(entities.clipboardLying2(33.25 + labX, 12.333 + labY));
	add(entities.clipboardLying3(29.594 + labX, 7.042 + labY));
	add(entities.stableLabPencil2(29.813 + labX, 7.042 + labY));

	add(entities.stableLabMachine2Anim1(26 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim2A(25.96875 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim2B(25.21875 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim3A(24.625 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim3B(24.9375 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim3C(25.03125 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim3D(23.75 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim4(24.9375 + labX, 7 + labY));
	add(entities.stableLabMachine2Anim5(24.46875 + labX, 7 + labY));
}
};

function pool (spawn: number) {
	if (spawn == 1) {
	const extraX = 3;
	const extraY = 18;
	createStableDoor(30.5 + poolX, 48 + poolY, false, world, map);
	placeInRow(33 + poolX, 38.25 + poolY, 6, 1, entities.stablePoolWatertile, add);
	placeInColumn(39 + poolX, 38.25 + poolY, 6, 1, entities.stablePoolWatertileBorder, add);
	add(entities.stablePoolLadder(31.094 + poolX + extraX, 20.667 + poolY + extraY));
	add(entities.stablePoolDivingBoard(29.281 + poolX + extraX, 23.958 + poolY + extraY));
	add(entities.collider125x2(29.375 + poolX + extraX, 21.875 + poolY + extraY));
	add(entities.collider125x2(29.375 + poolX + extraX, 24.625 + poolY + extraY));
	add(entities.collider125x4(35.125 + poolX + extraX, 21.875 + poolY + extraY));
	add(entities.collider4x1(29.375 + poolX + extraX, 20.875 + poolY + extraY));
	add(entities.collider4x1(32.625 + poolX + extraX, 20.875 + poolY + extraY));
	add(entities.collider4x1(29.375 + poolX + extraX, 25.875 + poolY + extraY));
	add(entities.collider4x1(32.625 + poolX + extraX, 25.875 + poolY + extraY));
	add(entities.aaaaaaaaaaStableWallNormal(38.000 + poolX, 37.000 + poolY));
	add(entities.aaaaaaaaaaStableWallNormal(35.000 + poolX, 37.000 + poolY));
	add(entities.aaaaaaaaaaStableWallNormal(32.000 + poolX, 37.000 + poolY));
	add(entities.aaaaaaaaaaStableWallNormal(29.000 + poolX, 37.000 + poolY));
	add(entities.stableWallSingle(28.500 + poolX, 37.000 + poolY));
	add(entities.stableWallSingle(28.500 + poolX, 48.000 + poolY));
	add(entities.aaaaaaaaaaStableWallNormal(32.000 + poolX, 48.000 + poolY));
	add(entities.aaaaaaaaaaStableWallNormal(35.000 + poolX, 48.000 + poolY));
	add(entities.aaaaaaaaaaStableWallNormal(38.000 + poolX, 48.000 + poolY));

	add(entities.locker1metal(28.438 + poolX, 37.542 + poolY));
	add(entities.locker2metal(29.063 + poolX, 37.542 + poolY));
	add(entities.locker1metal(29.719 + poolX, 37.542 + poolY));
	add(entities.locker1metal(30.375 + poolX, 37.542 + poolY));
	add(entities.locker2metal(31.03125 + poolX, 37.542 + poolY));
	add(entities.locker1metal(31.6875 + poolX, 37.542 + poolY));

	add(entities.locker1metalside(28.438 + poolX, 38.083333333333336 + poolY));
	add(entities.locker1metalside(28.438 + poolX, 38.958333333333336 + poolY));
	add(entities.locker1metalside(28.438 + poolX, 39.833333333333336 + poolY));
	add(entities.stableWallSide(28.000 + poolX, 39.000 + poolY));
	add(entities.stableWallSide(28.000 + poolX, 42.000 + poolY));
	add(entities.stableWallSide(28.000 + poolX, 45.000 + poolY));
	add(entities.stableWallSide(41.000 + poolX, 39.000 + poolY));
	add(entities.stableWallSide(41.000 + poolX, 45.000 + poolY));
	add(entities.stableWallSide(41.000 + poolX, 42.000 + poolY));
	add(entities.stableWallSide(41.000 + poolX, 48.000 + poolY));
	add(entities.stableWallSide(28.000 + poolX, 48.000 + poolY));
	add(entities.stableWallTop(32.500 + poolX, 37.000 + poolY));
	add(entities.stableWallTop(35.500 + poolX, 37.000 + poolY));
	add(entities.stableWallTop(29.500 + poolX, 37.000 + poolY));
	add(entities.stableWallTop(38.500 + poolX, 37.000 + poolY));
}
};

function overmare (spawn: number) {
	if (spawn == 1) {
	createStableDoor(38.5 + overmareX, 28 + overmareY, false, world, map);
	createStableDoor(38.5 + overmareX,  22 + overmareY, false, world, map);

	add(entities.npcOvermareTable(31.563 + overmareX, 23.292 + overmareY));
	add(entities.npcOvermareChair(31.188 + overmareX, 22.875 + overmareY));
	add(entities.stableWindowLeft(27.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWindowLeft(33.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWindowRight(29.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWindowRight(35.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWindow1(28.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWindow2(34.000 + overmareX, 22.000 + overmareY));
	add(entities.aaaaaaaaaaStableWallNormal(30.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWindowLeft(27.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindow1(28.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindowRight(35.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindow1(29.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindow1(30.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindow1(31.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindow1(32.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindow1(34.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWindow1(33.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWallSide(27.000 + overmareX, 24.000 + overmareY));
	add(entities.stableWallSide(27.000 + overmareX, 27.000 + overmareY));
	add(entities.stableWallSide(27.000 + overmareX, 30.000 + overmareY));
	add(entities.stableWallSide(36.000 + overmareX, 24.000 + overmareY));
	add(entities.stableWallSideShortNoCollider(36.000 + overmareX, 27.000 + overmareY));
	add(entities.stableWallSide(41.000 + overmareX, 24.000 + overmareY));
	add(entities.stableWallSide(41.000 + overmareX, 27.000 + overmareY));
	add(entities.stableWallSide(41.000 + overmareX, 30.000 + overmareY));
	add(entities.stableWallMiddleCenterBottom(35.875 + overmareX, 24.958 + overmareY));
	add(entities.stellar1metal(27.906 + overmareX, 22.67 + overmareY));
	add(entities.table1metal(35.313 + overmareX, 22.042 + overmareY));
	add(entities.table1metal(35.313 + overmareX, 23.167 + overmareY));
	add(entities.terminal1left(35.281 + overmareX, 23.208 + overmareY));
	add(entities.terminal1left(35.313 + overmareX, 22.125 + overmareY));
	add(entities.posterHardworkTall(31.500 + overmareX, 22.000 + overmareY));
	add(entities.posterholderwork(31.500 + overmareX, 22.000 + overmareY));
	add(entities.stableWallSingle(36.500 + overmareX, 22.000 + overmareY));
	add(entities.stableWallSingle(36.500 + overmareX, 28.000 + overmareY));
	add(entities.stableWallSideBehindNoCollider(36.000 + overmareX, 27.958 + overmareY));
	add(entities.stableWallTop(28.500 + overmareX, 22.000 + overmareY));
	add(entities.stableWallTop(31.500 + overmareX, 22.000 + overmareY));
	add(entities.stableWallTop(34.500 + overmareX, 22.000 + overmareY));
	add(entities.stableWallTop(37.500 + overmareX, 22.000 + overmareY));
	add(entities.stableWallTop(28.500 + overmareX, 28.000 + overmareY));
	add(entities.stableWallTop(31.500 + overmareX, 28.000 + overmareY));
	add(entities.stableWallTop(34.500 + overmareX, 28.000 + overmareY));
	add(entities.stableWallTop(37.500 + overmareX, 28.000 + overmareY));
	add(entities.stableWallTopLeft(27.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWallTopRight(41.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWallTop(39.500 + overmareX, 22.000 + overmareY));
	add(entities.stableWallTop(39.500 + overmareX, 28.000 + overmareY));
	add(entities.stableWallSingle(40.500 + overmareX, 28.000 + overmareY));
	add(entities.stableWallSingle(40.500 + overmareX, 22.000 + overmareY));
	add(entities.benchMetal(40.500 + overmareX, 22.083 + overmareY));
	add(entities.benchMetal(40.500 + overmareX, 24.375 + overmareY));
	add(entities.flowerpot1(36.500 + overmareX, 22.083 + overmareY));
	add(entities.table1metal(36.594 + overmareX, 22.042 + overmareY));
	add(entities.stableWallMiddleSideLeft(27.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWallMiddleSideRight(41.000 + overmareX, 28.000 + overmareY));
	add(entities.stableWallMiddleTop(36.000 + overmareX, 22.000 + overmareY));
	add(entities.stableWallMiddleBottomNoCollision(36.000 + overmareX, 28.000 + overmareY));
}
};

function treadmillLeft (x: number, y:number, slow=false) {
	if (slow) {
		add(entities.stableGymTreadmillAnimated2Left(x + 0.8125, y - 0.125));
	} else { 
		add(entities.stableGymTreadmillAnimated1Left(x + 0.8125, y - 0.125));
	}
	add(entities.stableGymTreadmillBehindLeft(x, y));
	add(entities.stableGymTreadmillFloorLeft(x  + 0.03125, y - 0.5));
	add(entities.stableGymTreadmillTopLeft(x + 0.03125, y + 1));
}
function treadmillRight (x: number, y:number, slow=false) {
	if (slow) {
		add(entities.stableGymTreadmillAnimated2Right(x + 0.8125, y - 0.125));
	} else { 
		add(entities.stableGymTreadmillAnimated1Right(x + 0.8125, y - 0.125));
	}
	add(entities.stableGymTreadmillBehindRight(x, y));
	add(entities.stableGymTreadmillFloorRight(x  + 0.03125, y - 0.5));
	add(entities.stableGymTreadmillTopRight(x + 0.03125, y + 1));
}



function gym (spawn: number) {
	if (spawn == 1) {
		createStableDoor(39.5, 57, false, world, map);
		placeInRow(38, 68, 11, 1, entities.stableWindow1, add);
		add(entities.aaaaaaaaaaStableWallNormal(41.000, 57.000));
		add(entities.aaaaaaaaaaStableWallNormal(44.000, 57.000));
		add(entities.aaaaaaaaaaStableWallNormal(47.000, 57.000));
		add(entities.stableWindowLeft(37.000, 68.000));
		add(entities.stableWindowRight(49.000, 68.000));
		add(entities.stableWallMiddleSideLeft(37.000, 68.000));
		add(entities.stableWallMiddleSideLeft(37.000, 57.000));
		add(entities.stableWallMiddleSideRight(50.000, 57.000));
		add(entities.stableWallMiddleSideRight(50.000, 68.000));
		add(entities.stableWallSide(37.000, 59.000));
		add(entities.stableWallSide(37.000, 62.000));
		add(entities.stableWallSide(37.000, 65.000));
		add(entities.stableWallSide(50.000, 59.000));
		add(entities.stableWallSide(50.000, 62.000));
		add(entities.stableWallSide(50.000, 65.000));
		add(entities.stableWallSideShort(37.000, 66.000));
		add(entities.stableWallSideShort(50.000, 66.000));
		add(entities.stableWallSideShort(50.000, 67.000));
		add(entities.stableWallSideShort(37.000, 67.000));
		add(entities.stableWallSideBehind(37.000, 68.000));
		add(entities.stableWallSideBehind(50.000, 68.000));
		add(entities.stableWallTop(39.000, 68.000));
		add(entities.stableWallTop(42.000, 68.000));
		add(entities.stableWallTop(45.000, 68.000));
		add(entities.stableWallTop(48.000, 68.000));
		add(entities.stableWallSingle(37.500, 57.000));
		add(entities.stableWallTop(39.000, 57.000));
		add(entities.stableWallTop(42.000, 57.000));
		add(entities.stableWallTop(45.000, 57.000));
		add(entities.stableWallTop(48.000, 57.000));

		add(entities.stableGymWeight2Table(47.000, 57.125));
		add(entities.stableGymWeight2Table(44.469, 57.125));
		add(entities.stableGymWeight2Weight(46.969, 57.375));
		add(entities.stableGymWeight2Weight(44.438, 57.375));
		add(entities.stableGymWeight1(42.375, 57.125));
		add(entities.stableGymWeight1(49.031, 57.125));

		const mem = 1.75;
		treadmillLeft(37.75, 66.5-mem*2);
		treadmillLeft(37.75, 66.5-mem, true);
		treadmillLeft(37.75, 66.5, true);

		treadmillRight(47, 66.5-mem*3, true);
		treadmillRight(47, 66.5-mem*2, true);
		treadmillRight(47, 66.5-mem, true);
		treadmillRight(47, 66.5, true);	
}
};

function powerroom (spawn: number) {
	if (spawn == 1) {
	placeInRow(47.5 + powerX, 19 + powerY, 4, 3, entities.stableWallNoCover, add);
	add(entities.stableWallSingleNoCover(58.5 + powerX, 19 + powerY));
	add(entities.stableWallSingleNoCover(59.5 + powerX, 19 + powerY));
	add(entities.stablePowerGenerator(47 + powerX, 21 + powerY));
	add(entities.stablePowerGeneratorGlass(47.375 + powerX, 21 + powerY));
	add(entities.stablePowerGeneratorGlass(48.0625 + powerX, 21 + powerY));
	add(entities.stablePowerGeneratorGem(47.375 + powerX, 21 + powerY));
	add(entities.stablePowerGeneratorGem(48.0625 + powerX, 21 + powerY));
	add(entities.stablePowerGenerator(47 + powerX, 24.75 + powerY));
	add(entities.stablePowerGeneratorGlass(47.375 + powerX, 24.75 + powerY));
	add(entities.stablePowerGeneratorGlass(48.0625 + powerX, 24.75 + powerY));
	add(entities.stablePowerGeneratorGem(47.375 + powerX, 24.75 + powerY));
	add(entities.stablePowerGeneratorGem(48.0625 + powerX, 24.75 + powerY));
	add(entities.stablePowerGenerator(47 + powerX, 28.5 + powerY));
	add(entities.stablePowerGeneratorGlass(47.375 + powerX, 28.5 + powerY));
	add(entities.stablePowerGeneratorGlass(48.0625 + powerX, 28.5 + powerY));
	add(entities.stablePowerGeneratorGem(47.375 + powerX, 28.5 + powerY));
	add(entities.stablePowerGeneratorGem(48.0625 + powerX, 28.5 + powerY));
	add(entities.erTech1(50.5 + powerX, 21 + powerY));
	add(entities.erTech6(50.5 + powerX, 24.75 + powerY));
	add(entities.erTech2(50.5 + powerX, 28.5 + powerY));
	add(entities.erTech4(58.87500 + powerX, 22.292 + powerY));
	add(entities.erTech3(58.96875 + powerX, 24.667 + powerY));
	
	add(entities.testMainframe1(56.3125 + powerX, 19.25 + powerY));
	add(entities.testMainframe2(57.0625 + powerX, 19.25 + powerY));
	add(entities.testMainframe1(58.4375 + powerX, 19.25 + powerY));
	add(entities.testMainframe1(59.1875 + powerX, 19.25 + powerY));
	add(entities.terminalStableOnline(52.09375 + powerX, 19 + powerY));
	add(entities.terminalStableOffline(53.09375 + powerX, 19 + powerY));
	add(entities.terminalStableOffline(54.09375 + powerX, 19 + powerY));

	add(entities.testMainframe1(59.500 + powerX, 26.000 + powerY));
	add(entities.testMainframe1(58.750 + powerX, 26.000 + powerY));
	add(entities.testMainframe1(58.000 + powerX, 26.000 + powerY));
	add(entities.testMainframe1(57.156 + powerX, 26.000 + powerY));
	add(entities.testMainframe1(56.375 + powerX, 26.000 + powerY));
	add(entities.testMainframe1(56.344 + powerX, 28.208 + powerY));
	add(entities.testMainframe1(57.094 + powerX, 28.250 + powerY));
	add(entities.testMainframe1(57.875 + powerX, 28.250 + powerY));
	add(entities.testMainframe1(58.656 + powerX, 28.250 + powerY));
	add(entities.testMainframe1(59.469 + powerX, 28.292 + powerY));
	add(entities.testMainframe1(56.344 + powerX, 24.792 + powerY));
	add(entities.testMainframe1(57.094 + powerX, 24.792 + powerY));
	add(entities.testMainframe1(57.844 + powerX, 24.750 + powerY));
	add(entities.testMainframe1(58.625 + powerX, 24.792 + powerY));
	add(entities.testMainframe1(59.469 + powerX, 24.833 + powerY));
}
};

function library (spawn: number) {
	if (spawn == 1) {
		add(entities.aaaaaaaaaaStableWallNormal(52.000, 40.000));
		add(entities.aaaaaaaaaaStableWallNormal(55.000, 40.000));
		add(entities.aaaaaaaaaaStableWallNormal(49.000, 36.000));
		add(entities.stableWallSingleNoCover(45.500, 40.000));
		add(entities.stableWallSingleNoCover(46.500, 40.000));
		add(entities.stableWallSingleNoCover(47.500, 36.000));
		add(entities.stableWallSingleNoCover(48.500, 36.000));
		add(entities.stableWallSingleNoCover(58.500, 40.000));
		add(entities.stableWallSingleNoCover(59.500, 40.000));
		add(entities.stableWallSideBehind(52.000, 40.000));
		add(entities.stableWallSideBehind(47.000, 40.000));
		add(entities.stableWallSide(47.000, 39.000));
		add(entities.stableWallSide(52.000, 39.000));
		add(entities.stableWallSideShort(52.000, 36.000));
		add(entities.stableWallSideShort(47.000, 36.000));
		add(entities.stableWallTopLeft(47.000, 36.000));
		add(entities.stableWallTopRight(52.000, 36.000));
		add(entities.stableWallTop(49.000, 36.000));
		add(entities.stableWallTopShort(51.000, 36.000));
		add(entities.stableWallTop(54.000, 40.000));
		add(entities.stableWallTop(57.000, 40.000));
		add(entities.stableWallTopShort(59.000, 40.000));
		add(entities.stableWallMiddleSideLeft(52.000, 40.000));
		add(entities.stableWallMiddleSideRight(47.000, 40.000));
		add(entities.stableWallTopLeft(45.000, 40.000));
		add(entities.stableWallTopRight(60.000, 40.000));
		add(entities.stableWallTopShort(46.000, 40.000));
		add(entities.stableWallSide(45.000, 42.000));
		add(entities.stableWallSide(45.000, 45.000));
		add(entities.stableWallSide(45.000, 48.000));
		add(entities.stableWallSide(60.000, 42.000));
		add(entities.stableWallSide(60.000, 45.000));
		add(entities.stableWallSide(60.000, 48.000));
		add(entities.stableWallSideBehind(45.000, 49.000));
		add(entities.stableWallSideBehind(60.000, 49.000));
	}
};

function watertreatment (spawn: number) {
	if (spawn == 1) {
	}
};

function garden (spawn: number) {
	if (spawn == 1) {
		placeInRow(4, 71, 14, 1, entities.stableWindow1, add);
		placeInRow(23, 71, 5, 1, entities.stableWindow1, add);
		placeInRow(5, 71, 8, 3, entities.stableWallTop, add);
		placeInColumn(3, 61, 4, 3, entities.stableWallSide, add);

		createStableDoor(20.5, 71, false, world, map);

		add(entities.aaaaaaaaaaStableWallDiag1(3.000, 59.000));
		add(entities.aaaaaaaaaaStableWallDiag2(17.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(6.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(7.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(8.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(9.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(10.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(11.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(12.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(13.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(14.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(15.000, 59.000));
		add(entities.aaaaaaaaaaStableWall(16.000, 59.000));
		add(entities.aaaaaaaaaaStableWallNormal(22.000, 63.000));

		add(entities.stableWindowLeft(3.000, 71.000));
		add(entities.stableWindowLeft(22.000, 71.000));
		add(entities.stableWindowRight(28.000, 71.000));
		add(entities.stableWindowRight(18.000, 71.000));
		add(entities.stableWallSingleNoCover(20.500, 59.000));
		add(entities.stableWallSingleNoCover(21.500, 59.000));
		add(entities.ventFanOn(5.500, 59.000));
		add(entities.ventFanOn(11.500, 59.000));
		add(entities.ventFanOn(17.500, 59.000));
		add(entities.aaaaaaaaaaStableWallNormal(25.000, 63.000));
		add(entities.neonStable1(14.500, 59.000));
		add(entities.neonStable1(8.500, 59.000));
		add(entities.ventFanOn(23.500, 63.000));
		add(entities.stableWallSingle(28.500, 63.000));
		add(entities.neonStable1(25.500, 63.000));
		add(entities.neonStable1(27.500, 63.000));
		add(entities.terminal2Green(26.094, 63.000));
		add(entities.stableWallSide(22.000, 61.000));
		add(entities.stableWallSideShort(22.000, 62.000));
		add(entities.stableWallSideBehind(22.000, 63.000));
		add(entities.aaaaaaaaaaStableWallDiagCorner(3, 59));
		add(entities.locker2metal(18.90625, 59.458));
		add(entities.locker2metal(19.563, 59.458));
		add(entities.locker1metal(20.219, 59.458));
		add(entities.locker2metal(20.875, 59.458));
		add(entities.locker1metal(21.53125, 59.458));
		add(entities.locker1metalside(21.53125, 59.958333333333336));
		add(entities.locker1metalside(21.53125, 60.833333333333336));
		add(entities.locker1metalside(21.53125, 61.708333333333336));
		add(entities.stellar1metal(4.031, 70.750));
		add(entities.table2metal(4.031, 59.042));
		add(entities.table1metal(3.750, 63.125));
		add(entities.aaaaaaaaaaPochva5(4.844, 64.375));
		add(entities.aaaaaaaaaaPochva6(4.844, 64.375));
		add(entities.aaaaaaaaaaLeika2(4.219, 64.917));
		add(entities.terminal1up(3.750, 63.167));
		add(entities.terminal1down(3.781, 59.958));
		add(entities.clipboardLying3(4.500, 60.333));

		add(entities.aaaaaaaaaaPochva5(23.844, 63.708));
		add(entities.aaaaaaaaaaPochva6(23.906, 63.708));
		add(entities.aaaaaaaaaaPochva5(22.813, 63.667));
		add(entities.aaaaaaaaaaPochva2(23.875, 64.500));
		add(entities.aaaaaaaaaaPochva5(8.813, 67.917));
		add(entities.aaaaaaaaaaPochva2(9.719, 67.67));
		add(entities.aaaaaaaaaaLeika1(23.063, 64.250));
		add(entities.aaaaaaaaaaLeika1(12.125, 60.542));
		add(entities.aaaaaaaaaaLeika3(6.53125, 70.67));
		add(entities.aaaaaaaaaaLeika4(16.438, 63.583));
		add(entities.aaaaaaaaaaLeika4(7.344, 70.625));
		
		const keks = 3.54166666667;
		const applesX1 = 5.84375;
		const applesX2 = 8.09375;
		const applesX3 = 10.34375;
		const applesX4 = 12.6875;
		const applesX5 = 14.84375;
		const applesX6 = 17;
		const applesY1 = 60;
		const applesY2 = 60+keks;
		const applesY3 = 60+keks*2;
		const applesY4 = 60+keks*3;

		add(entities.aaaaaaaaaaZemlya1(7.000, 60));
		add(entities.aaaaaaaaaaZemlya1(11.500, 60));
		add(entities.aaaaaaaaaaZemlya1(16.000, 60));

		add(entities.aaaaaaaaaaZemlya1(7.000, 60+keks));
		add(entities.aaaaaaaaaaZemlya1(11.500, 60+keks));
		add(entities.aaaaaaaaaaZemlya1(16.000, 60+keks));

		add(entities.aaaaaaaaaaZemlya1(7.000, 60+keks*2));
		add(entities.aaaaaaaaaaZemlya1(11.500, 60+keks*2));
		add(entities.aaaaaaaaaaZemlya1(16.000, 60+keks*2));

		add(entities.aaaaaaaaaaZemlya1(7.000, 60+keks*3));
		add(entities.aaaaaaaaaaZemlya1(11.500, 60+keks*3));
		add(entities.aaaaaaaaaaZemlya1(16.000, 60+keks*3));

		add(entities.aaaaaaaaaaZemlya2(28.000, 63.000));
		add(entities.aaaaaaaaaaZemlya2(25.000, 63.000));



		add(entities.aaaaaaaaaaTree1A(applesX1, applesY1));
		add(entities.aaaaaaaaaaApples11(applesX1, applesY1));
		add(entities.aaaaaaaaaaTree2A(applesX2, applesY1));
		add(entities.aaaaaaaaaaApples23(applesX2, applesY1));
		add(entities.aaaaaaaaaaTree3B(applesX3, applesY1));
		add(entities.aaaaaaaaaaApples31(applesX3, applesY1));
		add(entities.aaaaaaaaaaTree1A(applesX4, applesY1));
		add(entities.aaaaaaaaaaApples12(applesX4, applesY1));
		add(entities.aaaaaaaaaaTree2C(applesX5, applesY1));
		add(entities.aaaaaaaaaaApples21(applesX5, applesY1));
		add(entities.aaaaaaaaaaTree3B(applesX6, applesY1));
		add(entities.aaaaaaaaaaApples31(applesX6, applesY1));

		add(entities.aaaaaaaaaaTree3B(applesX1, applesY2));
		add(entities.aaaaaaaaaaApples31(applesX1, applesY2));
		add(entities.aaaaaaaaaaTree1A(applesX2, applesY2));
		add(entities.aaaaaaaaaaApples13(applesX2, applesY2));
		add(entities.aaaaaaaaaaTree2B(applesX3, applesY2));
		add(entities.aaaaaaaaaaApples22(applesX3, applesY2));
		add(entities.aaaaaaaaaaTree3B(applesX4, applesY2));
		add(entities.aaaaaaaaaaApples33(applesX4, applesY2));
		add(entities.aaaaaaaaaaTree1A(applesX5, applesY2));
		add(entities.aaaaaaaaaaApples12(applesX5, applesY2));
		add(entities.aaaaaaaaaaTree2B(applesX6, applesY2));
		add(entities.aaaaaaaaaaApples21(applesX6, applesY2));

		add(entities.aaaaaaaaaaTree2A(applesX1, applesY3));
		add(entities.aaaaaaaaaaApples21(applesX1, applesY3));
		add(entities.aaaaaaaaaaTree3B(applesX2, applesY3));
		add(entities.aaaaaaaaaaApples33(applesX2, applesY3));
		add(entities.aaaaaaaaaaTree1A(applesX3, applesY3));
		add(entities.aaaaaaaaaaApples12(applesX3, applesY3));
		add(entities.aaaaaaaaaaTree3C(applesX4, applesY3));
		add(entities.aaaaaaaaaaApples32(applesX4, applesY3));
		add(entities.aaaaaaaaaaTree3A(applesX5, applesY3));
		add(entities.aaaaaaaaaaApples33(applesX5, applesY3));
		add(entities.aaaaaaaaaaTree1B(applesX6, applesY3));
		add(entities.aaaaaaaaaaApples11(applesX6, applesY3));


		add(entities.aaaaaaaaaaTree1B(applesX1, applesY4));
		add(entities.aaaaaaaaaaApples11(applesX1, applesY4));
		add(entities.aaaaaaaaaaTree2A(applesX2, applesY4));
		add(entities.aaaaaaaaaaApples21(applesX2, applesY4));
		add(entities.aaaaaaaaaaTree2C(applesX3, applesY4));
		add(entities.aaaaaaaaaaApples22(applesX3, applesY4));
		add(entities.aaaaaaaaaaTree1B(applesX4, applesY4));
		add(entities.aaaaaaaaaaApples13(applesX4, applesY4));
		add(entities.aaaaaaaaaaTree1A(applesX5, applesY4));
		add(entities.aaaaaaaaaaApples12(applesX5, applesY4));
		add(entities.aaaaaaaaaaTree3B(applesX6, applesY4));
		add(entities.aaaaaaaaaaApples31(applesX6, applesY4));
	}
};

security(1);
school(1);
lab(1);
pool(1);
overmare(1);
gym(1);
garden(1);
powerroom(1);
library(1);
watertreatment(1);

	//elevator
	add(entities.elevatorFloor(19.5, 4.75));
	add(entities.elevatorTop(19.5, 7));

	//door
	const stableElevator = add(entities.stableElevatorOpen(19.5, 7));
	add(entities.elevatorlamp(19.5, 7));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');
	add(entities.triggerHouseDoor(19.5, 7)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
