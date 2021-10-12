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
	add(createSignWithText(10, 13, 'Garden?', `Garden?`, entities.sewerSign));
	add(createSignWithText(52, 30, 'Generators/mainframe', `Generators/mainframe`, entities.sewerSign));
	add(createSignWithText(43, 44, 'Computers', `Computers`, entities.sewerSign));
	add(createSignWithText(35, 29, 'Utility room?', `Utility room?`, entities.sewerSign));
	//light
	add(entities.neonStable1(6.5, 19));
	add(entities.neonStable1(11.5, 19));
	add(entities.neonStable1(52.5, 33));
	add(entities.neonStable1(57.5, 19));
	add(entities.neonStable1(48.5, 19));
	add(entities.neonStable1(41.5, 33));
	add(entities.neonStable1(42.5, 39));
	add(entities.neonStable2(3.21875, 27));
	add(entities.neonStable2(3.21875, 35.5));
	add(entities.neonStable3(10.75, 35.5));
	add(entities.neonStable3(16.75, 27));
	add(entities.neonStable3(16.75, 34));
	add(entities.neonStable3(21.75, 10));
	add(entities.neonStable3(21.75, 27));
	add(entities.neonStable3(45.75, 42));
	add(entities.neonStable2(39.21875, 42));
	add(entities.neonStable3(59.75, 36));
	add(entities.neonStable2(17.21875, 17));
	add(entities.neonStable2(17.21875, 27));
	add(entities.neonStable2(17.21875, 34));
	add(entities.neonStable2(17.21875, 10));
	add(entities.neonStable3(21.75, 18));
	add(entities.neonStable1(23.5, 31));

	//walls
	//top
	placeInRow(4.5, 7, 5, 3, entities.stableWallNoCover, add);
	placeInRow(22.5, 7, 5, 3, entities.stableWallNoCover, add);
	//insides
	placeInRow(4.5, 19, 3, 3, entities.stableWall, add);
	placeInRow(4.5, 25, 3, 3, entities.stableWall, add);
	placeInRow(40.5, 33, 2, 3, entities.stableWallNoCover, add);
	add(entities.stableWallSingleNoCover(45.5, 33));
	placeInRow(46.5, 33, 3, 3, entities.stableWall, add);
	createStableDoor(55.5, 33, false, world, map);
	add(entities.stableWall(58.5, 33));
	add(entities.stableWallSingle(12.5, 19));
	createStableDoor(14.5, 19, false, world, map);
	add(entities.stableWallSingle(16.5, 19));
	add(entities.stableWallSingle(12.5, 25));
	createStableDoor(14.5, 25, false, world, map);
	add(entities.stableWallSingle(16.5, 25));

	placeInRow(40.5, 39, 2, 3, entities.stableWall, add);
	placeInRow(40.5, 39, 2, 3, entities.stableWallTop, add);
	add(entities.stableWallSingle(45.5, 39));
	add(entities.stableWallTopShort(45.5, 39));

	add(entities.stableWallTopShort(58, 19));
	add(entities.stableWallTopShort(59, 19));

	add(entities.stableWall(23.5, 31));
	createStableDoor(26.5, 31, false, world, map);
	add(entities.stableWallSingle(28.5, 31));

	add(entities.stableWallNoCover(37.5, 24));


	add(entities.stableWallHalfLeft(3.5, 37));
	add(entities.stableWallHalfLeft(11.5, 35));
	add(entities.stableWallHalfLeft(17.5, 35));
	add(entities.stableWallHalfLeft(29.5, 39));
	add(entities.stableWallHalfLeft(34.5, 48));
	add(entities.stableWallHalfLeft(51.5, 39));

	add(entities.stableWallHalfRight(10.5, 37));
	add(entities.stableWallHalfRight(16.5, 35));
	add(entities.stableWallHalfRight(28.5, 35));
	add(entities.stableWallHalfRight(33.5, 39));
	add(entities.stableWallHalfRight(50.5, 48));
	add(entities.stableWallHalfRight(59.5, 39));

	placeInRow(5.5, 37, 2, 3, entities.stableWallHalf, add);
	placeInRow(12.5, 35, 2, 3, entities.stableWallHalf, add);
	placeInRow(18.5, 35, 4, 3, entities.stableWallHalf, add);
	add(entities.stableWallHalf(31.5, 39));
	placeInRow(36.5, 48, 5, 3, entities.stableWallHalf, add);
	placeInRow(53.5, 39, 2, 3, entities.stableWallHalf, add);
	add(entities.stableWallHalf(57.5, 39));
	


	//walltops
	placeInRow(4.5, 7, 11, 3, entities.stableWallTop, add);
	placeInRow(4.5, 19, 4, 3, entities.stableWallTop, add);
	placeInRow(4.5, 25, 4, 3, entities.stableWallTop, add);
	placeInRow(40.5, 33, 7, 3, entities.stableWallTop, add);
	placeInRow(47.5, 19, 4, 3, entities.stableWallTop, add);
	placeInRow(47.5, 19, 4, 3, entities.stableWallTop, add);

	placeInColumn(17, 9, 4, 3, entities.stableWallSide, add);
	placeInColumn(17, 30, 2, 3, entities.stableWallSide, add);
	placeInColumn(3, 9, 11, 3, entities.stableWallSide, add);
	placeInColumn(36, 9, 5, 3, entities.stableWallSide, add);
	placeInColumn(39, 26, 3, 3, entities.stableWallSide, add);
	placeInColumn(46, 21, 4, 3, entities.stableWallSide, add);
	placeInColumn(60, 21, 7, 3, entities.stableWallSide, add);
	placeInColumn(22, 9, 7, 3, entities.stableWallSide, add);
	add(entities.stableWallSide(29, 40));
	add(entities.stableWallSideShort(29, 41));
	

	placeInColumn(34, 44, 3, 3, entities.stableWallSide, add);
	placeInColumn(51, 44, 3, 3, entities.stableWallSide, add);

	add(entities.stableWallSideNoCollider(39, 41));
	add(entities.stableWallSideNoCollider(46, 41));
	add(entities.stableWallSide(39, 44));
	add(entities.stableWallSide(46, 44));
	add(entities.stableWallMiddleCenterBottom(38.875, 45));
	add(entities.stableWallMiddleCenterBottom(45.875, 45));

	add(entities.stableWallTopShort(15.5, 19));
	add(entities.stableWallTopShort(16.5, 19));
	add(entities.stableWallTopShort(15.5, 25));
	add(entities.stableWallTopShort(16.5, 25));
	add(entities.stableWallTop(23.5, 31));

	add(entities.stableWallTop(26.5, 31));
	add(entities.stableWallSideBehind(17, 19));
	add(entities.stableWallSideBehind(22, 31));
	add(entities.stableWallSideBehind(36, 24));
	add(entities.stableWallSideBehind(39, 33));
	add(entities.stableWallSide(36, 23));
	add(entities.stableWallSide(46, 32));
	add(entities.stableWallSide(22, 29));
	add(entities.stableWallSideShort(22, 30));
	add(entities.stableWallSideShort(3, 37));
	add(entities.stableWallSideShort(17, 34));
	add(entities.stableWallSide(17, 37));
	add(entities.stableWallTopCenter(16.5, 35));
	add(entities.stableWallSide(60, 39));
	add(entities.stableWallSideNoCollider(17, 27));
	add(entities.stableWallSide(60, 41));

	add(entities.stableWallTopShortLeft(59.5, 39));
	add(entities.stableWallTopShortLeft(50.5, 48));
	add(entities.stableWallTopShortLeft(33.5, 39));
	add(entities.stableWallTopShortLeft(28.5, 35));
	add(entities.stableWallTopShortLeft(16.5, 35));
	add(entities.stableWallTopShortRight(3.125, 37));
	add(entities.stableWallTopShortRight(17.125, 35));
	add(entities.stableWallTopShortRight(29.125, 39));
	add(entities.stableWallTopShortRight(34.125, 48));
	add(entities.stableWallTopShortRight(51.125, 39));
	add(entities.stableWallTopRight(60, 19));
	add(entities.stableWallTopRight(34, 39));
	add(entities.stableWallTopRight(29, 35));
	add(entities.stableWallTopRight(17, 25));
	add(entities.stableWallTopRight(36, 7));
	add(entities.stableWallTopLeft(3, 7));
	add(entities.stableWallTopLeft(51, 39));
	add(entities.stableWallTopLeft(46, 19));
	add(entities.stableWallMiddleSideRight(60, 33));
	add(entities.stableWallMiddleSideRight(60, 39));
	add(entities.stableWallMiddleSideRight(51, 48));
	add(entities.stableWallMiddleSideRight(17, 19));
	add(entities.stableWallMiddleSideRight(11, 37));
	add(entities.stableWallSideShortNoCollider(11, 35.5));
	add(entities.stableWallTopShortLeft(10.5, 37));
	add(entities.stableWallTopShortRight(11.125, 35));
	add(entities.stableWallSideNoCollider(11, 39));
	add(entities.stableWallSideShort(11, 38));
	add(entities.stableWallSideShort(11, 39));
	add(entities.stableWallTopLeft(11, 35));
	add(entities.stableWallMiddleSideLeft(22, 31));
	add(entities.stableWallMiddleSideLeft(3, 19));
	add(entities.stableWallMiddleSideLeft(3, 25));
	add(entities.stableWallMiddleSideLeft(3, 37));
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

	//behind walls
	add(entities.stableWallSide(39, 44));
	add(entities.stableWallSide(39, 44));
	add(entities.stableWallSide(39, 44));


	//gen
	placeInRow(47.5, 19, 4, 3, entities.stableWallNoCover, add);
	add(entities.stableWallSingleNoCover(58.5, 19));
	add(entities.stableWallSingleNoCover(59.5, 19));

	//school
	add(entities.kuler(16.4375, 25.875));
	add(entities.testBoard(6.65625, 25));
	add(entities.stellar1metal(3.96875, 25.625));
	add(entities.shelterBooks1(3.96875, 25.625));
	add(entities.shelterBooks2(3.96875, 25.625));
	add(entities.shelterBooks3(3.96875, 25.625));
	add(entities.testCarpet(7, 33));
	add(entities.testCubes(8.281, 34.167));
	add(entities.testBall(9.3125, 35.5));
	add(entities.testBlocks(5.781, 35.417));
	const q = 1.25;
	const w = 2.75;
    add(entities.table3metal(5, 27));
	add(entities.testSit(5, 27.75));
	add(entities.table3metal(5 + q, 27));
	add(entities.testSit(5 + q, 27.75));
	add(entities.table3metal(7.46875, 26.96));
	add(entities.testSit(5 + q*2, 27.75));
	add(entities.table3metal(5 + q*3, 27));
	add(entities.testSit(8.6875, 27.84));
	add(entities.table3metal(5 + q*4, 27));
	add(entities.testSit(10.03125, 27.75));
	add(entities.table3metal(5 + q*5, 27));
	add(entities.testSit(5 + q*5, 27.75));
	add(entities.table3metal(5, 27 + w));
	add(entities.testSit(5, 27.75 + w));
	add(entities.table3metal(5 + q, 27 + w));
	add(entities.testSit(6.28125, 30.3));
	add(entities.table3metal(5 + q*2, 27 + w));
	add(entities.testSit(5 + q*2, 27.75 + w));
	add(entities.table3metal(5 + q*3, 27 + w));
	add(entities.testSit(5 + q*3, 27.75 + w));
	add(entities.table3metal(5 + q*4, 29.46));
	add(entities.testSit(5 + q*4, 27.75 + w));
	add(entities.table3metal(5 + q*5, 27 + w));
	add(entities.testSit(11.28125, 27.75 + w));
	add(entities.posterholderSafe(5, 25));
	add(entities.posterSafeTall(5, 25));
	//laboratory
	placeInRow(23.5, 11, 4, 3, entities.stableWallTop, add);
	add(entities.stableWallTop(34.5, 11));
	createStableDoor(24.5, 11, false, world, map);
	add(entities.stableWindowLeft(27.000, 11.000));
	add(entities.stableWindow1(28.000, 11.000));
	add(entities.stableWindow2(29.000, 11.000));
	add(entities.stableWindow1(30.000, 11.000));
	add(entities.stableWindow2(31.000, 11.000));
	add(entities.stableWindow2(32.000, 11.000));
	add(entities.stableWindowRight(33.000, 11.000));
	add(entities.stableWallSingle(34.500, 11.000));
	add(entities.stableWallSingle(35.500, 11.000));
	add(entities.stableWallSingle(26.500, 11.000));
	add(entities.stableWallSingle(22.500, 11.000));

	add(entities.stableLabCabinet(33.500, 7.083));
	add(entities.stableLabMachine1(22.5, 7));
	add(entities.stableLabMachine2(24.25, 7));
	add(entities.stableLabTable(27.21875, 12));
	add(entities.stableLabMicroscope(31.84375, 12));
	add(entities.stableLabShelf(29.250, 7.042));
	add(entities.stableLabShelf(27, 7.042));
	add(entities.stableLabShelfStuff(27.25, 7.042));
	add(entities.stableLabWhiteboard(31.46875, 11.125));
	add(entities.stableLabTable(31.28125, 12));
	add(entities.stableLabCabinetHanging(31.40625, 7));
	add(entities.stableLabCabinetHanging(33.84375, 11));
	add(entities.stableLabGorelka(28.75, 12));
	add(entities.stableLabGoggles(32.75, 12));
	add(entities.stableLabPotion1Green(31.5, 12));
	add(entities.stableLabPotion1Red(27.5, 12));
	add(entities.stableLabPotionMixing(27.75, 12));
	add(entities.stableLabPotion2Yellow(31.75, 12.125));
	add(entities.stableLabPotion2Red(29.469, 7.083));
	add(entities.stableLabPotion1Yellow(29.813, 7.208));
	add(entities.stableLabPotion3Green(33.25, 12));
	add(entities.stableLabPencil(33.25, 12.84));
	add(entities.clipboardLying2(33.25, 12.333));
	add(entities.clipboardLying3(29.594, 7.042));
	add(entities.stableLabPencil2(29.813, 7.042));

	add(entities.stableLabMachine2Anim1(26, 7));
	add(entities.stableLabMachine2Anim2A(25.96875, 7));
	add(entities.stableLabMachine2Anim2B(25.21875, 7));
	add(entities.stableLabMachine2Anim3A(24.625, 7));
	add(entities.stableLabMachine2Anim3B(24.9375, 7));
	add(entities.stableLabMachine2Anim3C(25.03125, 7));
	add(entities.stableLabMachine2Anim3D(23.75, 7));
	add(entities.stableLabMachine2Anim4(24.9375, 7));
	add(entities.stableLabMachine2Anim5(24.46875, 7));
	//gym
	add(entities.stableGymTreadmillAnimated1(23.125, 20.625));
	add(entities.stableGymTreadmillBehind(22.34375, 20.71));
	add(entities.stableGymTreadmillFloor(22.344, 20.250));
	add(entities.stableGymTreadmillTop(22.34375, 21.71));
	add(entities.stableGymWeight1(34.219, 17.417));
	add(entities.stableGymWeight2Table(34.03125, 19.625));
	add(entities.stableGymWeight2Weight(34.031, 19.792));
	add(entities.stableGymLadder(28.094, 20.667));
	add(entities.stableGymDivingBoard(26.281, 23.958));
	placeInRow(27, 20.25, 6, 1, entities.stableGymWatertile, add);
	placeInColumn(33, 20.25, 6, 1, entities.stableGymWatertileBorder, add);
	add(entities.collider125x2(26.375, 21.875));
	add(entities.collider125x2(26.375, 24.625));
	add(entities.collider125x4(32.125, 21.875));
	add(entities.collider4x1(26.375, 20.875));
	add(entities.collider4x1(29.625, 20.875));
	add(entities.collider4x1(26.375, 25.875));
	add(entities.collider4x1(29.625, 25.875));
	//power room
	add(entities.stablePowerGenerator(47, 21));
	add(entities.stablePowerGeneratorGlass(47.375, 21));
	add(entities.stablePowerGeneratorGlass(48.0625, 21));
	add(entities.stablePowerGeneratorGem(47.375, 21));
	add(entities.stablePowerGeneratorGem(48.0625, 21));
	add(entities.stablePowerGenerator(47, 24.75));
	add(entities.stablePowerGeneratorGlass(47.375, 24.75));
	add(entities.stablePowerGeneratorGlass(48.0625, 24.75));
	add(entities.stablePowerGeneratorGem(47.375, 24.75));
	add(entities.stablePowerGeneratorGem(48.0625, 24.75));
	add(entities.stablePowerGenerator(47, 28.5));
	add(entities.stablePowerGeneratorGlass(47.375, 28.5));
	add(entities.stablePowerGeneratorGlass(48.0625, 28.5));
	add(entities.stablePowerGeneratorGem(47.375, 28.5));
	add(entities.stablePowerGeneratorGem(48.0625, 28.5));
	add(entities.erTech1(50.5, 21));
	add(entities.erTech6(50.5, 24.75));
	add(entities.erTech2(50.5, 28.5));
	add(entities.erTech4(58.87500, 22.292));
	add(entities.erTech3(58.96875, 24.667));
	
	add(entities.testMainframe1(56.3125, 19.25));
	add(entities.testMainframe2(57.0625, 19.25));
	add(entities.testMainframe1(58.4375, 19.25));
	add(entities.testMainframe1(59.1875, 19.25));
	add(entities.terminalStableOnline(52.09375, 19));
	add(entities.terminalStableOffline(53.09375, 19));
	add(entities.terminalStableOffline(54.09375, 19));

	add(entities.testMainframe1(59.500, 26.000));
	add(entities.testMainframe1(58.750, 26.000));
	add(entities.testMainframe1(58.000, 26.000));
	add(entities.testMainframe1(57.156, 26.000));
	add(entities.testMainframe1(56.375, 26.000));
	add(entities.testMainframe1(56.344, 28.208));
	add(entities.testMainframe1(57.094, 28.250));
	add(entities.testMainframe1(57.875, 28.250));
	add(entities.testMainframe1(58.656, 28.250));
	add(entities.testMainframe1(59.469, 28.292));
	add(entities.testMainframe1(56.344, 24.792));
	add(entities.testMainframe1(57.094, 24.792));
	add(entities.testMainframe1(57.844, 24.750));
	add(entities.testMainframe1(58.625, 24.792));
	add(entities.testMainframe1(59.469, 24.833));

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
	add(entities.benchMetal2(11.125, 19.25));

	add(entities.table1metal(16.21875, 28.5));
	add(entities.table1metal(16.21875, 30));
	add(entities.table1metal(16.21875, 31.5));
	add(entities.table1metal(16.21875, 33));
	add(entities.terminal1left(16.21875, 28.542));
	add(entities.terminal1left(16.21875, 30.05));
	add(entities.terminal1left(16.21875, 31.542));
	add(entities.terminal1left(16.21875, 33.05));

	add(entities.testSit(15.0625, 28.75));
	add(entities.testSit(15.125, 30.125));
	add(entities.testSit(15, 31.75));
	add(entities.testSit(15.0625, 33.25));

	add(entities.cctv1(16.1875, 25));
	add(entities.medkitWall1(8.46875, 19));
	add(entities.intercom(23.5, 31));
	add(entities.cctv1(57.25, 33));
	add(entities.cctv2(5.34375, 19));

	add(entities.medkitWall1(51.46875, 19));
	add(entities.medkitWall1(10.46875, 25));
	add(entities.intercom(11.5, 25));
	add(entities.intercom(41.5, 33));
	add(entities.intercom(52.5, 33));

	add(entities.stellar1metal(35.4375, 26));
	add(entities.stableWorkbench(37.28125, 26));


	//elevator
	add(entities.elevatorFloor(19.5, 4.75));
	add(entities.elevatorTop(19.5, 7));

	//door
	const stableElevator = add(entities.stableElevatorOpen(19.5, 7));
	add(entities.elevatorlamp(19.5, 7));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');
	add(entities.triggerHouseDoor(19.5, 7)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');

	add(entities.superlight(29.5, 17));
	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
