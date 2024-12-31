import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createAddToMap } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { UpdateController, WallController } from '../controllers';
import { TileType, WallType } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { sample } from '../../common/utils';
import { MapType } from '../../common/interfaces/commonInterfaces';
import { createCoolDownGive, createHoverVoid } from '../controllerUtils';
import { mainMinimapMap } from './utils/minimap';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'motelRoomLeft.json'), 'utf8'));

export function createMotelRoom1Map(world: World): ServerMap {
	const map = createServerMap(
		'motelRoom1', MapType.Interior, 3, 3, mainMinimapMap(307, 36, world.holiday), TileType.None,
		MapUsage.Public, world
	);

	const { addScreen, addWorld: add } = createAddToMap(world, map);

	map.spawnArea = rect(9.5, 18, 2, 0.5);
	map.tilesLocked = true;
	add(entities.trigger3x1(10.5, 18.5)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut1');

	deserializeMap(map, mapData);


	const bookTypesBluePurple = [
		entities.bookHeldBlue, entities.bookHeldPurple
	].map(e => e.type);

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.isTall = (x, y) => {
		if (x > 3 && x < map.width - 4) {
			if (y !== 6 && y !== 23) {
				return false;
			}
		}
		return true;
	};

	if (wallController.toggleWall) {
		//top wall
		for (let x = 7; x < 13 ; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		for (let x = 12; x < 17; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		//toilet
		for (let x = 7; x < 12 ; x++) {
			wallController.toggleWall(x, 10, true, WallType.Interior2);
		}
		for (let y = 6; y < 10; y++) {
			if (y !== 7 && y !== 8) {
				wallController.toggleWall(12, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 7; x < 17; x++) {
			if (x !== 9 && x !== 10 && x !== 11) {
				wallController.toggleWall(x, 19, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6; y < 19; y++) {
			wallController.toggleWall(7, y, false, WallType.Interior2);
		}
		for (let y = 6; y < 19; y++) {
			wallController.toggleWall(17, y, false, WallType.Interior2);
		}
	}
	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	addScreen(setFacingRight(setOverrideZ(entities.drinkWorldMug(515, 368), 16))).interact = createCoolDownGive(entities.mug1Inv.type);
	addScreen(entities.bedDoubleLeft(262, 286));
	addScreen(entities.bed2Left(262, 359));
	addScreen(entities.stableFurnitureCabinetWood1(499, 170));
	addScreen(entities.stableFurnitureCabinetMetalLeft(527, 227));
	addScreen(setOverrideZ(entities.mm2window(413, 147), -9));
	addScreen(entities.stableFurnitureDresserFront1(275, 250));
	addScreen(entities.nightstand1side(240, 275));
	addScreen(entities.nightstand1side(240, 398));
	addScreen(entities.kitchenCornerBackLeft(524, 430));
	addScreen(entities.kitchenCabinetLeft(524, 410));
	addScreen(entities.kitchenCabinetLeft(524, 368));
	addScreen(entities.kitchenSinkLeft(524, 389));
	addScreen(entities.ovenBack(463, 430));
	addScreen(entities.kitchenCabinetBack(493, 430));
	addScreen(entities.ovenside(440, 435));
	addScreen(entities.pan1(450, 433));
	addScreen(entities.floorhanger(269, 444));
	addScreen(entities.clock2(271, 147));
	addScreen(entities.bathRuinedSide(332, 162));
	addScreen(entities.sinkOld(271, 150));
	addScreen(entities.toiletOldSide(244, 191));
	addScreen(setOverrideZ(entities.posterPeaceTall(347, 147), 6));
	addScreen(entities.table2metal(439, 302));
	addScreen(entities.stableSchoolSit(447, 279));
	addScreen(entities.stableSchoolSit(398, 314));
	addScreen(entities.stableSchoolSit(485, 313));
	addScreen(entities.stableSchoolSit(446, 353));
	addScreen(entities.carpetWelcome(304, 409));
	addScreen(entities.floorlampOn(310, 253));
	addScreen(entities.stableLibraryBookPile2(232, 275)).interact = createCoolDownGive(sample(bookTypesBluePurple));

	const hvoid = createHoverVoid(world, map);
	hvoid(5.875, 6.875, 16, false);
	hvoid(17.125, 6.875, 16, false);

	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
