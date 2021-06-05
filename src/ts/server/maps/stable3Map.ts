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
import { createSignWithText } from '../controllerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable3.json'), 'utf8'));

export function createStable3Map(world: World): ServerMap {
	const map = createServerMap('stable3', MapType.Stable, 8, 7, TileType.None, MapUsage.Public);

	//function addEntities(entities: ServerEntity[]) {
		//return entities.map(add);
	//}

	map.spawnArea = rect(map.height / 2, map.width / 2, 2, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor3', rect(18, 8, 3, 2));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	

	//signs
	add(createSignWithText(10, 30, 'School', `School`, entities.sewerSign));
	add(createSignWithText(27, 17, 'Bedroom?', `Bedroom?`, entities.sewerSign));
	add(createSignWithText(10, 13, '???', `'???',`, entities.sewerSign));
	add(createSignWithText(52, 30, 'Generators/mainframe', `Generators/mainframe`, entities.sewerSign));
	add(createSignWithText(43, 44, 'Computers', `Computers`, entities.sewerSign));
	add(createSignWithText(28, 33, 'Vertical door???', `Vertical door???`, entities.sewerSign));
	//light
	add(entities.neonStable1(6.5, 19));
	add(entities.neonStable1(10.5, 19));
	add(entities.neonStable1(52.5, 33));
	add(entities.neonStable1(57.5, 19));
	add(entities.neonStable1(48.5, 19));
	add(entities.neonStable1(41.5, 33));
	add(entities.neonStable1(42.5, 39));
	add(entities.neonStable2(3.21875, 27));
	add(entities.neonStable2(3.21875, 34));
	add(entities.neonStable3(15.75, 27));
	add(entities.neonStable3(15.75, 34));
	add(entities.neonStable3(15.75, 30.375));
	add(entities.neonStable3(22.75, 10));
	add(entities.neonStable3(22.75, 27));
	add(entities.neonStable3(45.75, 42));
	add(entities.neonStable2(39.21875, 42));
	add(entities.neonStable3(59.75, 36));
	add(entities.neonStable2(16.21875, 17));
	add(entities.neonStable2(16.21875, 27));
	add(entities.neonStable2(16.21875, 34));
	add(entities.neonStable2(16.21875, 10));
	add(entities.neonStable3(22.75, 18));
	add(entities.neonStable1(24.5, 30));

	//walls
	//top
	placeInRow(4.5, 7, 5, 3, entities.stableWallNoCover, world, map);
	placeInRow(22.5, 7, 5, 3, entities.stableWallNoCover, world, map);
	//insides
	placeInRow(4.5, 19, 3, 3, entities.stableWall, world, map);
	placeInRow(4.5, 25, 3, 3, entities.stableWall, world, map);
	placeInRow(40.5, 33, 2, 3, entities.stableWallNoCover, world, map);
	add(entities.stableWallSingleNoCover(45.5, 33));
	placeInRow(46.5, 33, 3, 3, entities.stableWall, world, map);
	createStableDoor(55.5, 33, false, world, map);
	add(entities.stableWall(58.5, 33));
	createStableDoor(13.5, 19, false, world, map);
	add(entities.stableWallSingle(15.5, 19));
	createStableDoor(13.5, 25, false, world, map);
	add(entities.stableWallSingle(15.5, 25));

	placeInRow(40.5, 39, 2, 3, entities.stableWall, world, map);
	placeInRow(40.5, 39, 2, 3, entities.stableWallTop, world, map);
	add(entities.stableWallSingle(45.5, 39));
	add(entities.stableWallTopShort(45.5, 39));

	add(entities.stableWallTopShort(58, 19));
	add(entities.stableWallTopShort(59, 19));

	add(entities.stableWallSingle(23.5, 30));
	add(entities.stableWallSingle(24.5, 30));
	createStableDoor(26.5, 30, false, world, map);

	add(entities.stableWall(37.5, 24));


	add(entities.stableWallHalfLeft(3.5, 35));
	add(entities.stableWallHalfLeft(16.5, 35));
	add(entities.stableWallHalfLeft(29.5, 39));
	add(entities.stableWallHalfLeft(34.5, 48));
	add(entities.stableWallHalfLeft(51.5, 39));

	add(entities.stableWallHalfRight(15.5, 35));
	add(entities.stableWallHalfRight(28.5, 35));
	add(entities.stableWallHalfRight(33.5, 39));
	add(entities.stableWallHalfRight(50.5, 48));
	add(entities.stableWallHalfRight(59.5, 39));

	placeInRow(5.5, 35, 4, 3, entities.stableWallHalf, world, map);
	placeInRow(18.5, 35, 4, 3, entities.stableWallHalf, world, map);
	add(entities.stableWallHalf(31.5, 39));
	placeInRow(36.5, 48, 5, 3, entities.stableWallHalf, world, map);
	placeInRow(53.5, 39, 2, 3, entities.stableWallHalf, world, map);
	add(entities.stableWallHalf(57.5, 39));
	


	//walltops
	placeInRow(4.5, 7, 11, 3, entities.stableWallTop, world, map);
	placeInRow(4.5, 19, 4, 3, entities.stableWallTop, world, map);
	placeInRow(4.5, 25, 4, 3, entities.stableWallTop, world, map);
	placeInRow(40.5, 33, 7, 3, entities.stableWallTop, world, map);
	placeInRow(47.5, 19, 4, 3, entities.stableWallTop, world, map);
	placeInRow(47.5, 19, 4, 3, entities.stableWallTop, world, map);

	placeInColumn(16, 9, 4, 3, entities.stableWallSide, world, map);
	placeInColumn(16, 30, 2, 3, entities.stableWallSide, world, map);
	placeInColumn(3, 9, 10, 3, entities.stableWallSide, world, map);
	placeInColumn(36, 9, 5, 3, entities.stableWallSide, world, map);
	placeInColumn(39, 26, 3, 3, entities.stableWallSide, world, map);
	placeInColumn(46, 21, 4, 3, entities.stableWallSide, world, map);
	placeInColumn(60, 21, 7, 3, entities.stableWallSide, world, map);
	placeInColumn(23, 9, 7, 3, entities.stableWallSide, world, map);
	add(entities.stableWallSide(29, 40));
	add(entities.stableWallSideShort(29, 41));
	

	placeInColumn(34, 44, 3, 3, entities.stableWallSide, world, map);
	placeInColumn(51, 44, 3, 3, entities.stableWallSide, world, map);

	placeInColumn(39, 41, 2, 3, entities.stableWallSide, world, map);
	placeInColumn(46, 41, 2, 3, entities.stableWallSide, world, map);
	add(entities.stableWallMiddleCenterBottom(38.875, 45));
	add(entities.stableWallMiddleCenterBottom(45.875, 45));

	add(entities.stableWallTopShort(15.5, 19));
	add(entities.stableWallTopShort(15.5, 25));
	add(entities.stableWallTopShort(23.5, 30));
	add(entities.stableWallTopShort(24.5, 30));
	add(entities.stableWallTop(26.5, 30));
	add(entities.stableWallSideBehind(16, 19));
	add(entities.stableWallSideBehind(23, 30));
	add(entities.stableWallSideBehind(36, 24));
	add(entities.stableWallSideBehind(39, 33));
	add(entities.stableWallSide(36, 23));
	add(entities.stableWallSide(46, 32));
	add(entities.stableWallSide(23, 29));
	add(entities.stableWallSideShort(3, 37));
	add(entities.stableWallSideShort(16, 34));
	add(entities.stableWallSide(60, 39));
	add(entities.stableWallSideNoCollider(16, 27));
	add(entities.stableWallSide(60, 41));

	add(entities.stableWallTopShortLeft(59.5, 39));
	add(entities.stableWallTopShortLeft(50.5, 48));
	add(entities.stableWallTopShortLeft(33.5, 39));
	add(entities.stableWallTopShortLeft(28.5, 35));
	add(entities.stableWallTopShortLeft(15.5, 35));
	add(entities.stableWallTopShortRight(3.125, 35));
	add(entities.stableWallTopShortRight(16.125, 35));
	add(entities.stableWallTopShortRight(29.125, 39));
	add(entities.stableWallTopShortRight(34.125, 48));
	add(entities.stableWallTopShortRight(51.125, 39));
	add(entities.stableWallTopRight(60, 19));
	add(entities.stableWallTopRight(34, 39));
	add(entities.stableWallTopRight(29, 35));
	add(entities.stableWallTopRight(16, 25));
	add(entities.stableWallTopRight(36, 7));
	add(entities.stableWallTopLeft(3, 7));
	add(entities.stableWallTopLeft(51, 39));
	add(entities.stableWallTopLeft(46, 19));
	add(entities.stableWallMiddleSideRight(60, 33));
	add(entities.stableWallMiddleSideRight(60, 39));
	add(entities.stableWallMiddleSideRight(51, 48));
	add(entities.stableWallMiddleSideRight(16, 19));
	add(entities.stableWallMiddleSideLeft(23, 30));
	add(entities.stableWallMiddleSideLeft(3, 19));
	add(entities.stableWallMiddleSideLeft(3, 25));
	add(entities.stableWallMiddleSideLeft(3, 35));
	add(entities.stableWallMiddleSideLeft(34, 48));
	add(entities.stableWallMiddleSideLeft(29, 39));
	add(entities.stableWallTopRight(39, 24));
	add(entities.stableWallMiddleSideLeft(36, 24));
	add(entities.stableWallMiddleSideLeft(39, 33));
	add(entities.stableWallSideNoCollider(29, 37));
	add(entities.stableWallSideNoCollider(34, 41));
	add(entities.stableWallSideNoCollider(51, 41));
	add(entities.stableWallTopShort(37, 24));
	add(entities.stableWallTopShort(38, 24));
	add(entities.stableWallMiddleSideLeft(34, 48));

	add(entities.stableWallTopLeft(39, 39));
	add(entities.stableWallTopRight(46, 39));


	//gen
	placeInRow(47.5, 19, 4, 3, entities.stableWallNoCover, world, map);
	add(entities.stableWallSingleNoCover(58.5, 19));
	add(entities.stableWallSingleNoCover(59.5, 19));

	//stuffs
	add(entities.testGenerator(48.5, 21));
	add(entities.testGenerator(48.5, 24.5));
	add(entities.testGenerator(48.5, 28));

	add(entities.testMainframe1(56.3125, 19.25));
	add(entities.testMainframe2(57.0625, 19.25));
	add(entities.testMainframe1(58.4375, 19.25));
	add(entities.testMainframe1(59.1875, 19.25));
	add(entities.terminalStableOnline(52.09375, 19));
	add(entities.terminalStableOffline(53.09375, 19));
	add(entities.terminalStableOffline(54.09375, 19));

	add(entities.kuler(15.4375, 25.875));

	add(entities.testBoard(3, 32));

	const q = 1;
	const w = 2;
	const e = 0.75;
	add(entities.testSmol(6.78125, 26.5));
	add(entities.testSit(6.78125 + q, 26.5 - e));
	add(entities.testSmol(8.90625, 26.5));
	add(entities.testSit(8.90625 + q, 26.5 - e));

	add(entities.testSmol(6.78125, 26.5 + w));
	add(entities.testSit(6.78125 + q, 26.5 + w - e));
	add(entities.testSmol(8.90625, 26.5 + w));
	add(entities.testSit(8.90625 + q, 26.5 + w - e));

	add(entities.testSmol(6.78125, 26.5 + w*2));
	add(entities.testSit(6.78125 + q, 26.5 + w*2 - e));
	add(entities.testSmol(8.90625, 26.5 + w*2));
	add(entities.testSit(8.90625 + q, 26.5 + w*2 - e));

	add(entities.testSmol(6.78125, 26.5 + w*3));
	add(entities.testSit(6.78125 + q, 26.5 + w*3 - e));
	add(entities.testSmol(8.90625, 26.5 + w*3));
	add(entities.testSit(8.90625 + q, 26.5 + w*3 - e));

	add(entities.testSmol(6.78125, 26.5 + w*4));
	add(entities.testSit(6.78125 + q, 26.5 + w*4 - e));
	add(entities.testSmol(8.90625, 26.5 + w*4));
	add(entities.testSit(8.90625 + q, 26.5 + w*4 - e));

	add(entities.posterholderSafe(6, 25));
	add(entities.posterholderwork(10, 25));
	add(entities.posterSafeTall(6, 25));
	add(entities.posterHardworkTall(10, 25));

	add(entities.vending1(4.34375, 19.125));
	add(entities.vendingEmpty1(3.78125, 19.125));
	add(entities.vendingEmpty1(4.03125, 19.125));
	add(entities.vendingCola(4.28125, 19.125));
	add(entities.vendingPink(3.78125, 19.125));
	add(entities.vendingPink(4.03125, 19.125));
	add(entities.vendingEmpty2(4.28125, 19.125));
	add(entities.vendingLemon(3.78125, 19.125));
	add(entities.vendingEmpty3(4.03125, 19.125));
	add(entities.vendingLemon(4.28125, 19.125));
	add(entities.vendingGlass(3.5625, 19.125));

	add(entities.benchMetal2(6.75, 19.25));
	add(entities.benchMetal2(10.125, 19.25));

	add(entities.table1metal(15.21875, 28.5));
	add(entities.table1metal(15.21875, 30));
	add(entities.table1metal(15.21875, 31.5));
	add(entities.table1metal(15.21875, 33));
	add(entities.terminal1left(15.21875, 28.542));
	add(entities.terminal1left(15.21875, 30.05));
	add(entities.terminal1left(15.21875, 31.542));
	add(entities.terminal1left(15.21875, 33.05));

	add(entities.testSit(14.0625, 28.75));
	add(entities.testSit(14.0625, 30.25));
	add(entities.testSit(14.0625, 31.75));
	add(entities.testSit(14.0625, 33.25));

	add(entities.cctv1(15.1875, 25));
	add(entities.medkitWall1(8.46875, 19));
	add(entities.intercom(24.5, 30));
	add(entities.cctv1(57.25, 33));
	add(entities.cctv2(5.34375, 19));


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
