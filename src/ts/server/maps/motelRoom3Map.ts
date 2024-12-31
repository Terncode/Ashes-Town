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

export function createMotelRoom3Map(world: World): ServerMap {
	const map = createServerMap(
		'motelRoom3', MapType.Interior, 3, 3, mainMinimapMap(307, 36, world.holiday), TileType.None,
		MapUsage.Public, world
	);

	const { addScreen, addWorld: add } = createAddToMap(world, map);

	map.spawnArea = rect(9.5, 18, 2, 0.5);
	map.tilesLocked = true;
	add(entities.trigger3x1(10.5, 18.5)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut3');

	deserializeMap(map, mapData);

	const bookTypesGreenRed = [
		entities.bookHeldGreen, entities.bookHeldRed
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

	addScreen(setOverrideZ(entities.mm2window(413, 147), -9));
	addScreen(entities.sinkRuinedSide(238, 187));
	addScreen(entities.toiletOld(352, 149));
	addScreen(entities.bathOldSide(274, 161));
	addScreen(entities.posterVictory2Tall(288, 147));
	addScreen(entities.clock1(352, 147));
	addScreen(entities.crate3B(360, 232));
	addScreen(setOverrideZ(entities.crate3A(360, 233), 14));
	addScreen(entities.crate3BSide(241, 186));
	addScreen(entities.bedDoubleDown(320, 245));
	addScreen(entities.nightstand1(364, 255));
	addScreen(entities.stableFurnitureDresserFront1(260, 252));
	addScreen(entities.stableFurnitureCabinetMetalLeft(527, 196));
	addScreen(entities.stableFurnitureCabinetMetalLeft(527, 238));
	addScreen(entities.carpetWelcome(303, 410));
	addScreen(entities.floorhanger(398, 437));
	addScreen(entities.floorlampOn(270, 432));
	addScreen(entities.table1metalstableonly(393, 161));
	addScreen(entities.table1metalDouble(469, 396));
	addScreen(entities.benchMetal2(467, 378));
	addScreen(entities.benchMetal2(468, 428));
	addScreen(setOverrideZ(entities.flowerpot1(399, 164), 26));
	addScreen(setOverrideZ(entities.stableLibraryBookPile1(403, 164), 9)).interact = createCoolDownGive(sample(bookTypesGreenRed));
	addScreen(entities.kitchenCornerLeft(524, 260));
	addScreen(entities.kitchensink1(493, 260));
	addScreen(entities.kitchenCornerBackLeft(524, 320));
	addScreen(entities.kitchenCabinetLeft(524, 281));
	addScreen(entities.kitchenCabinetBack(493, 320));
	addScreen(entities.kitchenCabinetLeft(524, 301));
	addScreen(entities.oven(463, 260));
	addScreen(entities.ovenside(440, 264));
	addScreen(entities.fridgeMediumOldFront(519, 359));
	addScreen(setFacingRight(entities.pan1(458, 265)));
	addScreen(entities.plateGray(480, 397));
	addScreen(setOverrideZ(entities.plateGrayStack(526, 269), 28));
	addScreen(setFacingRight(setOverrideZ(entities.teapot1(517, 282), 19))).interact = createCoolDownGive(entities.teapot1heldFree.type);
	addScreen(setOverrideZ(entities.posterTwilightTall(486, 147), -6));
	addScreen(entities.stableFurnitureCabinetMetalRight(241, 388));
	addScreen(entities.stableFurnitureDresserRight1(239, 389));

	const hvoid = createHoverVoid(world, map);
	hvoid(5.875, 6.875, 16, false);
	hvoid(17.125, 6.875, 16, false);

	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
