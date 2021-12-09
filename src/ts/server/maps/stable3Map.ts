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
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createStableDoor } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { placeInColumn, placeInRow } from '../mapBuildings';
import * as ctrl from '../controllers';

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
	const ctrls = map.controllers;
	ctrls.push(new ctrl.UpdateController(map));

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
	//add(entities.aaaaaaaaaaTree1(20, 77));
	//add(entities.aaaaaaaaaaTree4(22, 77));
	//add(entities.aaaaaaaaaaTree5(24, 77));
	add(entities.superlight(22, 78));
	//add(entities.superlight(29.5, 17));
	add(entities.superlight(42, 60));

	add(entities.stableLibraryBookshelf1(45, 9));
	add(entities.stableLibraryBookshelfLong1(53, 9));

function medbay (spawn: number) {
	if (spawn == 1) {
		add(entities.stableWallHalfMedRight(17, 112.000));
		add(entities.stableWallHalfMedRight(22, 112.000));
		add(entities.stableWallHalfMedRight(27, 112.000));
		add(entities.stableWallHalfMedRight(32, 112.000));

		add(entities.bedRight(21.6875, 112.125));
		add(entities.bedRight(16.6875, 112.125));
		add(entities.bedRight(26.6875, 112.125));
		add(entities.bedRight(31.6875, 112.125));
		add(entities.medTumba2(17.344, 114.042));
		add(entities.medTumba2(22.438, 114.167));
		add(entities.medTumba2(27.438, 114.250));
		add(entities.medTumba2(32.344, 114.083));
		add(entities.ivstand2(26.719, 113.667));
		add(entities.stableWallSideNoCollider(18.000, 114.000));
		add(entities.stableWallSideNoCollider(23.000, 114.000));
		add(entities.stableWallSideNoCollider(28.000, 114.000));

		add(entities.stableWallHalfMedRight(32, 116.000));
		add(entities.stableWallHalfMedRight(17, 116.000));
		add(entities.stableWallHalfMedRight(22, 116.000));
		add(entities.stableWallHalfMedRight(27, 116.000));

		add(entities.stableWallSideShort(18.000, 115.000));
		add(entities.stableWallSideShort(23.000, 115.000));
		add(entities.stableWallSideShort(28.000, 115.000));
		add(entities.table1metal(23.625, 114.458));
		add(entities.table1metal(28.906, 114.542));
		add(entities.table3metal(22.156, 114.292));
		add(entities.table3metal(27.094, 114.333));
		add(entities.flowerpot1(22.219, 114.34));
		add(entities.flowerpot1tall3(17.438, 114.042));
		add(entities.flowerpot1tall3(32.344, 114.042));
		add(entities.terminal1right(23.750, 114.500));

		add(entities.hospitalbedRight(14.375, 114.042));

		add(entities.stableWallHalfMedLeft(13.000, 116.000));
		add(entities.stableWallHalfMedLeft(18.000, 116.000));
		add(entities.stableWallHalfMedLeft(23.000, 116.000));
		add(entities.stableWallHalfMedLeft(28.000, 116.000));
		add(entities.stableWallHalfMedLeft(30.000, 112.000));
		add(entities.stableWallHalfMedLeft(25.000, 112.000));
		add(entities.stableWallHalfMedLeft(20.000, 112.000));
		add(entities.stableWallHalfMedLeft(15.000, 112.000));

		add(entities.stableWallHalfMedSingle(16.000, 112.000));
		add(entities.stableWallHalfMedSingle(21.000, 112.000));
		add(entities.stableWallHalfMedSingle(26.000, 112.000));
		add(entities.stableWallHalfMedSingle(31.000, 112.000));

		add(entities.stableWallHalfMed(14.000, 116.000));
		add(entities.stableWallHalfMed(19.000, 116.000));
		add(entities.stableWallHalfMed(24.000, 116.000));
		add(entities.stableWallHalfMed(29.000, 116.000));

		add(entities.stableWallMiddleBottomNoCollision(18.000, 116.000));
		add(entities.stableWallMiddleBottomNoCollision(23.000, 116.000));
		add(entities.stableWallMiddleBottomNoCollision(28.000, 116.000));
		add(entities.stableWallMiddleSideRight(18.000, 112.000));
		add(entities.stableWallMiddleSideRight(23.000, 112.000));
		add(entities.stableWallMiddleSideRight(28.000, 112.000));
		add(entities.stableWallMiddleSideRight(33.000, 112.000));
		add(entities.stableWallMiddleSideRight(33.000, 116.000));
		add(entities.stableWallMiddleSideLeft(13.000, 116.000));
		add(entities.stableWallSide(13.000, 118.000));
		add(entities.stableWallSide(13.000, 114.34));
		add(entities.stableWallSide(33.000, 118.000));
		add(entities.stableWallSide(33.000, 114.34));

		add(entities.stableWallTopHalfWall(15.000, 112.000));
		add(entities.stableWallTopHalfWall(20.000, 112.000));
		add(entities.stableWallTopHalfWall(25.000, 112.000));
		add(entities.stableWallTopHalfWall(30.000, 112.000));
		add(entities.hospitalbedLeft(21.625, 101.000));
		add(entities.hospitalbedLeft(21.656, 103.375));
		add(entities.hospitalbedRight(14.344, 100.000));
		add(entities.hospitalbedRight(14.406, 102.375));
		add(entities.hospitalbedLeft(21.531, 105.625));
		add(entities.stableWallHalfMedLeft(13.000, 108.000));
		add(entities.stableWallHalfMedLeft(25.000, 108.000));
		add(entities.stableWallHalfMedLeft(30.000, 108.000));
		add(entities.stableWallHalfMedRight(15.000, 108.000));
		add(entities.stableWallHalfMedRight(27.000, 108.000));
		add(entities.stableWallHalfMedRight(32.000, 108.000));
		add(entities.stableWallHalfMedRight(22.000, 108.000));
		add(entities.stableWallHalfMedLeft(19.000, 108.000));
		add(entities.stableWallHalfMedSingle(14.000, 108.000));
		add(entities.stableWallHalfMedSingle(21.000, 108.000));
		add(entities.stableWallHalfMedSingle(26.000, 108.000));
		add(entities.stableWallHalfMedSingle(31.000, 108.000));
		add(entities.stableWallHalfMedSingle(20.000, 108.000));
		add(entities.stableWallMedical(14.500, 100.000));
		add(entities.stableWallMedical(17.500, 100.000));
		add(entities.stableWallMedical(20.500, 100.000));
		add(entities.stableWallMedical(24.500, 104.000));
		add(entities.stableWallMedical(27.500, 104.000));
		add(entities.stableWallMedical(30.500, 104.000));
		add(entities.stableWallSingleMedical(22.500, 100.000));
		add(entities.stableWallSingleMedical(32.500, 104.000));
		add(entities.stableWallSide(13.000, 102.000));
		add(entities.stableWallSide(13.000, 105.000));
		add(entities.stableWallSide(23.000, 102.000));
		add(entities.stableWallSide(23.000, 106.000));
		add(entities.stableWallSideShort(23.000, 107.000));
		add(entities.stableWallSideShort(13.000, 106.000));
		add(entities.stableWallSideShort(13.000, 107.000));
		add(entities.stableWallSideShort(23.000, 103.000));
		add(entities.stableWallTop(25.000, 104.000));
		add(entities.stableWallTop(28.000, 104.000));
		add(entities.stableWallTop(31.000, 104.000));
		add(entities.stableWallTop(15.000, 100.000));
		add(entities.stableWallTop(18.000, 100.000));
		add(entities.stableWallTop(21.000, 100.000));
		add(entities.stableWallSide(28.000, 106.500));
		add(entities.stableWallSide(33.000, 106.500));
		add(entities.stableWallMiddleTop(28.000, 104.000));
		add(entities.stableWallMiddleSideRight(28.000, 108.000));
		add(entities.stableWallMiddleSideRight(33.000, 108.000));
		add(entities.stableWallMiddleSideLeft(23.000, 104.000));
		add(entities.stableWallMiddleSideRight(23.000, 108.000));
		add(entities.stableWallMiddleSideLeft(13.000, 108.000));
		add(entities.stableWallTopRight(23.000, 100.000));
		add(entities.stableWallTopRight(33.000, 104.000));
		add(entities.stableWallTopLeft(13.000, 100.000));
		add(entities.stableWallTopHalfWall(15.500, 108.000));
		add(entities.stableWallTopHalfWall(19.000, 108.000));
		add(entities.stableWallTopHalfWall(25.000, 108.000));
		add(entities.stableWallTopHalfWall(30.000, 108.000));
		add(entities.posterHospitalxray1(16.031, 100.000));
		add(entities.posterHospitalxray2(20.031, 100.000));
		add(entities.stableLabShelf(21.000, 100.125));
		add(entities.stableLabPotion1Yellow(22.219, 100.125));
		add(entities.stableLabPotion2Red(21.813, 100.125));
		add(entities.clipboardHanging(21.531, 103.375));
		add(entities.clipboardHanging(21.031, 101.000));
		add(entities.clipboardHanging(20.875, 105.625));
		add(entities.clipboardHanging(14.750, 102.375));
		add(entities.table1metal(13.750, 106.333));
		add(entities.locker1metalside(13.438, 104.250));
		add(entities.locker1metalside(13.438, 105.125));
		add(entities.terminal1right(13.781, 106.375));
		add(entities.medShirma(14.406, 101.875));
		add(entities.bandagesShelfClean2(22.281, 100.500));
		add(entities.bandagesShelfClean1(21.500, 100.125));
		add(entities.medkitWall1(17.500, 100.000));
		add(entities.intercom(18.500, 100.000));
		add(entities.locker1metalside(13.438, 106.000));
		add(entities.medTumba2(22.375, 105.542));
		add(entities.medTumba2(22.438, 103.083));
		add(entities.ivstand2(21.969, 107.250));
		add(entities.ivstand1(14.219, 102.333));
		add(entities.cctv2(13.406, 100.000));
		add(entities.cctvMoving(18.969, 108.000));
		add(entities.bedRight(26.688, 104.083));
		add(entities.bedRight(31.656, 104.417));
		add(entities.locker2metal(28.500, 104.625));
		add(entities.locker2metal(23.531, 104.667));
		add(entities.medTumba2(32.281, 106.458));
		add(entities.ivstand1(32.000, 104.125));
		add(entities.table3metal(27.250, 106.375));
		add(entities.table1metal(27.188, 105.375));
		add(entities.terminal1left(27.188, 105.417));
		add(entities.flowerpot1(27.281, 106.417));
		add(entities.stableLabPotion3Red(28.563, 114.542));
		add(entities.clipboardLying(29.031, 115.333));
		add(entities.stableLabPencil(29.000, 114.667));
		add(entities.locker1metalBack(18.563, 115.625));
		add(entities.locker1metalBack(19.188, 115.625));
		add(entities.locker1metalBack(19.813, 115.625));
	}
};

function security (spawn: number) {
	if (spawn == 1) {
		createStableDoor(53.5, 70, false, world, map);
		createStableDoor(48.5, 79, false, world, map);
		createStableDoor(42.5, 84, false, world, map);
		createStableDoor(48.5, 84, false, world, map);
		add(entities.stableWallMiddleTop(34.000, 79.000));
		add(entities.stableWallMiddleTop(37.000, 79.000));
		add(entities.stableWallMiddleTop(40.000, 79.000));
		add(entities.BBBstableWallLong(31.000, 79.000));
		add(entities.BBBstableWallLong(34.000, 79.000));
		add(entities.BBBstableWallLong(40.000, 79.000));
		add(entities.BBBstableWallLong(37.000, 79.000));
		add(entities.BBBstableWall(40, 84.000));
		add(entities.BBBstableWallLong(44, 84.000));
		add(entities.stableWallSide(40.000, 81.000));
		add(entities.stableWallSide(37.000, 81.000));
		add(entities.stableWallSide(34.000, 81.000));
		add(entities.stableWallSide(31.000, 81.000));
		add(entities.BBBstableWallLong(43.000, 79.000));
		add(entities.BBBstableWall(46, 79.000));
		add(entities.BBBstableWall(50, 79.000));
		add(entities.stableWallTop(41.500, 84.000));
		add(entities.stableWallTop(44.500, 84.000));
		add(entities.stableWallTop(47.500, 84.000));
		add(entities.stableWallHalfLeft(31.500, 87.000));
		add(entities.stableWallHalfRight(44.500, 87.000));
		add(entities.BBBstableWall(50, 84.000));
		add(entities.stableWallSideBehind(51.000, 83.875));
		add(entities.stableWallSideNoCollider(51, 81));
		add(entities.stableWallSideShort(51, 82));
		add(entities.stableWallSideShort(51, 83));
		add(entities.BBBstableWallLong(51.000, 79));
		add(entities.BBBstableWallLong(54.000, 79));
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

		add(entities.stableJailBarsWall(31.125, 83.750));
		add(entities.stableJailBarsWall(34.125, 83.750));
		add(entities.stableJailBarsWall(37.125, 83.750));
		add(entities.stableJailBarsDoor(38.250, 83.750));
		add(entities.stableJailBarsDoor(35.250, 83.750));
		add(entities.stableJailBarsDoor(32.250, 83.750));

		add(entities.stableSecurityBedSide1(38.46875, 79));
		add(entities.stableSecurityBed(38.46875, 79));
		add(entities.stableSecurityBedSide2(38.46875, 79));
		add(entities.stableSecurityBedSide1(35.46875, 79));
		add(entities.stableSecurityBed(35.46875, 79));
		add(entities.stableSecurityBedSide2(35.46875, 79));
		add(entities.stableSecurityBedSide1(32.46875, 79));
		add(entities.stableSecurityBed(32.46875, 79));
		add(entities.stableSecurityBedSide2(32.46875, 79));

		add(entities.stableWallTopLeft(31.000, 79.000));
		add(entities.stableWallMiddleSideLeft(40.000, 84.000));
		add(entities.stableWallMiddleSideLeft(31.000, 87.000));
		add(entities.stableWallMiddleSideRight(51.000, 84.000));
		add(entities.stableWallMiddleTop(51.000, 79.000));
		placeInRow(33, 79, 8, 3, entities.stableWallTop, add);
		add(entities.BBBstableWallLong(46.000, 70.000));
		add(entities.BBBstableWallLong(49.000, 70.000));
		add(entities.BBBstableWallNoCover(55, 70.000));
		add(entities.BBBstableWallNoCover(56, 70.000));
		add(entities.stableWallTop(48.000, 70.000));
		add(entities.stableWallTop(51.000, 70.000));
		add(entities.stableWallTop(54.000, 70.000));
	}
}

function school (spawn: number) {
	if (spawn == 1) {
		createStableDoor(13.5 + schoolX, 25 + schoolY, false, world, map);
		add(entities.BBBstableWallLong(3.000 + schoolX, 25.000 + schoolY));
		add(entities.BBBstableWallLong(6.000 + schoolX, 25.000 + schoolY));
		add(entities.BBBstableWallLong(9.000 + schoolX, 25.000 + schoolY));
		add(entities.BBBstableWall(15 + schoolX, 25.000 + schoolY));
		add(entities.BBBstableWall(16 + schoolX, 25.000 + schoolY));
		add(entities.kuler(16.4375 + schoolX, 25.875 + schoolY));
		add(entities.stableSchoolBoard(6.65625 + schoolX, 25 + schoolY));
		add(entities.stellar1metal(3.96875 + schoolX, 25.625 + schoolY));
		add(entities.shelterBooks1(3.96875 + schoolX, 25.625 + schoolY));
		add(entities.shelterBooks2(3.96875 + schoolX, 25.625 + schoolY));
		add(entities.shelterBooks3(3.96875 + schoolX, 25.625 + schoolY));
		add(entities.stableSchoolCarpet(7 + schoolX, 33 + schoolY));
		add(entities.stableSchoolCubes(8.281 + schoolX, 34.167 + schoolY));
		add(entities.stableSchoolBall(9.3125 + schoolX, 35.5 + schoolY));
		add(entities.stableSchoolBlocks(5.781 + schoolX, 35.417 + schoolY));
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
};

function lab (spawn: number) {
	if (spawn == 1) {
	add(entities.BBBstableWallLong(22.000 + labX, 7.000 + labY));
	add(entities.BBBstableWallLong(25.000 + labX, 7.000 + labY));
	add(entities.BBBstableWallLong(28.000 + labX, 7.000 + labY));
	add(entities.BBBstableWallLong(31.000 + labX, 7.000 + labY));
	add(entities.BBBstableWallNoCover(34 + labX, 7.000 + labY));
	add(entities.BBBstableWallNoCover(35 + labX, 7.000 + labY));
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
	add(entities.BBBstableWall(34 + labX, 11.000 + labY));
	add(entities.BBBstableWall(35 + labX, 11.000 + labY));
	add(entities.BBBstableWall(26 + labX, 11.000 + labY));
	add(entities.BBBstableWall(22 + labX, 11.000 + labY));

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
	add(entities.BBBstableWallLong(38.000 + poolX, 37.000 + poolY));
	add(entities.BBBstableWallLong(35.000 + poolX, 37.000 + poolY));
	add(entities.BBBstableWallLong(32.000 + poolX, 37.000 + poolY));
	add(entities.BBBstableWallLong(29.000 + poolX, 37.000 + poolY));
	add(entities.BBBstableWall(28 + poolX, 37.000 + poolY));
	add(entities.BBBstableWall(28 + poolX, 48.000 + poolY));
	add(entities.BBBstableWallLong(32.000 + poolX, 48.000 + poolY));
	add(entities.BBBstableWallLong(35.000 + poolX, 48.000 + poolY));
	add(entities.BBBstableWallLong(38.000 + poolX, 48.000 + poolY));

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
	add(entities.stableWallTop(30 + poolX, 37.000 + poolY));
	add(entities.stableWallTop(33 + poolX, 37.000 + poolY));
	add(entities.stableWallTop(36 + poolX, 37.000 + poolY));
	add(entities.stableWallTop(39 + poolX, 37.000 + poolY));
	add(entities.stableWallTopLeft(28.000 + poolX, 37.000 + poolY));
	add(entities.stableWallTopRight(41.000 + poolX, 37.000 + poolY));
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
	add(entities.BBBstableWallLong(30.000 + overmareX, 22.000 + overmareY));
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
	add(entities.BBBstableWall(36 + overmareX, 22.000 + overmareY));
	add(entities.BBBstableWall(36 + overmareX, 28.000 + overmareY));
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
	add(entities.BBBstableWall(40 + overmareX, 28.000 + overmareY));
	add(entities.BBBstableWall(40 + overmareX, 22.000 + overmareY));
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
		placeInRow(38, 67, 11, 1, entities.stableWindow1, add);
		add(entities.BBBstableWallLong(41.000, 57.000));
		add(entities.BBBstableWallLong(44.000, 57.000));
		add(entities.BBBstableWallLong(47.000, 57.000));
		add(entities.stableWindowLeft(37.000, 67.000));
		add(entities.stableWindowRight(49.000, 67.000));
		add(entities.stableWallMiddleSideLeft(37.000, 67.000));
		add(entities.stableWallMiddleSideLeft(37.000, 57.000));
		add(entities.stableWallMiddleSideRight(50.000, 57.000));
		add(entities.stableWallMiddleSideRight(50.000, 67.000));
		add(entities.stableWallSide(37.000, 59.000));
		add(entities.stableWallSide(37.000, 62.000));
		add(entities.stableWallSide(37.000, 65.000));
		add(entities.stableWallSide(50.000, 59.000));
		add(entities.stableWallSide(50.000, 62.000));
		add(entities.stableWallSide(50.000, 65.000));
		add(entities.stableWallSideShort(37.000, 66.000));
		add(entities.stableWallSideShort(50.000, 66.000));
		add(entities.stableWallSideBehind(37.000, 67.000));
		add(entities.stableWallSideBehind(50.000, 67.000));
		add(entities.stableWallTop(39.000, 67.000));
		add(entities.stableWallTop(42.000, 67.000));
		add(entities.stableWallTop(45.000, 67.000));
		add(entities.stableWallTop(48.000, 67.000));
		add(entities.BBBstableWall(37, 57.000));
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
		treadmillLeft(37.75, 65.5-mem*3, false);
		treadmillLeft(37.75, 65.5-mem*2);
		treadmillLeft(37.75, 65.5-mem, true);
		treadmillLeft(37.75, 65.5, true);

		treadmillRight(47, 65.5-mem*2, true);
		treadmillRight(47, 65.5-mem, true);
		treadmillRight(47, 65.5, true);

		add(entities.posterSafeTall(44.000, 57.000));
		add(entities.posterSportTall(47.500, 57.000));
		add(entities.posterholder(44.000, 57.000));
		add(entities.posterholder(47.500, 57.000));
}
};

function powerroom (spawn: number) {
	if (spawn == 1) {
}
};

function library (spawn: number) {
	if (spawn == 1) {
		createStableDoor(42.5, 35, false, world, map);

		add(entities.neonStableNoneLibrary(48.313, 32.875));
		add(entities.neonStableNoneLibrary(52.875, 32.875));
		add(entities.neonStableNoneLibrary(57.625, 32.875));


		add(entities.stableWallTop(54.000 + libX, 20.000 + libY));
		add(entities.stableWallTop(57.000 + libX, 20.000 + libY));
		add(entities.stableWallTopShort(59.000 + libX, 20.000 + libY));
		add(entities.stableWallTopLeft(45.000 + libX, 20.000 + libY));
		add(entities.stableWallTopRight(60.000 + libX, 20.000 + libY));
		add(entities.stableWallTopShort(46.000 + libX, 20.000 + libY));
		add(entities.stableWallSide(45.000 + libX, 22.000 + libY));
		add(entities.stableWallSide(45.000 + libX, 25.000 + libY));
		add(entities.stableWallSide(45.000 + libX, 28.000 + libY));
		add(entities.stableWallSide(60.000 + libX, 22.000 + libY));
		add(entities.stableWallSide(60.000 + libX, 25.000 + libY));
		add(entities.stableWallSide(60.000 + libX, 28.000 + libY));
		add(entities.stableWallSideBehind(45.000 + libX, 29.000 + libY));
		add(entities.stableWallSideBehind(60.000 + libX, 29.000 + libY));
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
		add(entities.stableWallSide(40.000, 27.000));
		add(entities.stableWallSide(40.000, 30.000));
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
		add(entities.shelterSofaBack(59.500, 34.292));

		add(entities.stableWallHalfLeft(44.5, 35));
		add(entities.stableWallHalfRight(64.5, 35));

		add(entities.BBBstableWallLong(45.000, 20.000));
		add(entities.BBBstableWallLong(48.000, 20.000));
		add(entities.BBBstableWallLong(51.000, 20.000));
		add(entities.BBBstableWallLong(54.000, 20.000));
		add(entities.BBBstableWallLong(57.000, 20.000));
		add(entities.BBBstableWallLong(40.000, 25.000));
		add(entities.BBBstableWall(43, 25.000));
		add(entities.BBBstableWall(44, 25.000));

		add(entities.stableLibraryStand(40.125, 28.125));
		add(entities.stablesecuritystand3(44.40625, 28.125));

		placeInRow(46.5, 35, 4, 3, entities.stableWallHalf, add);

		add(entities.stableWallTopLeft(40.000, 25.000));
		add(entities.stableWallMiddleSideLeft(40.000, 35.000));
		add(entities.stableWallSide(40.000, 33.000));
		add(entities.stableWallSide(60.000, 34.000));
		add(entities.stableWallHalfRight(59.500, 35.000));
		add(entities.stableWallHalfSingle(57.000, 35.000));
		add(entities.stableWallHalfSingle(58.000, 35.000));
		add(entities.stableWallTop(42.000, 25.000));
		add(entities.stableWallTopShortLeft(59.500, 35.000));
		add(entities.stableWallTop(43.000, 25.000));
		add(entities.stableWallSideShort(40.000, 34.000));
		add(entities.stableWallTopShortRight(44.125, 35.000));
		add(entities.stableWallTop(42.000, 35.000));
		add(entities.stableWallTop(42.750, 35.000));
		add(entities.stableWallMiddleSideRight(45.000, 25.000));
		add(entities.stableWallMiddleSideRight(60.000, 35.000));
		add(entities.BBBstableWall(40, 35.000));
		add(entities.stableWallSideBehind(40.000, 35.000));
		add(entities.stableWallSide(60.000, 37.000));
		add(entities.stableWallMiddleCenterBottom(44.875, 29.375));
		add(entities.stableWallTop(48.000, 20.000));
		add(entities.stableWallTop(51.000, 20.000));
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

		add(entities.stableWallTop(24.000, 63.000));
		add(entities.stableWallTop(27.000, 63.000));
		add(entities.stableWallTop(27.000, 71.000));
		add(entities.stableWallTopShort(20.500, 59.000));
		add(entities.stableWallTopShort(21.500, 59.000));
		add(entities.stableWallTopRight(29.000, 63.000));
		add(entities.stableWallMiddleSideLeft(22.000, 63.000));
		add(entities.stableWallMiddleSideRight(29.000, 71.000));
		add(entities.stableWallMiddleSideLeft(3.000, 71.000));
		add(entities.stableWallTopRight(22.000, 59.000));
		add(entities.stableWallSide(29.000, 65.500));
		add(entities.stableWallSide(29.000, 68.500));
		add(entities.stableWallSideShort(29.000, 69.500));
		add(entities.stableWallSide(3.000, 73.000));
		add(entities.stableWallSide(29.000, 73.000));

		add(entities.BBBstableWallDiag1(3.000, 59.000));
		add(entities.BBBstableWallDiag2(17.000, 59.000));
		add(entities.BBBstableWallTall(6.000, 59.000));
		add(entities.BBBstableWallTall(7.000, 59.000));
		add(entities.BBBstableWallTall(8.000, 59.000));
		add(entities.BBBstableWallTall(9.000, 59.000));
		add(entities.BBBstableWallTall(10.000, 59.000));
		add(entities.BBBstableWallTall(11.000, 59.000));
		add(entities.BBBstableWallTall(12.000, 59.000));
		add(entities.BBBstableWallTall(13.000, 59.000));
		add(entities.BBBstableWallTall(14.000, 59.000));
		add(entities.BBBstableWallTall(15.000, 59.000));
		add(entities.BBBstableWallTall(16.000, 59.000));
		add(entities.BBBstableWallLong(22.000, 63.000));

		add(entities.stableWindowLeft(3.000, 71.000));
		add(entities.stableWindowLeft(22.000, 71.000));
		add(entities.stableWindowRight(28.000, 71.000));
		add(entities.stableWindowRight(18.000, 71.000));
		add(entities.BBBstableWallNoCover(20, 59.000));
		add(entities.BBBstableWallNoCover(21, 59.000));
		add(entities.ventFanOn(5.500, 59.000));
		add(entities.ventFanOn(11.500, 59.000));
		add(entities.ventFanOn(17.500, 59.000));
		add(entities.BBBstableWallLong(25.000, 63.000));
		add(entities.neonStable1(14.500, 59.000));
		add(entities.neonStable1(8.500, 59.000));
		add(entities.ventFanOn(23.500, 63.000));
		add(entities.BBBstableWall(28, 63.000));
		add(entities.neonStable1(25.500, 63.000));
		add(entities.neonStable1(27.500, 63.000));
		add(entities.terminal2Green(26.094, 63.000));
		add(entities.stableWallSide(22.000, 61.000));
		add(entities.stableWallSideShort(22.000, 62.000));
		add(entities.stableWallSideBehind(22.000, 63.000));
		add(entities.BBBstableWallDiagCorner(3, 59));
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
medbay(1);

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
