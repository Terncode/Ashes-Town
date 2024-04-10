import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createAddToMap, mainMinimapMap } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { UpdateController, WallController } from '../controllers';
import { TileType, WallType } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { sample } from '../../common/utils';
import { MapType } from '../../common/interfaces/commonInterfaces';
import { createCoolDownGive } from '../controllerUtils';
import { unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'motel.json'), 'utf8'));

export function createMotelMap(world: World): ServerMap {
	const map = createServerMap('motel', MapType.Interior, 9, 6, mainMinimapMap(307, 36), TileType.Grass, MapUsage.Public, world);

	map.spawnArea = rect(6, 21.5, 3, 0.5);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('motel', rect(6, 21.5, 3, 0.5));

	const { addScreen, addWorld: add } = createAddToMap(world, map);

	//const bookTypesGreenRed = [
	//	entities.bookHeldGreen, entities.bookHeldRed
	//].map(e => e.type);
	const bookTypesBluePurple = [
		entities.bookHeldBlue, entities.bookHeldPurple
	].map(e => e.type);

	//const topWall = 5;

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.isTall = (x, y) => {
		if (x > 3 && x < map.width - 4) {
			if (y !== 6 && y !== 24) {
				return false;
			}
		}
		return true;
	};
	wallController.top = 6;

	if (wallController.toggleWall) {
		const shiftX = 13;
		const shiftY = 18;
		//!1
		for (let x = 4 + shiftX*0; x < 14 + shiftX*0; x++) {
			wallController.toggleWall(x, 6 + shiftY*0, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*0; x < 14 + shiftX*0; x++) {
			if (x !== 11 && x !== 12) {
				wallController.toggleWall(x, 19 + shiftY*0, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(4 + shiftX*0, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(14 + shiftX*0, y, false, WallType.Interior);
		}
		//!2
		for (let x = 4 + shiftX*1; x < 14 + shiftX*1; x++) {
			wallController.toggleWall(x, 6 + shiftY*0, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*1; x < 14 + shiftX*1; x++) {
			if (x !== 18 && x !== 19) {
				wallController.toggleWall(x, 19 + shiftY*0, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(4 + shiftX*1, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(14 + shiftX*1, y, false, WallType.Interior);
		}
		//!3
		for (let x = 4 + shiftX*2; x < 14 + shiftX*2; x++) {
			wallController.toggleWall(x, 6 + shiftY*0, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*2; x < 14 + shiftX*2; x++) {
			if (x !== 37 && x !== 38) {
				wallController.toggleWall(x, 19 + shiftY*0, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(4 + shiftX*2, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(14 + shiftX*2, y, false, WallType.Interior);
		}
		//!4
		for (let x = 4 + shiftX*3; x < 14 + shiftX*3; x++) {
			wallController.toggleWall(x, 6 + shiftY*0, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*3; x < 14 + shiftX*3; x++) {
			if (x !== 44 && x !== 45) {
				wallController.toggleWall(x, 19 + shiftY*0, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(4 + shiftX*3, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(14 + shiftX*3, y, false, WallType.Interior);
		}
		//!5
		for (let x = 4 + shiftX*4; x < 14 + shiftX*4; x++) {
			wallController.toggleWall(x, 6 + shiftY*0, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*4; x < 14 + shiftX*4; x++) {
			if (x !== 63 && x !== 64) {
				wallController.toggleWall(x, 19 + shiftY*0, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(4 + shiftX*4, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*0; y < 19 + shiftY*0; y++) {
			wallController.toggleWall(14 + shiftX*4, y, false, WallType.Interior);
		}

		//!Lower1
		for (let x = 4 + shiftX*0; x < 14 + shiftX*0; x++) {
			wallController.toggleWall(x, 6 + shiftY*1, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*0; x < 14 + shiftX*0; x++) {
			if (x !== 11 && x !== 12) {
				wallController.toggleWall(x, 19 + shiftY*1, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(4 + shiftX*0, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(14 + shiftX*0, y, false, WallType.Interior);
		}
		//!Lower2
		for (let x = 4 + shiftX*1; x < 14 + shiftX*1; x++) {
			wallController.toggleWall(x, 6 + shiftY*1, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*1; x < 14 + shiftX*1; x++) {
			if (x !== 18 && x !== 19) {
				wallController.toggleWall(x, 19 + shiftY*1, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(4 + shiftX*1, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(14 + shiftX*1, y, false, WallType.Interior);
		}
		//!Lower3
		for (let x = 4 + shiftX*2; x < 14 + shiftX*2; x++) {
			wallController.toggleWall(x, 6 + shiftY*1, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*2; x < 14 + shiftX*2; x++) {
			if (x !== 37 && x !== 38) {
				wallController.toggleWall(x, 19 + shiftY*1, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(4 + shiftX*2, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(14 + shiftX*2, y, false, WallType.Interior);
		}
		//!Lower4
		for (let x = 4 + shiftX*3; x < 14 + shiftX*3; x++) {
			wallController.toggleWall(x, 6 + shiftY*1, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*3; x < 14 + shiftX*3; x++) {
			if (x !== 44 && x !== 45) {
				wallController.toggleWall(x, 19 + shiftY*1, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(4 + shiftX*3, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(14 + shiftX*3, y, false, WallType.Interior);
		}
		//!Lower5
		for (let x = 4 + shiftX*4; x < 14 + shiftX*4; x++) {
			wallController.toggleWall(x, 6 + shiftY*1, true, WallType.Interior);
		}
		for (let x = 4 + shiftX*4; x < 14 + shiftX*4; x++) {
			if (x !== 63 && x !== 64) {
				wallController.toggleWall(x, 19 + shiftY*1, true, WallType.Interior);
			}
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(4 + shiftX*4, y, false, WallType.Interior);
		}
		for (let y = 6 + shiftY*1; y < 19 + shiftY*1; y++) {
			wallController.toggleWall(14 + shiftX*4, y, false, WallType.Interior);
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	addScreen(setOverrideZ(entities.stableLibraryBookPile2Tall(608, 330), 4)).interact = createCoolDownGive(sample(bookTypesBluePurple));
	add(entities.trashbin2a(12.62500, 20.750)).interact = (_, { pony }) => unholdItem(pony);
	addScreen(setOverrideZ(entities.drinkWorldMug(333, 328), 20)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(setFacingRight(entities.jailSink(12.5625, 13.458)));
	addScreen(setOverrideZ(entities.bowl2(298, 329), 9));

	//locker room


	//add(entities.trigger5x4(18, 5)).trigger = (_, client) => {
	//	killPlayer(client, LeaveReason.Outbounds, true);
	//}

	add(entities.trigger3x1(1, 1)).trigger = (_, client) => goToMap(world, client, 'main', 'jail');

	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
