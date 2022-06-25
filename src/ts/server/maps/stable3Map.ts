import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createStableDoor, upscaleTiles } from '../mapUtils';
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
	const map = createServerMap('stable3', MapType.Stable, 25, 30, TileType.None);

	//function addEntities(entities: ServerEntity[]) {
	//return entities.map(add);
	//}

	map.spawnArea = rect(9.5, 8, 2, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor3', rect(9.5, 8, 2, 1));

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
	
	add(entities.superlight(71, 7));
	add(entities.superlight(77, 7));
	add(entities.superlight(83, 7));
	add(entities.superlight(89, 7));
	add(entities.superlight(65, 7));
	*/

	//room coordinates
	const labX = -17;
	const labY = 172;
	const poolX = -23;
	const poolY = 154.5;
	const gardenX = 20;
	const gardenY = 132;

	//water treatment
	//library
	//body incinerator
	//add(entities.gardenTree1(20, 77));
	//add(entities.gardenTree4(22, 77));
	//add(entities.gardenTree5(24, 77));
	//add(entities.superlight(29.5, 17));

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

	/*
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
	*/

	function garden (spawn: number) {
		if (spawn === 1) {
			placeInRow(4 + gardenX, 71 + gardenY, 14, 1, entities.stableWindow1, add);
			placeInRow(23 + gardenX, 71 + gardenY, 5, 1, entities.stableWindow1, add);
			placeInRow(5 + gardenX, 71 + gardenY, 8, 3, entities.stableWallTop, add);
			placeInColumn(3 + gardenX, 61 + gardenY, 4, 3, entities.stableWallTopSide, add);

			createStableDoor(20.5 + gardenX, 71 + gardenY, '', world, map);

			add(entities.stableWallTop(24 + gardenX, 63 + gardenY));
			add(entities.stableWallTop(27 + gardenX, 63 + gardenY));
			add(entities.stableWallTop(27 + gardenX, 71 + gardenY));
			add(entities.stableWallTopShort(20.5 + gardenX, 59 + gardenY));
			add(entities.stableWallTopShort(21.5 + gardenX, 59 + gardenY));
			add(entities.stableWallTopCorner4(29 + gardenX, 63 + gardenY));
			add(entities.stableWallTopMiddleSideLeft(22 + gardenX, 63 + gardenY));
			add(entities.stableWallTopMiddleSideRight(29 + gardenX, 71 + gardenY));
			add(entities.stableWallTopMiddleSideLeft(3 + gardenX, 71 + gardenY));
			add(entities.stableWallTopCorner4(22 + gardenX, 59 + gardenY));
			add(entities.stableWallTopSide(29 + gardenX, 65.5 + gardenY));
			add(entities.stableWallTopSide(29 + gardenX, 68.5 + gardenY));
			add(entities.stableWallTopSideShort(29 + gardenX, 69.5 + gardenY));
			add(entities.stableWallTopSide(3 + gardenX, 73 + gardenY));
			add(entities.stableWallTopSide(29 + gardenX, 73 + gardenY));

			add(entities.stableWallDiag1(3 + gardenX, 59 + gardenY));
			add(entities.stableWallDiag2(17 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(6 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(7 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(8 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(9 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(10 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(11 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(12 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(13 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(14 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(15 + gardenX, 59 + gardenY));
			add(entities.stableWallTall(16 + gardenX, 59 + gardenY));

			add(entities.stableWindowLeft(3 + gardenX, 71 + gardenY));
			add(entities.stableWindowLeft(22 + gardenX, 71 + gardenY));
			add(entities.stableWindowRight(28 + gardenX, 71 + gardenY));
			add(entities.stableWindowRight(18 + gardenX, 71 + gardenY));
			add(entities.stableWallNoCover(20 + gardenX, 59 + gardenY));
			add(entities.stableWallNoCover(21 + gardenX, 59 + gardenY));
			add(entities.ventFanOn(5.5 + gardenX, 59 + gardenY));
			add(entities.ventFanOn(11.5 + gardenX, 59 + gardenY));
			add(entities.ventFanOn(17.5 + gardenX, 59 + gardenY));
			add(entities.stableWallLongNoCover(22 + gardenX, 63 + gardenY));
			add(entities.stableWallLongNoCover(25 + gardenX, 63 + gardenY));
			add(entities.stableWallNoCover(28 + gardenX, 63 + gardenY));
			add(entities.neonStable1(14.5 + gardenX, 59 + gardenY));
			add(entities.neonStable1(8.5 + gardenX, 59 + gardenY));
			add(entities.ventFanOn(23.5 + gardenX, 63 + gardenY));
			add(entities.neonStable1(25.5 + gardenX, 63 + gardenY));
			add(entities.neonStable1(27.5 + gardenX, 63 + gardenY));
			add(entities.terminal2Green(26.094 + gardenX, 63 + gardenY));
			add(entities.stableWallTopSide(22 + gardenX, 61 + gardenY));
			add(entities.stableWallTopSideShort(22 + gardenX, 62 + gardenY));
			add(entities.stableWallTopSideBehind(22 + gardenX, 63 + gardenY));
			//add(entities.stableWallDiagCorner(3 + gardenX, 59 + gardenY));
			add(entities.locker2metal(18.90625 + gardenX, 59.458 + gardenY));
			add(entities.locker2metal(19.563 + gardenX, 59.458 + gardenY));
			add(entities.locker1metal(20.219 + gardenX, 59.458 + gardenY));
			add(entities.locker2metal(20.875 + gardenX, 59.458 + gardenY));
			add(entities.locker1metal(21.53125 + gardenX, 59.458 + gardenY));
			add(entities.locker1metalside(21.53125 + gardenX, 59.958333333333336 + gardenY));
			add(entities.locker1metalside(21.53125 + gardenX, 60.833333333333336 + gardenY));
			add(entities.locker1metalside(21.53125 + gardenX, 61.708333333333336 + gardenY));
			add(entities.stellar1metal(4.031 + gardenX, 70.750 + gardenY));
			add(entities.table2metal(4.031 + gardenX, 59.042 + gardenY));
			add(entities.table1metal(3.750 + gardenX, 63.125 + gardenY));
			add(entities.gardenPochva5(4.844 + gardenX, 64.375 + gardenY));
			add(entities.gardenPochva6(4.844 + gardenX, 64.375 + gardenY));
			add(entities.gardenLeika2(4.219 + gardenX, 64.917 + gardenY));
			add(entities.terminal1up(3.750 + gardenX, 63.167 + gardenY));
			add(entities.terminal1down(3.781 + gardenX, 59.958 + gardenY));
			add(entities.clipboardLying3(4.5 + gardenX, 60.333 + gardenY));

			add(entities.gardenPochva5(23.844 + gardenX, 63.708 + gardenY));
			add(entities.gardenPochva6(23.906 + gardenX, 63.708 + gardenY));
			add(entities.gardenPochva5(22.813 + gardenX, 63.667 + gardenY));
			add(entities.gardenPochva2(23.875 + gardenX, 64.5 + gardenY));
			add(entities.gardenPochva5(8.813 + gardenX, 67.917 + gardenY));
			add(entities.gardenPochva2(9.719 + gardenX, 67.67 + gardenY));
			add(entities.gardenLeika1(23.063 + gardenX, 64.250 + gardenY));
			add(entities.gardenLeika1(12.125 + gardenX, 60.542 + gardenY));
			add(entities.gardenLeika3(6.53125 + gardenX, 70.67 + gardenY));
			add(entities.gardenLeika4(16.438 + gardenX, 63.583 + gardenY));
			add(entities.gardenLeika4(7.344 + gardenX, 70.625 + gardenY));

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

			add(entities.gardenZemlya1(7 + gardenX, 60 + gardenY));
			add(entities.gardenZemlya1(11.5 + gardenX, 60 + gardenY));
			add(entities.gardenZemlya1(16 + gardenX, 60 + gardenY));
			
			add(entities.gardenZemlya1(7 + gardenX, 60+keks + gardenY));
			add(entities.gardenZemlya1(11.5 + gardenX, 60+keks + gardenY));
			add(entities.gardenZemlya1(16 + gardenX, 60+keks + gardenY));
			
			add(entities.gardenZemlya1(7 + gardenX, 60+keks*2 + gardenY));
			add(entities.gardenZemlya1(11.5 + gardenX, 60+keks*2 + gardenY));
			add(entities.gardenZemlya1(16 + gardenX, 60+keks*2 + gardenY));
			
			add(entities.gardenZemlya1(7 + gardenX, 60+keks*3 + gardenY));
			add(entities.gardenZemlya1(11.5 + gardenX, 60+keks*3 + gardenY));
			add(entities.gardenZemlya1(16 + gardenX, 60+keks*3 + gardenY));
			
			add(entities.gardenZemlya2(28 + gardenX, 63 + gardenY));
			add(entities.gardenZemlya2(25 + gardenX, 63 + gardenY));
			
			
			add(entities.gardenTree1A(applesX1 + gardenX, applesY1 + gardenY));
			add(entities.gardenApples11(applesX1 + gardenX, applesY1 + gardenY));
			add(entities.gardenTree2A(applesX2 + gardenX, applesY1 + gardenY));
			add(entities.gardenApples23(applesX2 + gardenX, applesY1 + gardenY));
			add(entities.gardenTree3B(applesX3 + gardenX, applesY1 + gardenY));
			add(entities.gardenApples31(applesX3 + gardenX, applesY1 + gardenY));
			add(entities.gardenTree1A(applesX4 + gardenX, applesY1 + gardenY));
			add(entities.gardenApples12(applesX4 + gardenX, applesY1 + gardenY));
			add(entities.gardenTree2C(applesX5 + gardenX, applesY1 + gardenY));
			add(entities.gardenApples21(applesX5 + gardenX, applesY1 + gardenY));
			add(entities.gardenTree3B(applesX6 + gardenX, applesY1 + gardenY));
			add(entities.gardenApples31(applesX6 + gardenX, applesY1 + gardenY));
			
			add(entities.gardenTree3B(applesX1 + gardenX, applesY2 + gardenY));
			add(entities.gardenApples31(applesX1 + gardenX, applesY2 + gardenY));
			add(entities.gardenTree1A(applesX2 + gardenX, applesY2 + gardenY));
			add(entities.gardenApples13(applesX2 + gardenX, applesY2 + gardenY));
			add(entities.gardenTree2B(applesX3 + gardenX, applesY2 + gardenY));
			add(entities.gardenApples22(applesX3 + gardenX, applesY2 + gardenY));
			add(entities.gardenTree3B(applesX4 + gardenX, applesY2 + gardenY));
			add(entities.gardenApples33(applesX4 + gardenX, applesY2 + gardenY));
			add(entities.gardenTree1A(applesX5 + gardenX, applesY2 + gardenY));
			add(entities.gardenApples12(applesX5 + gardenX, applesY2 + gardenY));
			add(entities.gardenTree2B(applesX6 + gardenX, applesY2 + gardenY));
			add(entities.gardenApples21(applesX6 + gardenX, applesY2 + gardenY));
			
			add(entities.gardenTree2A(applesX1 + gardenX, applesY3 + gardenY));
			add(entities.gardenApples21(applesX1 + gardenX, applesY3 + gardenY));
			add(entities.gardenTree3B(applesX2 + gardenX, applesY3 + gardenY));
			add(entities.gardenApples33(applesX2 + gardenX, applesY3 + gardenY));
			add(entities.gardenTree1A(applesX3 + gardenX, applesY3 + gardenY));
			add(entities.gardenApples12(applesX3 + gardenX, applesY3 + gardenY));
			add(entities.gardenTree3C(applesX4 + gardenX, applesY3 + gardenY));
			add(entities.gardenApples32(applesX4 + gardenX, applesY3 + gardenY));
			add(entities.gardenTree3A(applesX5 + gardenX, applesY3 + gardenY));
			add(entities.gardenApples33(applesX5 + gardenX, applesY3 + gardenY));
			add(entities.gardenTree1B(applesX6 + gardenX, applesY3 + gardenY));
			add(entities.gardenApples11(applesX6 + gardenX, applesY3 + gardenY));
			
			
			add(entities.gardenTree1B(applesX1 + gardenX, applesY4 + gardenY));
			add(entities.gardenApples11(applesX1 + gardenX, applesY4 + gardenY));
			add(entities.gardenTree2A(applesX2 + gardenX, applesY4 + gardenY));
			add(entities.gardenApples21(applesX2 + gardenX, applesY4 + gardenY));
			add(entities.gardenTree2C(applesX3 + gardenX, applesY4 + gardenY));
			add(entities.gardenApples22(applesX3 + gardenX, applesY4 + gardenY));
			add(entities.gardenTree1B(applesX4 + gardenX, applesY4 + gardenY));
			add(entities.gardenApples13(applesX4 + gardenX, applesY4 + gardenY));
			add(entities.gardenTree1A(applesX5 + gardenX, applesY4 + gardenY));
			add(entities.gardenApples12(applesX5 + gardenX, applesY4 + gardenY));
			add(entities.gardenTree3B(applesX6 + gardenX, applesY4 + gardenY));
			add(entities.gardenApples31(applesX6 + gardenX, applesY4 + gardenY));
		}
	}

	lab(1);
	pool(1);
	garden(1);
	//elevator
	add(entities.elevatorFloor(10.5, 4.75));
	add(entities.elevatorTop(10.5, 7));

	//door
	const stableElevator = add(entities.stableElevatorOpen(9, 7));
	add(entities.elevatorlamp(10.5, 7));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
	//add(entities.triggerHouseDoor(10.5, 6)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');

	// I whish I knew what I am looking at...Terncode
	if(DEVELOPMENT || BETA) {
		const xxx = 2;
		const yyy = 2;
		const yyy1 = 0;
		const yyy2 = 0;
		const yyy3 = 4;
		const yyy4 = 4;
		const xxx1 = 0;
		const xxx2 = 4;
		const xxx3 = 0;
		const xxx4 = 4;
		add(entities.signQuestion(0 + xxx + xxx1, 0 + yyy + yyy1 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		
		add(entities.signQuestion(0 + xxx + xxx2, 0 + yyy + yyy2 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		
		add(entities.signQuestion(0 + xxx + xxx3, 0 + yyy + yyy3 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		
		add(entities.signQuestion(0 + xxx + xxx4, 0 + yyy + yyy4 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
	
		add(entities.stableElevatorOpen(35, 5))
		add(entities.stableElevatorOpen(60, 5));
		add(entities.testmap3(14, 3));

		add(entities.stableWallArcDecontamination(18, 11));
		add(entities.stableDoorAlarmDecontamination(18, 11));
		add(entities.trigger15x1(18, 10.417));
		//add(entities.testmap3(18, 11));
	}

	add(entities.stableDrain1(10, 16));
	add(entities.stablePoolWatertile(10, 16));
	add(entities.stableWallHalf(4, 17));
	add(entities.stableWallHalfSideMiddleLeft(7, 18));
	add(entities.stableWallHalfSideCornerRight(7, 17));
	add(entities.stableWallHalfSideCornerRight(8.000, 15.000));
	add(entities.stableWallHalfSideMiddle(8.000, 16.000));
	add(entities.stableWallHalfSecurity(8.250, 15.000));

	add(entities.stableWallNoCover(16, 15));
	add(entities.stableWallNoCover(18, 15));
	add(entities.stableWallNoCover(20, 15));
	add(entities.stableWallNoCover(22, 15));
	add(entities.stableWallNoCover(24, 15));
	add(entities.stableWallNoCover(26, 15));
	add(entities.stableWallNoCover(28, 15));

	add(entities.stablePipes1(16, 15));
	add(entities.stablePipes2(18, 15));
	add(entities.stablePipes3(20, 15));
	add(entities.stablePipes4(22, 15));
	add(entities.stablePipes5(24, 15));

	add(entities.stableWallHalfLeftCorner1(8.000, 20.000));
	add(entities.stableWallHalfRightCorner1(10.000, 20.000));
	add(entities.stableWallHalfSideMiddleLeft(8.750, 21.000));
	add(entities.stableWallHalfSideMiddle(10.000, 21.000));

	add(entities.stablePoolWatertile(20.000, 19.000));
	add(entities.stablePoolWatertileLeft(21.000, 19.000));
	add(entities.stablePoolWatertileRight(19.000, 19.000));

	add(entities.stableWallDiag1(14.000, 21.000));
	add(entities.stableWallDiag2(18.000, 21.000));
	add(entities.stableWall(13.000, 21.000));
	add(entities.stableWall(21.000, 21.000));
	add(entities.stableWallTall(17.000, 21.000));

	add(entities.superlight(6, 12));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
