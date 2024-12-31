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
import { MapType } from '../../common/interfaces/commonInterfaces';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { createHoverVoid } from '../controllerUtils';
import { mainMinimapMap } from './utils/minimap';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'motelRoomRight.json'), 'utf8'));

export function createMotelRoom2Map(world: World): ServerMap {
	const map = createServerMap(
		'motelRoom2', MapType.Interior, 3, 3, mainMinimapMap(307, 36, world.holiday), TileType.None,
		MapUsage.Public, world
	);

	const { addScreen, addWorld: add } = createAddToMap(world, map);

	map.spawnArea = rect(12.5, 18, 2, 0.5);
	map.tilesLocked = true;
	add(entities.trigger3x1(13.5, 18.5)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut2');

	deserializeMap(map, mapData);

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
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		for (let x = 12; x < 17; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		//toilet
		for (let x = 12; x < 17 ; x++) {
			wallController.toggleWall(x, 10, true, WallType.Interior2);
		}
		for (let y = 6; y < 10; y++) {
			if (y !== 7 && y !== 8) {
				wallController.toggleWall(12, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 7; x < 17; x++) {
			if (x !== 12 && x !== 13 && x !== 14) {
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

	addScreen(setOverrideZ(entities.mm2window(322, 147), -9));
	addScreen(entities.bed2Right(498, 262));
	addScreen(entities.bed2Right(499, 328));
	addScreen(entities.stableSchoolSit(336, 261));
	addScreen(entities.stableSchoolSit(284, 297));
	addScreen(entities.shells6(421, 424));
	addScreen(entities.shells7(407, 395));
	addScreen(entities.shells7(430, 363));
	addScreen(entities.shells6(379, 193));
	addScreen(entities.sinkOldSide2(532, 167));
	addScreen(entities.bathRuinedSide(405, 161));
	addScreen(entities.toiletRuinedSide2(524, 192));
	addScreen(entities.clock1(420, 147));
	addScreen(entities.posterPinkieTall(494, 147));
	addScreen(entities.ammoCrateBrown(514, 163));
	addScreen(entities.ammoCrateGreenText(409, 232));
	addScreen(setOverrideZ(entities.ammoCrateGreenText(514, 164), 16));
	addScreen(setFacingRight(entities.ammobox2(475, 164)));
	addScreen(entities.ammobox3(480, 157));
	addScreen(entities.skull4(461, 184));
	addScreen(entities.skeleton1(459, 183));
	addScreen(entities.stableFurnitureDresserLeft1(531, 300));
	addScreen(entities.stableFurnitureCabinetWood2(256, 161));
	addScreen(setFacingRight(entities.nightstand1side(527, 255)));
	addScreen(setFacingRight(entities.nightstand1side(526, 371)));
	addScreen(setOverrideZ(entities.flowerpot1(528, 372), 16));
	addScreen(entities.alarmclock(517, 258));
	addScreen(entities.floorlampShotOff(296, 157));
	addScreen(entities.kitchenCornerBackRight(245, 210));
	addScreen(entities.ovenBack(276, 210));
	addScreen(entities.kitchenSinkRight(245, 190));
	addScreen(entities.carpetWelcome(401, 408));
	addScreen(entities.bloodfloorGrip1(354, 193));
	addScreen(setFacingRight(entities.bloodfloorGrip3(435, 166)));
	addScreen(entities.bloodfloor2(444, 183));
	addScreen(entities.trashBychki1(505, 351));
	addScreen(entities.trashCan10(321, 356));
	addScreen(entities.trashCan2(248, 327));
	addScreen(entities.sewersTrash3(273, 374));
	addScreen(setOverrideZ(entities.trashPizzaBox(260, 231), 0));
	addScreen(entities.trashbottle1(308, 429));
	addScreen(entities.trashbottlebroken2(321, 149));
	addScreen(entities.trashbottlebroken4(501, 247));
	addScreen(entities.trashbin1(237, 357));
	addScreen(entities.pizzaSpoiledLying(486, 331));
	addScreen(entities.tableMetalCover(396, 327));
	addScreen(setFacingRight(entities.skeleton2(428, 313)));
	addScreen(entities.trashbottlebroken3(410, 332));
	addScreen(entities.bloodfloor3(387, 301));
	addScreen(entities.shells3(364, 291));

	addScreen(entities.motelShot1(271, 162));
	addScreen(entities.motelShot2(235, 210));
	addScreen(entities.motelShot3(278, 210));

	const hvoid = createHoverVoid(world, map);
	hvoid(5.875, 6.875, 16, false);
	hvoid(17.125, 6.875, 16, false);

	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
