//library: finished

//gym: 95% finished
//overmare: 95% finished
//pool: 80% finished
//garden: 80% finished
//security room: 20% finished
//cafeteria: 0% finished, remake
//medbay: 2/4 finished
//maintance: 0% finished, remake
//power room: 0% finished, remake
//water treatment: 0% finished, remake
//classroom: 60% finished
//science lab: 50% finished
//body processor
//stable rooms: idk
//warehouse: 0% finished

import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createStableDoor, upscaleTiles } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { placeInColumn, placeInRow } from '../mapBuildings';
import * as ctrl from '../controllers';
import { deserializeTiles } from '../../common/compress';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable3.json'), 'utf8'));
upscaleTiles(8, 12, deserializeTiles(mapData.tiles), TileType.Grate);

export function createStable3Map(world: World): ServerMap {
	const map = createServerMap('stable3', MapType.Stable, 30, 30, TileType.None);

	//function addEntities(entities: ServerEntity[]) {
	//return entities.map(add);
	//}

	map.spawnArea = rect(89, 110, 4, 11);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor3', rect(89, 110, 4, 11));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const ctrls = map.controllers;
	ctrls.push(new ctrl.UpdateController(map));

	/*
	add(entities.colortest1(66, 10));
	add(entities.colortest2a(72, 10));
	add(entities.colortest2b(72, 10));
	add(entities.colortest2c(72, 10));
	add(entities.colortest3a(78, 10));
	add(entities.colortest3b(78, 10));
	add(entities.colortest3c(78, 10));
	add(entities.colortest4a(84, 10));
	add(entities.colortest4b(84, 10));
	add(entities.colortest4c(84, 10));
	*/
	add(entities.superlight(71, 7));
	add(entities.superlight(77, 7));
	add(entities.superlight(83, 7));
	add(entities.superlight(89, 7));
	add(entities.superlight(65, 7));

	add(entities.stableSofaL1(29.90625, 76.5));
	add(entities.stableSofaL2(30, 77));
	add(entities.stableSofaL3(34.03125, 72.5));
	add(entities.stableSofaL4(30, 72.25));

	add(entities.stableWallTopShort(19, 94));
	add(entities.stableWallTopCorner3(18, 86));
	add(entities.stableWallTopCorner4(22, 86));
	add(entities.stableWallTopCorner2(18, 93));
	add(entities.stableWallTopCorner1(20, 93));
	add(entities.stableWallTopSide(18, 89));
	add(entities.stableWallTop(19, 86));
	add(entities.stableWallTopCorner2(22.75, 87));
	add(entities.stableWallTopCorner3(20.75, 92));
	add(entities.stableWallTopShort(22, 92));
	add(entities.stableWallTopShort(23, 92));
	add(entities.stableWallTopCorner1(24, 91));
	add(entities.stableWallTopCorner4(24, 88));
	add(entities.stableWallTopSideShort(24.75, 89));
	add(entities.stableWall(18, 86));
	add(entities.stableWall(19, 86));
	add(entities.stableWall(20, 86));
	add(entities.stableWall(21, 86));
	add(entities.stableWall(22, 86));
	add(entities.stableWallLeft(18, 94));
	add(entities.stableWall(19, 94));
	add(entities.stableWall(20, 94));
	add(entities.stableWall(23, 88));
	add(entities.stableWall(24, 88));
	add(entities.stableWall(21, 92));
	add(entities.stableWall(22, 92));
	add(entities.stableWall(23, 92));
	add(entities.stableWall(24, 92));
	add(entities.stableWallTopSideShort(24.75, 90));
	add(entities.stableWallTopSide(18, 92));
	add(entities.stableWallTopTiny(24, 88));
	add(entities.stableWallTopTiny(22, 92));
	add(entities.stableWallMiddle(22.75, 88));

	add(entities.wallsweapons1(9.781, 91.000));

	//T
	add(entities.stableWallTopCenter(8.000, 120.000));
	add(entities.stableWallTopMiddleSideLeft(5.000, 120.000));
	add(entities.stableWallTopMiddleBottom(8.000, 123.000));
	add(entities.stableWallTopMiddleSideRight(10.750, 120.000));
	add(entities.stableWallTopMiddleTop(8.000, 117.000));
	add(entities.stableWallTopCorner3(5.000, 117.000));
	add(entities.stableWallTopCorner4(10.000, 117.000));
	add(entities.stableWallTopCorner2(5.000, 122.000));
	add(entities.stableWallTopCorner1(10.000, 122.000));
	add(entities.stableWallTopShort(9.000, 117.000));
	add(entities.stableWallTopShort(9.000, 123.000));
	add(entities.stableWallTopSideShort(5.000, 118.000));
	add(entities.stableWallTopSideShort(5.000, 121.000));
	add(entities.stableWallTopSideShort(10.750, 118.000));
	add(entities.stableWallTopSideShort(10.750, 121.000));
	add(entities.stableWallTopSide(8.000, 120.000));
	add(entities.stableWallTopSideShort(8.000, 121.000));
	add(entities.stableWallTopShort(9.000, 120.000));
	add(entities.stableWallTopShort(6.000, 117.000));
	add(entities.stableWallTopShort(6.000, 120.000));
	add(entities.stableWallTopShort(6.000, 123.000));

	add(entities.stableWallTopCorner2(9.000, 138.000));
	add(entities.stableWall(9.000, 139.000));
	add(entities.stableWallTopSide(9.000, 137.000));
	add(entities.stableWallTopSide(9.000, 141.000));

	add(entities.stableWallLeft(10.000, 126.000));
	add(entities.stableWallLeft(13.000, 126.000));
	add(entities.stableWallLeft(10.000, 131.000));
	add(entities.stableWallLeft(13.000, 131.000));
	add(entities.stableWallTopSide(10.000, 132.000));
	add(entities.stableWallTopSideShort(10.000, 125.000));
	add(entities.stableWallTopSideShort(13.750, 125.000));
	add(entities.stableWallTopSide(13.750, 132.000));

	add(entities.stableWallLong(16.000, 131.000));
	add(entities.stableWallLong(16.000, 126.000));
	add(entities.stableWallTopSideShort(16.000, 125.000));
	add(entities.stableWallTopSideShort(18.750, 125.000));
	add(entities.stableWallTopSide(18.750, 132.000));
	add(entities.stableWallTopSide(16.000, 132.000));

	add(entities.stableWallTopCorner1(10.000, 130.000));
	add(entities.stableWallTopSide(10.750, 129.000));
	add(entities.stableWallTopCorner1(14.000, 120.500));
	add(entities.stableWallTopSideShort(14.750, 122.000));
	add(entities.stableWallTopCorner2(12.500, 120.500));
	add(entities.stableWallTopSideShort(12.500, 122.000));

	//add(entities.stableWallHalfLeft(6.000, 125.000));
	//add(entities.stableWallHalfLeft(6.000, 130.000));
	add(entities.stableWallTopSide(6.000, 126.000));

	add(entities.stableWallTopCorner3(1.000, 117.000));
	add(entities.stableWallTopMiddleTop(3.000, 117.000));


	add(entities.stableStairsL1(8, 100.917));

	add(entities.stableWallTopCorner1(37.000, 72.000));
	add(entities.stableWallTopCorner2(39.000, 72.000));
	add(entities.stableWallTopCorner3(37.000, 75.000));
	add(entities.stableWallTopCorner4(39.000, 75.000));
	add(entities.stableWallTopSideShort(37.000, 73.000));
	add(entities.stableWallTopSideShort(39.000, 73.000));

	add(entities.stableWallTopCorner1(32.000, 65.000));
	add(entities.stableWallTopCorner2(35.000, 65.000));
	add(entities.stableWallTopSide(32.000, 68.000));
	add(entities.stableWallTopSide(35.000, 68.000));
	add(entities.stableWallMiddleBehind(32.000, 69.000));
	add(entities.stableWallMiddleBehind(35.000, 69.000));

	add(entities.stableWallTopSide(42.000, 75.000));
	add(entities.stableWallTopSideShortDouble(43.000, 75.000));
	add(entities.stableWallTopSideShortNoCollider(44.000, 75.000));
	add(entities.stableWallLong(44.000, 77.000));

	add(entities.kitchenCabinetLeft(5, 76));
	add(entities.kitchenCabinetRight(6.5, 76));
	add(entities.kitchenCornerLeft(12.5, 76));
	add(entities.kitchenCornerRight(11, 76));
	add(entities.kitchenSinkLeft(8, 76));
	add(entities.kitchenSinkRight(9.5, 76));
	add(entities.kitchencabinet1(8, 79));
	add(entities.kitchencabinet2(9.5, 79));
	add(entities.kitchencabinet3(6.5, 79));
	add(entities.kitchensink1(5, 79));

	add(entities.kitchenCornerLeft(11.750, 81.833));
	add(entities.kitchencabinet2(10.750, 81.833));
	add(entities.kitchenSinkLeft(11.750, 82.708));
	add(entities.kitchencabinet1(9.78125, 81.833));
	add(entities.kitchenCornerRight(8.78125, 81.833));
	add(entities.kitchenCabinetLeft(8.78125, 82.708));

	//WAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLS
	add(entities.stableStandCafe(56.000, 125.000));
	add(entities.stableStandLibrary1(61.000, 125.000));
	add(entities.stableStandLibrary2(61.000, 139.000));
	add(entities.stableStandMedbay1(61.000, 127.000));
	add(entities.stableStandMedbay2(71.000, 139.000));
	add(entities.stableStandMedbay3(66.000, 124.000));
	add(entities.stableStandSchool(66.000, 139.000));
	add(entities.stableStandSecurity1(75.000, 139.000));
	add(entities.stableStandSecurity2(66.000, 129.000));
	add(entities.stableStandSecurity3(66.000, 134.000));
	add(entities.stableStandWorkshop(56.000, 131.000));
	add(entities.stableStandMedbay3(73.875, 131.167));
	add(entities.stableStandMedbay2(72.000, 135.000));
	add(entities.stableStandMedbay1(69.000, 135.000));
	add(entities.stableStandSecurity1(70.000, 124.000));
	add(entities.stableStandSecurity2(74.000, 124.000));
	add(entities.stableStandSecurity3(74.000, 128.000));
	add(entities.stableStandCafe(59.000, 139.000));
	add(entities.stableStandMedbay1(53.000, 139.000));
	add(entities.stableStandMedbay2(55.000, 139.000));
	add(entities.stableStandMedbay3(53.000, 125.000));

	add(entities.stableStandCafe(37.000, 134.000));
	add(entities.stableStandLibrary1(38.000, 134.000));
	add(entities.stableStandLibrary2(40.000, 134.000));
	add(entities.stableStandMedbay1(29.000, 134.000));
	add(entities.stableStandMedbay2(30.000, 134.000));
	add(entities.stableStandMedbay3(33.000, 134.000));
	add(entities.stableStandSchool(44.000, 134.042));
	add(entities.stableStandSecurity1(48.000, 134.042));
	add(entities.stableStandSecurity2(26.000, 134.000));
	add(entities.stableStandSecurity3(28.000, 133.584));
	add(entities.stableStandWorkshop(35.000, 134.000));
	add(entities.stableStandCafe(26.000, 125.000));
	add(entities.stableStandLibrary1(27.000, 128.750));
	add(entities.stableStandLibrary2(19.000, 128.750));
	add(entities.stableStandMedbay1(28.000, 128.750));
	add(entities.stableStandMedbay2(29.000, 128.750));
	add(entities.stableStandSchool(33.000, 128.750));
	add(entities.stableStandSecurity1(38.000, 128.750));
	add(entities.stableStandSecurity2(38.000, 126.792));
	add(entities.stableStandSecurity3(32.000, 128.750));
	add(entities.stableStandWorkshop(24.000, 125.000));
	add(entities.stableStandMedbay3(44.96875, 119.000));
	add(entities.stableStandSecurity2(44.96875, 122.000));
	add(entities.stableStandSecurity3(44.96875, 125.000));
	add(entities.stableStandCafe(45.156, 114.417));
	add(entities.stableStandLibrary2(44.531, 113.542));
	add(entities.stableStandMedbay2(44.531, 112.625));
	add(entities.stableStandMedbay3(44.96875, 109.000));
	add(entities.stableStandWorkshop(45.156, 105.208));
	add(entities.stableStandWorkshop(53.000, 105.000));
	add(entities.stableStandSecurity3(53.094, 109.208));
	add(entities.stableStandSecurity2(53.094, 110.125));
	add(entities.stableStandSchool(50.094, 112.667));
	add(entities.stableStandMedbay3(53.094, 113.208));
	add(entities.stableStandMedbay2(51.219, 117.000));
	add(entities.stableStandCafe(53.000, 117.833));
	add(entities.stableWallLongNoCover(35.000, 121.000));
	add(entities.stableWallLongNoCover(38.000, 121.000));
	add(entities.toysAlphabet(36.000, 121.000));
	add(entities.toysBox(32.844, 122.125));
	add(entities.toysCabinet1(37.438, 121.5));
	add(entities.toysCabinet2(37.438, 121.5));
	add(entities.toysEasel(35.719, 123.458));
	add(entities.toysEaselCollider(35.719, 123.458));
	add(entities.toysPosters(39.000, 121.000));
	add(entities.toysPalette(33.219, 123.833));

	add(entities.stableCans1A(27.000, 121.000));
	add(entities.stableCans1B(29.000, 121.000));
	add(entities.stableCans2A(27.000, 121.000));
	add(entities.stableCans2B(29.000, 121.000));
	add(entities.stableCans3A(27.000, 121.000));
	add(entities.stableCans3B(29.000, 121.000));
	add(entities.stableCans4A(31.000, 121.000));
	add(entities.superlight(29.000, 117.000));

	add(entities.stableStandMedbay2(70, 128.25));
	add(entities.stableStandMedbay2(58.625, 125));

	add(entities.superlight(63, 130));


	add(entities.stableRailingVerticalLeft(77.84375, 112.16666666666667));
	add(entities.stableRailingVerticalRight(80.000, 112.16666666666667));
	add(entities.stableRailingVertical(77.65625, 109.000));
	add(entities.stableRailingVertical(80.0625, 109.000));
	add(entities.stableRailingBackMiddle(76.84375, 114.000));
	add(entities.stableRailingBackMiddle(75.84375, 114.000));
	add(entities.stableRailingBackMiddle(80.3125, 114.000));
	add(entities.stableRailingBackMiddle(81.3125, 114.000));
	add(entities.stableRailingLeft(75.000, 114.000));
	add(entities.stableRailingRight(82.000, 114.000));
	add(entities.stableRailingMiddleLeftFix(77.84375, 114.000));
	add(entities.stableWallTopSide(75.000, 116.000));
	add(entities.stableWallTopSide(82.750, 116.000));


	add(entities.superlight(106, 95));
	add(entities.superlight(106, 109));

	add(entities.stableRailingBackLeft(97.906, 99.000));
	add(entities.stableRailingBackLeft3(98.000, 101.000));
	add(entities.stableRailingBackLeft2(103.063, 94.500));
	add(entities.stableRailingBackLeft4(103.000, 90.000));
	add(entities.stableRailingBackLeftRight1(98.000, 93.000));
	add(entities.stableRailingBackMiddle(98.000, 95.000));
	add(entities.stableRailingBackRight(98.000, 91.000));
	add(entities.stableRailingBackRight2(102.938, 92.500));
	add(entities.stableRailingBackRight3(98.000, 97.000));
	add(entities.stableRailingBackRight4(103.000, 96.000));
	add(entities.stableRailingFrontLeft(98.000, 107.000));
	add(entities.stableRailingFrontLeft1(98.125, 111.000));
	add(entities.stableRailingFrontLeft2(103.000, 108.000));
	add(entities.stableRailingFrontLeft3(98.000, 105.000));
	add(entities.stableRailingFrontLeft4(103.000, 109.000));
	add(entities.stableRailingFrontMiddle(98.000, 116.000));
	add(entities.stableRailingFrontRight(98.000, 120.000));
	add(entities.stableRailingFrontRight1(98.000, 124.000));
	add(entities.stableRailingFrontRight2(103.000, 106.000));
	add(entities.stableRailingFrontRight3(98.000, 114.000));
	add(entities.stableRailingFrontRight4(103.000, 103.000));
	add(entities.stableRailingSideLeft(103.000, 101.000));
	add(entities.stableRailingSideRight(103.000, 99.000));


	add(entities.stableRailingFrontLeft4(82.000, 99.75));
	add(entities.stableRailingFrontRight4(84.000, 99.75));
	add(entities.stableRailingFrontLeft(78.000, 102.000));
	add(entities.stableRailingFrontLeft3(81.000, 102.000));
	add(entities.stableRailingFrontLeft2(81.000, 102.000));
	add(entities.stableRailingFrontLeft1(80.000, 103.000));
	add(entities.stableRailingFrontMiddle(79.000, 102.000));
	add(entities.stableRailingFrontRight1(85.000, 103.000));
	add(entities.stableRailingFrontRight2(85.000, 102.000));
	add(entities.stableRailingFrontRight3(84.000, 102.000));
	add(entities.stableRailingFrontMiddle(86.000, 102.000));
	add(entities.stableRailingFrontRight(87.000, 102.000));
	add(entities.stableRailingSideRight(88.000, 100.000));
	add(entities.stableRailingSideRight(88.000, 99.000));
	add(entities.stableRailingSideRight(88.000, 98.000));
	add(entities.stableRailingSideLeft(78.000, 100.000));
	add(entities.stableRailingSideLeft(78.000, 99.000));
	add(entities.stableRailingSideLeft(78.000, 98.000));
	add(entities.stableRailingBackLeft(78.000, 96.000));
	add(entities.stableRailingBackRight3(84.000, 97.000));
	add(entities.stableRailingBackRight2(85.000, 96.000));
	add(entities.stableRailingBackRight4(84.000, 97.000));
	add(entities.stableRailingBackMiddle(79.000, 96.000));
	add(entities.stableRailingBackMiddle(86.000, 96.000));
	add(entities.stableRailingBackRight(87.000, 96.000));
	add(entities.stableRailingBackLeftRight1(85.125, 96.000));
	add(entities.stableRailingBackLeftRight1(80.000, 96.000));
	add(entities.stableRailingBackLeft4(82.000, 97.000));
	add(entities.stableRailingBackLeft3(81.000, 97.000));
	add(entities.stableRailingBackLeft2(81.000, 96.000));
	add(entities.stableRailingSideLeft(78, 97.000));
	add(entities.stableRailingSideRight(88, 97.000));
	add(entities.superlight(83.000, 98.500));

	add(entities.stableWallHalfLeft1(80.000, 75.000));
	add(entities.stableWallHalfLeft2(86.000, 75.000));
	add(entities.stableWallHalfLeft2(92.000, 75.000));
	add(entities.stableWallHalfRight1(82.000, 75.000));
	add(entities.stableWallHalfRight2(88.000, 75.000));
	add(entities.stableWallHalfRight2(94.000, 75.000));
	add(entities.stableWallHalfSingle(81.000, 75.000));
	add(entities.stableWallHalfSingle(87.000, 75.000));
	add(entities.stableWallHalfSingle(93.000, 75.000));
	add(entities.stableWallNoCover(83.000, 75.000));
	add(entities.stableWallNoCover(79.000, 75.000));
	add(entities.stableWallTopSide(86.000, 74.000));
	add(entities.superlight(87.000, 68.000));
	add(entities.stableWallTopSide(88.755, 74.000));
	add(entities.stableWallTopSide(92.000, 77.000));
	add(entities.stableWallTopSide(94.750, 77.000));

	add(entities.stableFurnitureDrinkFountainLeft(87.000, 66.000));
	add(entities.stableFurnitureDrinkFountainRight(87.000, 65.000));

	add(entities.box(99.000, 76.000));
	add(entities.boxExplosives(99.000, 77.000));
	add(entities.boxFruits(99.000, 78.000));
	add(entities.boxGuns(99.000, 79.000));
	add(entities.boxLanterns(99.000, 80.000));
	add(entities.boxMelee(99.000, 81.000));
	add(entities.boxMisc(99.000, 82.000));
	add(entities.boxPassword(99.000, 83.000));
	add(entities.boxTests(99.000, 84.000));

	add(entities.stableWallLong(75.000, 65.000));
	add(entities.stableWallLongMedical(75.000, 56.000));
	add(entities.stableWallLongMedicalNoCover(75.000, 53.000));
	add(entities.stableWallLongNoCover(75.000, 62.000));
	add(entities.stableWallLongSecurity(75.000, 44.000));
	add(entities.stableWallLongSecurityNoCover(75.000, 47.000));
	add(entities.stableWall(65.000, 48.000));
	//add(entities.stableWallHalfLeft(65.000, 39.000));
	//add(entities.stableWallHalfMedLeft(65.000, 45.000));
	//add(entities.stableWallHalfMedRight(65.000, 42.000));
	//add(entities.stableWallHalfRight(65.000, 36.000));
	//add(entities.stableWallHalfSecurityLeft(65.000, 33.000));
	//add(entities.stableWallHalfSecurityRight(65.000, 30.000));
	add(entities.stableWallKitty(65.000, 51.000));
	add(entities.stableWallLeft(65.000, 54.000));
	add(entities.stableWallLeftNoCover(65.000, 57.000));
	add(entities.stableWallMedical(65.000, 63.000));
	add(entities.stableWallMedicalLeft(65.000, 72.000));
	add(entities.stableWallMedicalLeftNoCover(65.000, 69.000));
	add(entities.stableWallMedicalNoCover(65.000, 66.000));
	add(entities.stableWallNoCover(65.000, 60.000));
	add(entities.stableWallSecurity(65.000, 75.000));
	add(entities.stableWallSecurityLeft(65.000, 81.000));
	add(entities.stableWallSecurityLeftNoCover(65.000, 84.000));
	add(entities.stableWallSecurityNoCover(65.000, 78.000));
	add(entities.stableWall(75.000, 59.000));
	add(entities.stableWall(77.000, 59.000));
	add(entities.stableWall(75.000, 50.000));
	add(entities.stableWall(77.000, 50.000));
	add(entities.stableWallTopCorner1(85.000, 45.000));
	add(entities.stableWallTopCorner2(89.000, 45.000));
	add(entities.stableWallTopCorner3(85.000, 51.000));
	add(entities.stableWallTopCorner4(89.000, 51.000));
	add(entities.stableWallTopShort(85.000, 55.000));
	add(entities.stableWallTopCenter(101.000, 51.000));
	add(entities.stableWallTopMiddleBottom(99.75, 56.000));
	add(entities.stableWallTopMiddleSideLeft(93.000, 62.000));
	add(entities.stableWallTopMiddleSideRight(99.75, 62.000));
	add(entities.stableWallTopMiddleTop(93.000, 55.000));
	add(entities.stableWallTopSide(93.000, 45.000));
	add(entities.stableWallTopSideShort(97.000, 47.000));
	add(entities.stableWallTopCorner3(85.000, 38.000));
	add(entities.stableWallTopCorner4(88.750, 38.000));
	add(entities.stableWall(85.000, 40.000));
	add(entities.stableWall(88.000, 40.000));
	add(entities.stableWall(92.000, 54.000));
	add(entities.stableWall(100.000, 54.000));
	add(entities.stableWall(94.000, 54.000));
	add(entities.stableWall(98.000, 54.000));
	add(entities.stableWall(93.000, 68.000));
	add(entities.stableWall(93.000, 61.000));
	add(entities.stableWall(99.000, 61.000));
	add(entities.stableWall(99.000, 68.000));
	add(entities.stableWallTopCorner1(84.000, 65.000));
	add(entities.stableWallTopSideShort(84.000, 68.000));
	add(entities.stableWallTopSideShort(84.000, 69.000));
	add(entities.stableWallTopSideShortDouble(84.000, 67.000));
	add(entities.stableWall(84.000, 65.000));
	add(entities.stableWallTopSideShort(89, 58));
	add(entities.stableWallMiddle(89, 59));

	//room coordinates
	const schoolX = -1;
	const schoolY = -10;
	const labX = 4;
	const labY = 0;
	const poolX = -6;
	const poolY = -4;
	const overmareX = -6;
	const overmareY = 0;
	const libX = 0;
	const libY = 0;

	//water treatment
	//library
	//body incinerator
	//add(entities.gardenTree1(20, 77));
	//add(entities.gardenTree4(22, 77));
	//add(entities.gardenTree5(24, 77));
	add(entities.superlight(22, 78));
	//add(entities.superlight(29.5, 17));
	add(entities.superlight(42, 60));

	add(entities.stableLibraryBookshelf1(45, 9));
	add(entities.stableLibraryBookshelfLong1(53, 9));

	function medbay (spawn: number) {
		if (spawn === 1) {
		//add(entities.stableWallHalfMedRight(17, 112));
		//add(entities.stableWallHalfMedRight(22, 112));
		//add(entities.stableWallHalfMedRight(27, 112));
		//add(entities.stableWallHalfMedRight(32, 112));

			add(entities.bedRight(21.6875, 112.125));
			add(entities.bedRight(16.6875, 112.125));
			add(entities.bedRight(26.6875, 112.125));
			add(entities.bedRight(31.6875, 112.125));
			add(entities.medTumba2(17.344, 114.042));
			add(entities.medTumba2(22.438, 114.167));
			add(entities.medTumba2(27.438, 114.250));
			add(entities.medTumba2(32.344, 114.083));
			add(entities.ivstand2(26.719, 113.667));
			add(entities.stableWallTopSideNoCollider(18, 114));
			add(entities.stableWallTopSideNoCollider(23, 114));
			add(entities.stableWallTopSideNoCollider(28, 114));

			//add(entities.stableWallHalfMedRight(32, 116));
			//add(entities.stableWallHalfMedRight(17, 116));
			//add(entities.stableWallHalfMedRight(22, 116));
			//add(entities.stableWallHalfMedRight(27, 116));

			add(entities.stableWallTopSideShort(18, 115));
			add(entities.stableWallTopSideShort(23, 115));
			add(entities.stableWallTopSideShort(28, 115));
			add(entities.table1metal(23.625, 114.458));
			add(entities.table1metal(28.906, 114.542));
			add(entities.table3metal(22.156, 114.292));
			add(entities.table3metal(27.094, 114.333));
			add(entities.flowerpot1(22.219, 114.34));
			add(entities.flowerpot1tall3(17.438, 114.042));
			add(entities.flowerpot1tall3(32.344, 114.042));
			add(entities.terminal1right(23.750, 114.5));

			add(entities.hospitalbedRight(14.375, 114.042));

			//add(entities.stableWallHalfMedLeft(13, 116));
			//add(entities.stableWallHalfMedLeft(18, 116));
			//add(entities.stableWallHalfMedLeft(23, 116));
			//add(entities.stableWallHalfMedLeft(28, 116));
			//add(entities.stableWallHalfMedLeft(30, 112));
			//add(entities.stableWallHalfMedLeft(25, 112));
			//add(entities.stableWallHalfMedLeft(20, 112));
			//add(entities.stableWallHalfMedLeft(15, 112));

			add(entities.stableWallHalfMedSingle(16, 112));
			add(entities.stableWallHalfMedSingle(21, 112));
			add(entities.stableWallHalfMedSingle(26, 112));
			add(entities.stableWallHalfMedSingle(31, 112));

			add(entities.stableWallHalfMed(14, 116));
			add(entities.stableWallHalfMed(19, 116));
			add(entities.stableWallHalfMed(24, 116));
			add(entities.stableWallHalfMed(29, 116));

			add(entities.stableWallTopMiddleBottomNoCollision(18, 116));
			add(entities.stableWallTopMiddleBottomNoCollision(23, 116));
			add(entities.stableWallTopMiddleBottomNoCollision(28, 116));
			add(entities.stableWallTopMiddleSideRight(18, 112));
			add(entities.stableWallTopMiddleSideRight(23, 112));
			add(entities.stableWallTopMiddleSideRight(28, 112));
			add(entities.stableWallTopMiddleSideRight(33, 112));
			add(entities.stableWallTopMiddleSideRight(33, 116));
			add(entities.stableWallTopMiddleSideLeft(13, 116));
			add(entities.stableWallTopSide(13, 118));
			add(entities.stableWallTopSide(13, 114.34));
			add(entities.stableWallTopSide(33, 118));
			add(entities.stableWallTopSide(33, 114.34));

			//add(entities.stableWallTopHalfWall(15, 112));
			//add(entities.stableWallTopHalfWall(20, 112));
			//add(entities.stableWallTopHalfWall(25, 112));
			//add(entities.stableWallTopHalfWall(30, 112));
			add(entities.hospitalbedLeft(21.625, 101));
			add(entities.hospitalbedLeft(21.656, 103.375));
			add(entities.hospitalbedRight(14.344, 100));
			add(entities.hospitalbedRight(14.406, 102.375));
			add(entities.hospitalbedLeft(21.531, 105.625));
			//add(entities.stableWallHalfMedLeft(13, 108));
			//add(entities.stableWallHalfMedLeft(25, 108));
			//add(entities.stableWallHalfMedLeft(30, 108));
			//add(entities.stableWallHalfMedRight(15, 108));
			//add(entities.stableWallHalfMedRight(27, 108));
			//add(entities.stableWallHalfMedRight(32, 108));
			//add(entities.stableWallHalfMedRight(22, 108));
			//add(entities.stableWallHalfMedLeft(19, 108));
			add(entities.stableWallHalfMedSingle(14, 108));
			add(entities.stableWallHalfMedSingle(21, 108));
			add(entities.stableWallHalfMedSingle(26, 108));
			add(entities.stableWallHalfMedSingle(31, 108));
			add(entities.stableWallHalfMedSingle(20, 108));
			add(entities.stableWallLongMedicalNoCover(14, 100));
			add(entities.stableWallLongMedicalNoCover(17, 100));
			add(entities.stableWallLongMedicalNoCover(20, 100));
			add(entities.stableWallLongMedicalNoCover(24, 104));
			add(entities.stableWallLongMedicalNoCover(27, 104));
			add(entities.stableWallLongMedicalNoCover(30, 104));
			//add(entities.stableWallSingleMedical(22.5, 100));
			//add(entities.stableWallSingleMedical(32.5, 104));
			add(entities.stableWallTopSide(13, 102));
			add(entities.stableWallTopSide(13, 105));
			add(entities.stableWallTopSide(23, 102));
			add(entities.stableWallTopSide(23, 106));
			add(entities.stableWallTopSideShort(23, 107));
			add(entities.stableWallTopSideShort(13, 106));
			add(entities.stableWallTopSideShort(13, 107));
			add(entities.stableWallTopSideShort(23, 103));
			add(entities.stableWallTop(25, 104));
			add(entities.stableWallTop(28, 104));
			add(entities.stableWallTop(31, 104));
			add(entities.stableWallTop(15, 100));
			add(entities.stableWallTop(18, 100));
			add(entities.stableWallTop(21, 100));
			add(entities.stableWallTopSide(28, 106.5));
			add(entities.stableWallTopSide(33, 106.5));
			add(entities.stableWallTopMiddleTop(28, 104));
			add(entities.stableWallTopMiddleSideRight(28, 108));
			add(entities.stableWallTopMiddleSideRight(33, 108));
			add(entities.stableWallTopMiddleSideLeft(23, 104));
			add(entities.stableWallTopMiddleSideRight(23, 108));
			add(entities.stableWallTopMiddleSideLeft(13, 108));
			add(entities.stableWallTopCorner4(23, 100));
			add(entities.stableWallTopCorner4(33, 104));
			add(entities.stableWallTopCorner3(13, 100));
			//add(entities.stableWallTopHalfWall(15.5, 108));
			//add(entities.stableWallTopHalfWall(19, 108));
			//add(entities.stableWallTopHalfWall(25, 108));
			//add(entities.stableWallTopHalfWall(30, 108));
			add(entities.posterHospitalxray1(16.031, 100));
			add(entities.posterHospitalxray2(20.031, 100));
			add(entities.stableLabShelf(21, 100.125));
			add(entities.stableLabPotion1Yellow(22.219, 100.125));
			add(entities.stableLabPotion2Red(21.813, 100.125));
			add(entities.clipboardHanging(21.531, 103.375));
			add(entities.clipboardHanging(21.031, 101));
			add(entities.clipboardHanging(20.875, 105.625));
			add(entities.clipboardHanging(14.750, 102.375));
			add(entities.table1metal(13.750, 106.333));
			add(entities.locker1metalside(13.438, 104.250));
			add(entities.locker1metalside(13.438, 105.125));
			add(entities.terminal1right(13.781, 106.375));
			add(entities.medShirma(14.406, 101.875));
			add(entities.bandagesShelfClean2(22.281, 100.5));
			add(entities.bandagesShelfClean1(21.5, 100.125));
			add(entities.medkitWall1(17.5, 100));
			add(entities.intercom(18.5, 100));
			add(entities.locker1metalside(13.438, 106));
			add(entities.medTumba2(22.375, 105.542));
			add(entities.medTumba2(22.438, 103.083));
			add(entities.ivstand2(21.969, 107.250));
			add(entities.ivstand1(14.219, 102.333));
			add(entities.cctv2(13.406, 100));
			add(entities.cctvMoving(18.969, 108));
			add(entities.bedRight(26.688, 104.083));
			add(entities.bedRight(31.656, 104.417));
			add(entities.locker2metal(28.5, 104.625));
			add(entities.locker2metal(23.531, 104.667));
			add(entities.medTumba2(32.281, 106.458));
			add(entities.ivstand1(32, 104.125));
			add(entities.table3metal(27.250, 106.375));
			add(entities.table1metal(27.188, 105.375));
			add(entities.terminal1left(27.188, 105.417));
			add(entities.flowerpot1(27.281, 106.417));
			add(entities.stableLabPotion3Red(28.563, 114.542));
			add(entities.clipboardLying(29.031, 115.333));
			add(entities.stableLabPencil(29, 114.667));
			add(entities.locker1metalBack(18.563, 115.625));
			add(entities.locker1metalBack(19.188, 115.625));
			add(entities.locker1metalBack(19.813, 115.625));
		}
	}

	function security(spawn: number) {
		if (spawn === 1) {
			createStableDoor(53.5, 73, 'security', world, map);
			createStableDoor(48.5, 82, 'security', world, map);
			createStableDoor(42.5, 87, 'security', world, map);
			createStableDoor(48.5, 87, 'security', world, map);
			add(entities.stableWallSecurityNoCover(31, 82));
			add(entities.stableWallSecurityNoCover(35, 82));
			add(entities.stableWallSecurityNoCover(39, 82));
			add(entities.stableWallTopMiddleTop(32, 82));
			add(entities.stableWallTopMiddleTop(36, 82));
			add(entities.stableWallTopMiddleTop(40, 82));
			add(entities.stableWallLongSecurityNoCover(28, 82));
			add(entities.stableWallLongSecurityNoCover(32, 82));
			add(entities.stableWallLongSecurityNoCover(36, 82));
			add(entities.stableWallLongSecurityNoCover(40, 82));
			add(entities.stableWallLongSecurityNoCover(43, 82));
			add(entities.stableWallSecurity(40, 87));
			add(entities.stableWallLongSecurity(44, 87));
			add(entities.stableWallTopSide(28, 84));
			add(entities.stableWallTopSideNoCollider(32, 84));
			add(entities.stableWallTopSideNoCollider(36, 84));
			add(entities.stableWallTopSideNoCollider(40, 84));
			add(entities.stableWallSecurity(46, 82));
			add(entities.stableWallSecurity(50, 82));
			add(entities.stableWallTop(42, 87));
			add(entities.stableWallTop(45, 87));
			add(entities.stableWallTop(48, 87));
			add(entities.stableWallTopShort(50, 87));
			//add(entities.stableWallHalfLeft(28.5, 90));
			//add(entities.stableWallHalfRight(44.5, 90));
			add(entities.stableWallSecurity(50, 87));
			add(entities.stableWallTopSideBehind(51, 86.875));
			add(entities.stableWallTopSideNoCollider(51, 84));
			add(entities.stableWallTopSideShort(51, 85));
			add(entities.stableWallTopSideShort(51, 86));
			add(entities.stableWallLongSecurity(51, 82));
			add(entities.stableWallLongSecurity(54, 82));
			add(entities.stableWallTopSide(28, 87));
			add(entities.stableWallTopSide(28, 89));
			add(entities.stableWallTopSide(32, 86));
			add(entities.stableWallTopSide(36, 86));
			add(entities.stableWallTopSide(40, 86));
			add(entities.stableWallTopSide(40, 89));
			add(entities.stableWallTopSide(28, 92));
			add(entities.stableWallHalf(30.5, 90));
			add(entities.stableWallHalf(33.5, 90));
			add(entities.stableWallHalf(36.5, 90));
			add(entities.stableWallHalf(39.5, 90));
			add(entities.stableWallHalf(42.5, 90));
			add(entities.stableWallMiddleSecurity(31.875, 86.958));
			add(entities.stableWallMiddleSecurity(35.875, 87));

			add(entities.stableJailBarsWall(28.125, 86.750));
			add(entities.stableJailBarsWall(32.125, 86.750));
			add(entities.stableJailBarsWall(36.125, 86.750));
			add(entities.stableJailBarsDoor(30.625, 86.750));
			add(entities.stableJailBarsDoor(34.625, 86.750));
			add(entities.stableJailBarsDoor(38.625, 86.750));

			add(entities.stableSecurityBedSide1(29.46875, 82));
			add(entities.stableSecurityBed(29.46875, 82));
			add(entities.stableSecurityBedSide2(29.46875, 82));

			add(entities.stableSecurityBedSide1(33.46875, 82));
			add(entities.stableSecurityBed(33.46875, 82));
			add(entities.stableSecurityBedSide2(33.46875, 82));

			add(entities.stableSecurityBedSide1(37.46875, 82));
			add(entities.stableSecurityBed(37.46875, 82));
			add(entities.stableSecurityBedSide2(37.46875, 82));

			add(entities.stableWallTopCorner3(28, 82));
			add(entities.stableWallTopMiddleSideLeft(40, 87));
			add(entities.stableWallTopMiddleSideLeft(28, 90));
			add(entities.stableWallTopMiddleSideRight(51, 87));
			add(entities.stableWallTopMiddleTop(51, 82));
			placeInRow(30, 82, 9, 3, entities.stableWallTop, add);
			add(entities.stableWallLongSecurity(46, 73));
			add(entities.stableWallLongSecurity(49, 73));
			add(entities.stableWallSecurity(55, 73));
			add(entities.stableWallSecurity(56, 73));
			add(entities.stableWallTop(48, 73));
			add(entities.stableWallTop(51, 73));
			add(entities.stableWallTop(54, 73));
		}
	}

	function school (spawn: number) {
		if (spawn === 1) {
			createStableDoor(13.5 + schoolX, 25 + schoolY, '', world, map);
			add(entities.stableWallLong(3 + schoolX, 25 + schoolY));
			add(entities.stableWallLong(6 + schoolX, 25 + schoolY));
			add(entities.stableWallLong(9 + schoolX, 25 + schoolY));
			add(entities.stableWall(15 + schoolX, 25 + schoolY));
			add(entities.stableWall(16 + schoolX, 25 + schoolY));
			add(entities.kuler(16.4375 + schoolX, 25.875 + schoolY));
			add(entities.stableSchoolBoard(6.65625 + schoolX, 25 + schoolY));
			add(entities.stellar1metal(3.96875 + schoolX, 25.625 + schoolY));
			add(entities.shelterBooks1(3.96875 + schoolX, 25.625 + schoolY));
			add(entities.shelterBooks2(3.96875 + schoolX, 25.625 + schoolY));
			add(entities.shelterBooks3(3.96875 + schoolX, 25.625 + schoolY));
			add(entities.stableSchoolCarpet(7 + schoolX, 33 + schoolY));
			//add(entities.stableSchoolCubes(8.281 + schoolX, 34.167 + schoolY));
			//add(entities.stableSchoolBall(9.3125 + schoolX, 35.5 + schoolY));
			//add(entities.stableSchoolBlocks(5.781 + schoolX, 35.417 + schoolY));
			const q = 1.25;
			const w = 2.75;
			add(entities.table3metal(5 + schoolX, 27 + schoolY));
			add(entities.stableSchoolSit(5 + schoolX, 27.75 + schoolY));
			add(entities.table3metal(5 + q + schoolX, 27 + schoolY));
			add(entities.stableSchoolSit(5 + q + schoolX, 27.75 + schoolY));
			add(entities.table3metal(7.46875 + schoolX, 26.96 + schoolY));
			add(entities.stableSchoolSit(5 + q*2 + schoolX, 27.75 + schoolY));
			add(entities.table3metal(5 + q*3 + schoolX, 27 + schoolY));
			add(entities.stableSchoolSit(8.6875 + schoolX, 27.84 + schoolY));
			add(entities.table3metal(5 + q*4 + schoolX, 27 + schoolY));
			add(entities.stableSchoolSit(10.03125 + schoolX, 27.75 + schoolY));
			add(entities.table3metal(5 + q*5 + schoolX, 27 + schoolY));
			add(entities.stableSchoolSit(5 + q*5 + schoolX, 27.75 + schoolY));
			add(entities.table3metal(5 + schoolX, 27 + w + schoolY));
			add(entities.stableSchoolSit(5 + schoolX, 27.75 + w + schoolY));
			add(entities.table3metal(5 + q + schoolX, 27 + w + schoolY));
			add(entities.stableSchoolSit(6.28125 + schoolX, 30.3 + schoolY));
			add(entities.table3metal(5 + q*2 + schoolX, 27 + w + schoolY));
			add(entities.stableSchoolSit(5 + q*2 + schoolX, 27.75 + w + schoolY));
			add(entities.table3metal(5 + q*3 + schoolX, 27 + w + schoolY));
			add(entities.stableSchoolSit(5 + q*3 + schoolX, 27.75 + w + schoolY));
			add(entities.table3metal(5 + q*4 + schoolX, 29.46 + schoolY));
			add(entities.stableSchoolSit(5 + q*4 + schoolX, 27.75 + w + schoolY));
			add(entities.table3metal(5 + q*5 + schoolX, 27 + w + schoolY));
			add(entities.stableSchoolSit(11.28125 + schoolX, 27.75 + w + schoolY));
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

			add(entities.stableSchoolSit(15.0625 + schoolX, 28.75 + schoolY));
			add(entities.stableSchoolSit(15.125 + schoolX, 30.125 + schoolY));
			add(entities.stableSchoolSit(15 + schoolX, 31.75 + schoolY));
			add(entities.stableSchoolSit(15.0625 + schoolX, 33.25 + schoolY));
		}
	}

	function lab (spawn: number) {
		if (spawn === 1) {
			add(entities.stableWallLongNoCover(22 + labX, 7 + labY));
			add(entities.stableWallLongNoCover(25 + labX, 7 + labY));
			add(entities.stableWallLongNoCover(28 + labX, 7 + labY));
			add(entities.stableWallLongNoCover(31 + labX, 7 + labY));
			add(entities.stableWallNoCover(34 + labX, 7 + labY));
			add(entities.stableWallNoCover(35 + labX, 7 + labY));
			placeInRow(23.5 + labX, 11 + labY, 4, 3, entities.stableWallTop, add);
			add(entities.stableWallTop(34.5 + labX, 11 + labY));
			createStableDoor(24.5 + labX, 11 + labY, '', world, map);
			add(entities.stableWindowLeft(27 + labX, 11 + labY));
			add(entities.stableWindow1(28 + labX, 11 + labY));
			add(entities.stableWindow2(29 + labX, 11 + labY));
			add(entities.stableWindow1(30 + labX, 11 + labY));
			add(entities.stableWindow2(31 + labX, 11 + labY));
			add(entities.stableWindow2(32 + labX, 11 + labY));
			add(entities.stableWindowRight(33 + labX, 11 + labY));
			add(entities.stableWall(34 + labX, 11 + labY));
			add(entities.stableWall(35 + labX, 11 + labY));
			add(entities.stableWall(26 + labX, 11 + labY));
			add(entities.stableWall(22 + labX, 11 + labY));

			add(entities.stableLabCabinet(33.5 + labX, 7.083 + labY));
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
	}

	function pool (spawn: number) {
		if (spawn === 1) {
			const extraX = 3;
			const extraY = 18;
			createStableDoor(30.5 + poolX, 48 + poolY, '', world, map);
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
			add(entities.stableWallLong(38 + poolX, 37 + poolY));
			add(entities.stableWallLong(35 + poolX, 37 + poolY));
			add(entities.stableWallLong(32 + poolX, 37 + poolY));
			add(entities.stableWallLong(29 + poolX, 37 + poolY));
			add(entities.stableWall(28 + poolX, 37 + poolY));
			add(entities.stableWall(28 + poolX, 48 + poolY));
			add(entities.stableWallLong(32 + poolX, 48 + poolY));
			add(entities.stableWallLong(35 + poolX, 48 + poolY));
			add(entities.stableWallLong(38 + poolX, 48 + poolY));

			add(entities.locker1metal(28.438 + poolX, 37.542 + poolY));
			add(entities.locker2metal(29.063 + poolX, 37.542 + poolY));
			add(entities.locker1metal(29.719 + poolX, 37.542 + poolY));
			add(entities.locker1metal(30.375 + poolX, 37.542 + poolY));
			add(entities.locker2metal(31.03125 + poolX, 37.542 + poolY));
			add(entities.locker1metal(31.6875 + poolX, 37.542 + poolY));

			add(entities.locker1metalside(28.438 + poolX, 38.083333333333336 + poolY));
			add(entities.locker1metalside(28.438 + poolX, 38.958333333333336 + poolY));
			add(entities.locker1metalside(28.438 + poolX, 39.833333333333336 + poolY));
			add(entities.stableWallTopSide(28 + poolX, 39 + poolY));
			add(entities.stableWallTopSide(28 + poolX, 42 + poolY));
			add(entities.stableWallTopSide(28 + poolX, 45 + poolY));
			add(entities.stableWallTopSide(41 + poolX, 39 + poolY));
			add(entities.stableWallTopSide(41 + poolX, 45 + poolY));
			add(entities.stableWallTopSide(41 + poolX, 42 + poolY));
			add(entities.stableWallTopSide(41 + poolX, 48 + poolY));
			add(entities.stableWallTopSide(28 + poolX, 48 + poolY));
			add(entities.stableWallTop(30 + poolX, 37 + poolY));
			add(entities.stableWallTop(33 + poolX, 37 + poolY));
			add(entities.stableWallTop(36 + poolX, 37 + poolY));
			add(entities.stableWallTop(39 + poolX, 37 + poolY));
			add(entities.stableWallTopCorner3(28 + poolX, 37 + poolY));
			add(entities.stableWallTopCorner4(41 + poolX, 37 + poolY));
		}
	}

	function overmare (spawn: number) {
		if (spawn === 1) {
			createStableDoor(38.5 + overmareX, 28 + overmareY, '', world, map);
			createStableDoor(38.5 + overmareX,  22 + overmareY, '', world, map);

			add(entities.npcOvermareTable(31.563 + overmareX, 23.292 + overmareY));
			add(entities.npcOvermareChair(31.188 + overmareX, 22.875 + overmareY));
			add(entities.stableWindowLeft(27 + overmareX, 22 + overmareY));
			add(entities.stableWindowLeft(33 + overmareX, 22 + overmareY));
			add(entities.stableWindowRight(29 + overmareX, 22 + overmareY));
			add(entities.stableWindowRight(35 + overmareX, 22 + overmareY));
			add(entities.stableWindow1(28 + overmareX, 22 + overmareY));
			add(entities.stableWindow2(34 + overmareX, 22 + overmareY));
			add(entities.stableWallLong(30 + overmareX, 22 + overmareY));
			add(entities.stableWindowLeft(27 + overmareX, 28 + overmareY));
			add(entities.stableWindow1(28 + overmareX, 28 + overmareY));
			add(entities.stableWindowRight(35 + overmareX, 28 + overmareY));
			add(entities.stableWindow1(29 + overmareX, 28 + overmareY));
			add(entities.stableWindow1(30 + overmareX, 28 + overmareY));
			add(entities.stableWindow1(31 + overmareX, 28 + overmareY));
			add(entities.stableWindow1(32 + overmareX, 28 + overmareY));
			add(entities.stableWindow1(34 + overmareX, 28 + overmareY));
			add(entities.stableWindow1(33 + overmareX, 28 + overmareY));
			add(entities.stableWallTopSide(27 + overmareX, 24 + overmareY));
			add(entities.stableWallTopSide(27 + overmareX, 27 + overmareY));
			add(entities.stableWallTopSide(27 + overmareX, 30 + overmareY));
			add(entities.stableWallTopSide(36 + overmareX, 24 + overmareY));
			add(entities.stableWallTopSideShortNoCollider(36 + overmareX, 27 + overmareY));
			add(entities.stableWallTopSide(41 + overmareX, 24 + overmareY));
			add(entities.stableWallTopSide(41 + overmareX, 27 + overmareY));
			add(entities.stableWallTopSide(41 + overmareX, 30 + overmareY));
			add(entities.stableWallMiddle(35.875 + overmareX, 24.958 + overmareY));
			add(entities.stellar1metal(27.906 + overmareX, 22.67 + overmareY));
			add(entities.table1metal(35.313 + overmareX, 22.042 + overmareY));
			add(entities.table1metal(35.313 + overmareX, 23.167 + overmareY));
			add(entities.terminal1left(35.281 + overmareX, 23.208 + overmareY));
			add(entities.terminal1left(35.313 + overmareX, 22.125 + overmareY));
			add(entities.posterHardworkTall(31.5 + overmareX, 22 + overmareY));
			add(entities.posterholderwork(31.5 + overmareX, 22 + overmareY));
			add(entities.stableWall(36 + overmareX, 22 + overmareY));
			add(entities.stableWall(36 + overmareX, 28 + overmareY));
			add(entities.stableWallTopSideBehindNoCollider(36 + overmareX, 27.958 + overmareY));
			add(entities.stableWallTop(28.5 + overmareX, 22 + overmareY));
			add(entities.stableWallTop(31.5 + overmareX, 22 + overmareY));
			add(entities.stableWallTop(34.5 + overmareX, 22 + overmareY));
			add(entities.stableWallTop(37.5 + overmareX, 22 + overmareY));
			add(entities.stableWallTop(28.5 + overmareX, 28 + overmareY));
			add(entities.stableWallTop(31.5 + overmareX, 28 + overmareY));
			add(entities.stableWallTop(34.5 + overmareX, 28 + overmareY));
			add(entities.stableWallTop(37.5 + overmareX, 28 + overmareY));
			add(entities.stableWallTopCorner3(27 + overmareX, 22 + overmareY));
			add(entities.stableWallTopCorner4(41 + overmareX, 22 + overmareY));
			add(entities.stableWallTop(39.5 + overmareX, 22 + overmareY));
			add(entities.stableWallTop(39.5 + overmareX, 28 + overmareY));
			add(entities.stableWall(40 + overmareX, 28 + overmareY));
			add(entities.stableWall(40 + overmareX, 22 + overmareY));
			add(entities.benchMetal(40.5 + overmareX, 22.083 + overmareY));
			add(entities.benchMetal(40.5 + overmareX, 24.375 + overmareY));
			add(entities.flowerpot1(36.5 + overmareX, 22.083 + overmareY));
			add(entities.table1metal(36.594 + overmareX, 22.042 + overmareY));
			add(entities.stableWallTopMiddleSideLeft(27 + overmareX, 28 + overmareY));
			add(entities.stableWallTopMiddleSideRight(41 + overmareX, 28 + overmareY));
			add(entities.stableWallTopMiddleTop(36 + overmareX, 22 + overmareY));
			add(entities.stableWallTopMiddleBottomNoCollision(36 + overmareX, 28 + overmareY));
		}
	}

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
		if (spawn === 1) {
			createStableDoor(39.5, 57, '', world, map);
			placeInRow(38, 67, 11, 1, entities.stableWindow1, add);
			add(entities.stableWallLong(41, 57));
			add(entities.stableWallLong(44, 57));
			add(entities.stableWallLong(47, 57));
			add(entities.stableWindowLeft(37, 67));
			add(entities.stableWindowRight(49, 67));
			add(entities.stableWallTopMiddleSideLeft(37, 67));
			add(entities.stableWallTopMiddleSideLeft(37, 57));
			add(entities.stableWallTopMiddleSideRight(50, 57));
			add(entities.stableWallTopMiddleSideRight(50, 67));
			add(entities.stableWallTopSide(37, 59));
			add(entities.stableWallTopSide(37, 62));
			add(entities.stableWallTopSide(37, 65));
			add(entities.stableWallTopSide(50, 59));
			add(entities.stableWallTopSide(50, 62));
			add(entities.stableWallTopSide(50, 65));
			add(entities.stableWallTopSideShort(37, 66));
			add(entities.stableWallTopSideShort(50, 66));
			add(entities.stableWallTopSideBehind(37, 67));
			add(entities.stableWallTopSideBehind(50, 67));
			add(entities.stableWallTop(39, 67));
			add(entities.stableWallTop(42, 67));
			add(entities.stableWallTop(45, 67));
			add(entities.stableWallTop(48, 67));
			add(entities.stableWall(37, 57));
			add(entities.stableWallTop(39, 57));
			add(entities.stableWallTop(42, 57));
			add(entities.stableWallTop(45, 57));
			add(entities.stableWallTop(48, 57));

			add(entities.stableGymWeight2Table(47, 57.125));
			add(entities.stableGymWeight2Table(44.469, 57.125));
			add(entities.stableGymWeight2Weight(46.969, 57.375));
			add(entities.stableGymWeight2Weight(44.438, 57.375));
			add(entities.stableGymWeight1(42.375, 57.125));
			add(entities.stableGymWeight1(49.031, 57.125));

			const mem = 1.75;
			treadmillLeft(37.75, 65.5-mem*3, false);
			treadmillLeft(37.75, 65.5-mem*2);
			treadmillLeft(37.75, 65.5-mem, true);
			treadmillLeft(37.75, 65.5, true);

			treadmillRight(47, 65.5-mem*2, true);
			treadmillRight(47, 65.5-mem, true);
			treadmillRight(47, 65.5, true);

			add(entities.posterSafeTall(44, 57));
			add(entities.posterSportTall(47.5, 57));
			add(entities.posterholder(44, 57));
			add(entities.posterholder(47.5, 57));
		}
	}

	function powerroom (spawn: number) {
		if (spawn === 1) {
		}
	}

	function library (spawn: number) {
		if (spawn === 1) {
			createStableDoor(42.5, 35, '', world, map);

			add(entities.neonStableNoneLibrary(48.313, 32.875));
			add(entities.neonStableNoneLibrary(52.875, 32.875));
			add(entities.neonStableNoneLibrary(57.625, 32.875));


			add(entities.stableWallTop(54 + libX, 20 + libY));
			add(entities.stableWallTop(57 + libX, 20 + libY));
			add(entities.stableWallTopShort(59 + libX, 20 + libY));
			add(entities.stableWallTopCorner3(45 + libX, 20 + libY));
			add(entities.stableWallTopCorner4(60 + libX, 20 + libY));
			add(entities.stableWallTopShort(46 + libX, 20 + libY));
			add(entities.stableWallTopSide(45 + libX, 22 + libY));
			add(entities.stableWallTopSide(45 + libX, 25 + libY));
			add(entities.stableWallTopSide(45 + libX, 28 + libY));
			add(entities.stableWallTopSide(60 + libX, 22 + libY));
			add(entities.stableWallTopSide(60 + libX, 25 + libY));
			add(entities.stableWallTopSide(60 + libX, 28 + libY));
			add(entities.stableWallTopSideBehind(45 + libX, 29 + libY));
			add(entities.stableWallTopSideBehind(60 + libX, 29 + libY));
			add(entities.stableLibraryBookshelfSideLong(59.250 + libX, 21.250 + libY));
			add(entities.stableLibraryBookshelfSideLong(59.250 + libX, 25.042 + libY));
			add(entities.stableLibraryBookshelfSideLong(59.250 + libX, 28.84 + libY));
			add(entities.stableLibraryBookshelfLong2(56.125 + libX, 23.875 + libY));
			add(entities.stableLibraryBookshelfLong3(56.125 + libX, 27.625 + libY));
			add(entities.stableLibraryBookshelfLong2(52.625 + libX, 23.875 + libY));
			add(entities.stableLibraryBookshelfLong1(52.625 + libX, 27.625 + libY));
			add(entities.stableLibraryBookshelfLong1(45.688, 20.125));
			add(entities.stableLibraryBookshelfLong3(49.188, 20.125));
			add(entities.stableLibraryBookshelfLong2(52.625, 20.125));
			add(entities.stableLibraryBookshelfLong1(56.125, 20.125));
			add(entities.stableLibraryBookshelf1(45.688, 23.875));
			add(entities.stableLibraryBookshelf2(45.688, 27.625));
			add(entities.stableLibraryBookshelf3(50.719, 23.875));
			add(entities.stableLibraryBookshelf1(50.719, 27.625));
			add(entities.stableLibraryBookshelfLong3(40.65625, 25.125));
			add(entities.stableWallTopSide(40, 27));
			add(entities.stableWallTopSide(40, 30));
			add(entities.stableLibraryBookshelfSide2(40.156, 26.333));
			add(entities.retrochairleftA(42.031, 26.875));
			add(entities.terminal1diag1(42.71875, 28.125));
			add(entities.stableLibraryBookshelfSideLong2(45.15625 + libX, 21.25 + libY));
			add(entities.stableLibraryBookshelfSideLong2(45.15625 + libX, 25.042 + libY));

			add(entities.stableLibraryBookPile2(40.625, 28.125));
			add(entities.stableLibraryBook1(52.469, 32.625));
			add(entities.stableLibraryBook2(47.969, 32.875));
			add(entities.stableLibraryBookOpen1(47.688, 32.542));
			add(entities.stableLibraryBookOpen2(57.906, 32.958));
			add(entities.stableLibraryBookOpen3(57.281, 32.292));
			add(entities.stableLibraryBookPile1(57.250, 33.375));


			add(entities.shelterSofaLeft(58.469, 32.125));
			add(entities.shelterSofaLeft(53.875, 32.125));
			add(entities.shelterSofaLeft(49.281, 32.125));
			add(entities.shelterSofaRight(55.344, 32.125));
			add(entities.shelterSofaRight(50.750, 32.125));
			add(entities.shelterSofaRight(46.156, 32.125));
			add(entities.table2metal(57.563, 32.292));
			add(entities.table2metal(52.969, 32.292));
			add(entities.table2metal(48.34375, 32.292));
			add(entities.shelterSofaBack(46.281, 34.292));
			add(entities.shelterSofaBack(50.28125, 34.292));
			add(entities.shelterSofaBack(50.875, 34.292));
			add(entities.shelterSofaBack(54.906, 34.292));
			add(entities.shelterSofaBack(55.469, 34.292));
			add(entities.shelterSofaBack(59.5, 34.292));

			//add(entities.stableWallHalfLeft(44.5, 35));

			add(entities.stableWallLongNoCover(45, 20));
			add(entities.stableWallLongNoCover(48, 20));
			add(entities.stableWallLongNoCover(51, 20));
			add(entities.stableWallLongNoCover(54, 20));
			add(entities.stableWallLongNoCover(57, 20));
			add(entities.stableWallLongNoCover(40, 25));
			add(entities.stableWallNoCover(43, 25));
			add(entities.stableWallNoCover(44, 25));

			//add(entities.stableLibraryStand(40.125, 28.125));
			//add(entities.stablesecuritystand3(44.40625, 28.125));

			placeInRow(46.5, 35, 4, 3, entities.stableWallHalf, add);

			add(entities.stableWallTopCorner3(40, 25));
			add(entities.stableWallTopMiddleSideLeft(40, 35));
			add(entities.stableWallTopSide(40, 33));
			add(entities.stableWallTopSide(60, 34));
			//add(entities.stableWallHalfRight(59.5, 35));
			add(entities.stableWallHalfSingle(57, 35));
			add(entities.stableWallHalfSingle(58, 35));
			add(entities.stableWallTop(42, 25));
			//add(entities.stableWallTopShortLeft(59.5, 35));
			add(entities.stableWallTop(43, 25));
			add(entities.stableWallTopSideShort(40, 34));
			//add(entities.stableWallTopShortRight(44.125, 35));
			add(entities.stableWallTop(42, 35));
			add(entities.stableWallTop(42.750, 35));
			add(entities.stableWallTopMiddleSideRight(45, 25));
			add(entities.stableWallTopMiddleSideRight(60, 35));
			add(entities.stableWall(40, 35));
			add(entities.stableWallTopSideBehind(40, 35));
			add(entities.stableWallTopSide(60, 37));
			add(entities.stableWallMiddle(44.875, 29.375));
			add(entities.stableWallTop(48, 20));
			add(entities.stableWallTop(51, 20));

			add(entities.stableWallTopCorner1(8.250, 28.000));
			add(entities.stableWallTopCorner2(12.750, 28.000));
			add(entities.stableWallTopCorner3(9.000, 30.000));
			add(entities.stableWallTopCorner4(12.000, 30.000));
			add(entities.stableWall(9.000, 30.000));
			add(entities.stableWall(10.000, 30.000));
			add(entities.stableWall(11.000, 30.000));
			add(entities.stableWall(12.000, 30.000));
			add(entities.stableWall(9.000, 28.000));
			add(entities.stableWall(10.000, 28.000));
			add(entities.stableWall(11.000, 28.000));
			add(entities.stableWall(12.000, 28.000));
		}
	}

	function watertreatment (spawn: number) {
		if (spawn === 1) {
		}
	}

	function garden (spawn: number) {
		if (spawn === 1) {
			placeInRow(4, 71, 14, 1, entities.stableWindow1, add);
			placeInRow(23, 71, 5, 1, entities.stableWindow1, add);
			placeInRow(5, 71, 8, 3, entities.stableWallTop, add);
			placeInColumn(3, 61, 4, 3, entities.stableWallTopSide, add);

			createStableDoor(20.5, 71, '', world, map);

			add(entities.stableWallTop(24, 63));
			add(entities.stableWallTop(27, 63));
			add(entities.stableWallTop(27, 71));
			add(entities.stableWallTopShort(20.5, 59));
			add(entities.stableWallTopShort(21.5, 59));
			add(entities.stableWallTopCorner4(29, 63));
			add(entities.stableWallTopMiddleSideLeft(22, 63));
			add(entities.stableWallTopMiddleSideRight(29, 71));
			add(entities.stableWallTopMiddleSideLeft(3, 71));
			add(entities.stableWallTopCorner4(22, 59));
			add(entities.stableWallTopSide(29, 65.5));
			add(entities.stableWallTopSide(29, 68.5));
			add(entities.stableWallTopSideShort(29, 69.5));
			add(entities.stableWallTopSide(3, 73));
			add(entities.stableWallTopSide(29, 73));

			add(entities.stableWallDiag1(3, 59));
			add(entities.stableWallDiag2(17, 59));
			add(entities.stableWallTall(6, 59));
			add(entities.stableWallTall(7, 59));
			add(entities.stableWallTall(8, 59));
			add(entities.stableWallTall(9, 59));
			add(entities.stableWallTall(10, 59));
			add(entities.stableWallTall(11, 59));
			add(entities.stableWallTall(12, 59));
			add(entities.stableWallTall(13, 59));
			add(entities.stableWallTall(14, 59));
			add(entities.stableWallTall(15, 59));
			add(entities.stableWallTall(16, 59));

			add(entities.stableWindowLeft(3, 71));
			add(entities.stableWindowLeft(22, 71));
			add(entities.stableWindowRight(28, 71));
			add(entities.stableWindowRight(18, 71));
			add(entities.stableWallNoCover(20, 59));
			add(entities.stableWallNoCover(21, 59));
			add(entities.ventFanOn(5.5, 59));
			add(entities.ventFanOn(11.5, 59));
			add(entities.ventFanOn(17.5, 59));
			add(entities.stableWallLongNoCover(22, 63));
			add(entities.stableWallLongNoCover(25, 63));
			add(entities.stableWallNoCover(28, 63));
			add(entities.neonStable1(14.5, 59));
			add(entities.neonStable1(8.5, 59));
			add(entities.ventFanOn(23.5, 63));
			add(entities.neonStable1(25.5, 63));
			add(entities.neonStable1(27.5, 63));
			add(entities.terminal2Green(26.094, 63));
			add(entities.stableWallTopSide(22, 61));
			add(entities.stableWallTopSideShort(22, 62));
			add(entities.stableWallTopSideBehind(22, 63));
			add(entities.stableWallDiagCorner(3, 59));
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
			add(entities.gardenPochva5(4.844, 64.375));
			add(entities.gardenPochva6(4.844, 64.375));
			add(entities.gardenLeika2(4.219, 64.917));
			add(entities.terminal1up(3.750, 63.167));
			add(entities.terminal1down(3.781, 59.958));
			add(entities.clipboardLying3(4.5, 60.333));

			add(entities.gardenPochva5(23.844, 63.708));
			add(entities.gardenPochva6(23.906, 63.708));
			add(entities.gardenPochva5(22.813, 63.667));
			add(entities.gardenPochva2(23.875, 64.5));
			add(entities.gardenPochva5(8.813, 67.917));
			add(entities.gardenPochva2(9.719, 67.67));
			add(entities.gardenLeika1(23.063, 64.250));
			add(entities.gardenLeika1(12.125, 60.542));
			add(entities.gardenLeika3(6.53125, 70.67));
			add(entities.gardenLeika4(16.438, 63.583));
			add(entities.gardenLeika4(7.344, 70.625));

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

			add(entities.gardenZemlya1(7, 60));
			add(entities.gardenZemlya1(11.5, 60));
			add(entities.gardenZemlya1(16, 60));

			add(entities.gardenZemlya1(7, 60+keks));
			add(entities.gardenZemlya1(11.5, 60+keks));
			add(entities.gardenZemlya1(16, 60+keks));

			add(entities.gardenZemlya1(7, 60+keks*2));
			add(entities.gardenZemlya1(11.5, 60+keks*2));
			add(entities.gardenZemlya1(16, 60+keks*2));

			add(entities.gardenZemlya1(7, 60+keks*3));
			add(entities.gardenZemlya1(11.5, 60+keks*3));
			add(entities.gardenZemlya1(16, 60+keks*3));

			add(entities.gardenZemlya2(28, 63));
			add(entities.gardenZemlya2(25, 63));


			add(entities.gardenTree1A(applesX1, applesY1));
			add(entities.gardenApples11(applesX1, applesY1));
			add(entities.gardenTree2A(applesX2, applesY1));
			add(entities.gardenApples23(applesX2, applesY1));
			add(entities.gardenTree3B(applesX3, applesY1));
			add(entities.gardenApples31(applesX3, applesY1));
			add(entities.gardenTree1A(applesX4, applesY1));
			add(entities.gardenApples12(applesX4, applesY1));
			add(entities.gardenTree2C(applesX5, applesY1));
			add(entities.gardenApples21(applesX5, applesY1));
			add(entities.gardenTree3B(applesX6, applesY1));
			add(entities.gardenApples31(applesX6, applesY1));

			add(entities.gardenTree3B(applesX1, applesY2));
			add(entities.gardenApples31(applesX1, applesY2));
			add(entities.gardenTree1A(applesX2, applesY2));
			add(entities.gardenApples13(applesX2, applesY2));
			add(entities.gardenTree2B(applesX3, applesY2));
			add(entities.gardenApples22(applesX3, applesY2));
			add(entities.gardenTree3B(applesX4, applesY2));
			add(entities.gardenApples33(applesX4, applesY2));
			add(entities.gardenTree1A(applesX5, applesY2));
			add(entities.gardenApples12(applesX5, applesY2));
			add(entities.gardenTree2B(applesX6, applesY2));
			add(entities.gardenApples21(applesX6, applesY2));

			add(entities.gardenTree2A(applesX1, applesY3));
			add(entities.gardenApples21(applesX1, applesY3));
			add(entities.gardenTree3B(applesX2, applesY3));
			add(entities.gardenApples33(applesX2, applesY3));
			add(entities.gardenTree1A(applesX3, applesY3));
			add(entities.gardenApples12(applesX3, applesY3));
			add(entities.gardenTree3C(applesX4, applesY3));
			add(entities.gardenApples32(applesX4, applesY3));
			add(entities.gardenTree3A(applesX5, applesY3));
			add(entities.gardenApples33(applesX5, applesY3));
			add(entities.gardenTree1B(applesX6, applesY3));
			add(entities.gardenApples11(applesX6, applesY3));


			add(entities.gardenTree1B(applesX1, applesY4));
			add(entities.gardenApples11(applesX1, applesY4));
			add(entities.gardenTree2A(applesX2, applesY4));
			add(entities.gardenApples21(applesX2, applesY4));
			add(entities.gardenTree2C(applesX3, applesY4));
			add(entities.gardenApples22(applesX3, applesY4));
			add(entities.gardenTree1B(applesX4, applesY4));
			add(entities.gardenApples13(applesX4, applesY4));
			add(entities.gardenTree1A(applesX5, applesY4));
			add(entities.gardenApples12(applesX5, applesY4));
			add(entities.gardenTree3B(applesX6, applesY4));
			add(entities.gardenApples31(applesX6, applesY4));
		}
	}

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
	medbay(1);
	add(entities.stellar1metal(80.000, 123.000));
	add(entities.stellar1metal(82.000, 123.000));
	add(entities.fruitStellar(84.000, 123.000));
	add(entities.drinksStellar(80.000, 123.000));
	add(entities.drinksStellar2(82.000, 123.000));
	add(entities.stellar1metal(84.000, 123.000));
	add(entities.mrebox(86.000, 123.000));
	add(entities.mreTall(86.000, 123.000));
	//elevator
	add(entities.elevatorFloor(19.5, 4.75));
	add(entities.elevatorTop(19.5, 7));

	//door
	const stableElevator = add(entities.stableElevatorOpen(18, 7));
	add(entities.elevatorlamp(19.5, 7));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');
	add(entities.triggerHouseDoor(19.5, 7)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
