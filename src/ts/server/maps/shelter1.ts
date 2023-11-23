import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, mainMinimapMap } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, WallType } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { createHoverVoid, createSignWithText } from '../controllerUtils';
import { WallController } from '../controllers';
import { setFacingRight } from '../../common/entities/entityUtils';
import { MapType } from '../../common/interfaces/commonInterfaces';
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'shelter1.json'), 'utf8'));

export function createShelter1(world: World): ServerMap {
	const map = createServerMap('shelter1', MapType.Stable, 3, 2, mainMinimapMap(268, 2), TileType.None, MapUsage.Public, world);

	map.spawnArea = rect(7.09375, 5, 1, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('shelter1', rect(7.09375, 5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.shelterLadder(7.59375, 4.125));

	const stellar1 = (x: number, y: number) => {
		add(entities.shelterStellar	(x, y));
		add(entities.shelterCans1A(x, y));
		add(entities.shelterCans2A(x, y));
		add(entities.shelterCans3A(x, y));
	};

	const stellar2 = (x: number, y: number) => {
		add(entities.shelterStellar	(x, y));
		add(entities.shelterCans1B(x, y));
		add(entities.shelterCans2A(x, y));
		add(entities.shelterCans3B(x, y));
	};

	const stellar3 = (x: number, y: number) => {
		add(entities.shelterStellar	(x, y));
		add(entities.shelterCans4A(x, y));
		add(entities.shelterCans2B(x, y));
		add(entities.shelterCans3A(x, y));
	};

	const stellar4 = (x: number, y: number) => {
		add(entities.shelterStellar	(x, y));
		add(entities.shelterBooks1(x, y));
		add(entities.shelterBooks2(x, y));
		add(entities.shelterBooks3(x, y));
	};

	stellar3(3.96875, 4.84);
	stellar2(5.5, 4.84);
	stellar1(9.65625, 4.84);
	stellar3(3.96875, 8.75);
	stellar2(5.5, 8.75);
	stellar1(7.03125, 8.75);
	stellar3(8.5625, 8.75);
	stellar2(10.09375, 8.75);

	stellar4(16.9375, 8.625);

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);

	wallController.isTall = (x, y) => {
		if (x > 2 && x < map.width - 2 && y === 14) {
			return false;
		}
		return true;
	};


	if (wallController.toggleWall) {
		for (let x = 3; x < 21; x++) {
			wallController.toggleWall(x, 4, true, WallType.Shelter); //top
		}
		for (let x = 3; x < 21; x++) {
			wallController.toggleWall(x, 14, true, WallType.Shelter); //bottom
		}

		for (let x = 3; x < 21; x++) {
			if (x !== 11 && x !== 12 && x !== 13) {
				wallController.toggleWall(x, 9, true, WallType.Shelter); //long horiz middle
			}
		}
		//vertical walls
		for (let y = 4; y < 14; y++) {
			wallController.toggleWall(3, y, false, WallType.Shelter); //left
			wallController.toggleWall(21, y, false, WallType.Shelter); //right
		}

		for (let y = 4; y < 9; y++) { //bedroom
			if (y !== 5 && y !== 6) {
				wallController.toggleWall(16, y, false, WallType.Shelter);
			}
		}
		//toilet, sofas and ammocrates
		for (let y = 9; y < 12; y++) {
			wallController.toggleWall(6, y, false, WallType.Shelter);
		}
		for (let y = 9; y < 12; y++) {
			wallController.toggleWall(11, y, false, WallType.Shelter);
		}
		for (let y = 9; y < 12; y++) {
			wallController.toggleWall(18, y, false, WallType.Shelter);
		}


	}
	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	add(entities.shelterSofaFront(15.906, 9.417));
	add(entities.shelterTable(16.4375, 11.375));
	add(entities.tvSmallBackNoCollider(16.5, 11.875));

	add(entities.shelterBunkBed2(19.8125, 5));
	add(entities.shelterBunkBed2(19.8125, 8.375));
	//	add(entities.shelterBunkBed2New(19.719, 4.167));
	//	add(entities.shelterBunkBed2New(19.8125, 7.542));

	add(entities.neonH(5.53125, 4.125));
	add(entities.neonH(12.5, 4.125));
	add(entities.neonH(19.75, 4.125));

	add(entities.neonV(6, 11.5));
	add(entities.neonV(18, 11.5));
	add(setFacingRight(entities.neonV(11, 11.5)));
	add(setFacingRight(entities.neonV(18, 11.5)));
	add(setFacingRight(entities.neonV(6, 11.5)));

	add(entities.collider1x1nofly(3.84375, 8.25));

	add(entities.shelterSofaLeft(9.5, 9.17));
	add(entities.shelterSofaRight(6.125, 9.17));
	add(entities.shelterSofaBack(6.25, 11.34));
	add(entities.shelterSofaBack(10.53125, 11.34));
	add(entities.shelterTableBig(8.5, 9.375));
	add(entities.radio2(8.5, 9.5));

	add(entities.posterVictory2Tall2(12.40625, 4.125));
	add(entities.posterVictoryTall2(19.3125, 9.125));

	add(entities.fridgeMediumCleanFront(14.25, 5));
	add(entities.fridgeMediumCleanFront(15.3125, 5));
	add(entities.powergenerator1(15.25, 8.375));

	add(entities.toilet1(3.84375, 9.375));
	add(entities.sink1(5.21875, 9.375));

	add(entities.shelterFlag(16.6875, 4.125));
	add(createSignWithText(19.59375, 5, 'Book', `"Story of the Blanks"`, entities.shelterBookonbed));
	add(entities.shelterPainting(7.9375, 9.125));
	add(entities.safe1(14.65625, 9.75));
	const y125 = 0.125;
	add(entities.crate2B(18.96875, 10.459 + y125));
	add(entities.crate3BSideTall(20.53125, 11.917 + y125));
	add(entities.crate3ASide(20.53125, 11.917 + y125));
	add(entities.crate1ATall(20.3125, 10.5 + y125));
	add(entities.crate1B(20.25, 10 + y125));

	add(entities.ammobox1greenTall2(18.8125, 9.67 + y125));
	add(entities.ammobox1brownTall(18.8125, 9.67 + y125));
	add(entities.ammobox1brown(18.8125, 9.67 + y125));
	add(entities.ammobox1brownTall(20.15625, 10.917 + y125));
	add(entities.ammobox1green(20.15625, 10.917 + y125));
	add(entities.ammobox1556yellowTall2(18.8125, 9.67 + y125));
	add(entities.ammobox1556whiteTall(18.8125, 9.67 + y125));
	add(entities.ammobox1556whiteTall(20.15625, 10.917 + y125));

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(1.875, 5, 13, false);
	hvoid(21.125, 5, 13, false);

	add(entities.triggerLadder(7.59375, 4.125)).trigger = (_, client) => goToMap(world, client, 'main', 'shelter');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
