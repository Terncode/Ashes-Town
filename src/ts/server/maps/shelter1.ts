import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { placeInRow, placeInColumn } from '../mapBuildings';
import { createHoverVoid, createSignWithText } from '../controllerUtils';
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'shelter1.json'), 'utf8'));

export function createShelter1(world: World): ServerMap {
	const map = createServerMap('shelter1', MapType.Stable, 3, 2, TileType.None, MapUsage.Public);

	map.spawnArea = rect(7.09375, 5, 1, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('shelter1', rect(7.09375, 5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.shelterLadder(7.59375, 4));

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

	stellar3(3.96875, 4.625);
	stellar2(5.5, 4.625);
	stellar1(9.65625, 4.625);
	stellar3(3.96875, 8.75);
	stellar2(5.5, 8.75);
	stellar1(7.03125, 8.75);
	stellar3(8.5625, 8.75);
	stellar2(10.09375, 8.75);

	stellar4(15.03125, 4.625);

	add(entities.shelterSofaFront(15.906, 9.417));
	add(entities.shelterTable(16.4375, 11.375));
	add(entities.tvSmallBackNoCollider(16.5, 11.875));

	add(entities.shelterBunkBed2(19.8125, 4.75));
	add(entities.shelterBunkBed2(19.8125, 8.375));
	add(entities.powergenerator1(16.78125, 8.125));

	add(entities.shelterNeon(5.53125, 4));
	add(entities.shelterNeon(12.5, 4));
	add(entities.shelterNeon(19.75, 4));

	add(entities.neon2(7.03125, 11.25));
	add(entities.neon3(9.90625, 11.25));
	add(entities.neon2(19.03125, 11.25));
	add(entities.neon3(16.8125, 11.25));
	add(entities.neon3(4.8125, 11.25));

	add(entities.collider1x1nofly(3.84375, 8.25));

	placeInRow(3, 4, 18, 1, entities.shelterWallTop, add);
	placeInRow(3, 4, 18, 1, entities.shelterWallSingle, add);

	add(entities.shelterWallHalfLeft(3, 14));
	placeInRow(4, 14, 16, 1, entities.shelterWallHalf, add);
	add(entities.shelterWallHalfRight(20, 14));

	placeInRow(3, 9, 8, 1, entities.shelterWallSingleCover, add);

	add(entities.shelterWallCornerLeft(11, 10));
	add(entities.shelterWallSideRight(3, 10));
	add(entities.shelterWallSideLeft(21, 10));

	placeInRow(3, 9, 8, 1, entities.shelterWallTop, add);

	add(entities.shelterWallSingleOutline(14, 9));
	placeInRow(14, 9, 7, 1, entities.shelterWallSingleCover, add);
	placeInRow(14, 9, 7, 1, entities.shelterWallTop, add);

	placeInColumn(5.90625, 11, 2, 1, entities.shelterWallSide, add);
	placeInColumn(11, 11, 2, 1, entities.shelterWallSide, add);

	placeInColumn(17.90625, 11, 2, 1, entities.shelterWallSide, add);

	add(entities.shelterWallSideBehind(5.90625, 12));
	add(entities.shelterWallSideBehind(11, 12));
	add(entities.shelterWallSideBehind(17.90625, 12));

	add(entities.shelterWallCorner(5.90625, 10));
	add(entities.shelterWallCorner(17.90625, 10));

	add(entities.shelterWallTopSideNoneDown(16, 9));
	add(entities.shelterWallCorner(16, 5));
	add(entities.shelterWallSideBehind(16, 5));
	add(entities.shelterWallTopUp(15.59375, 9));
	add(entities.shelterWallSideBehind(16, 9));

	add(entities.shelterWallCornerRight(3, 5));
	add(entities.shelterWallCornerLeft(21, 5));
	placeInColumn(3, 6, 9, 1, entities.shelterWallSide, add);
	placeInColumn(21, 6, 9, 1, entities.shelterWallSide, add);
	add(entities.shelterWallSideLeft(21, 15));
	add(entities.shelterWallSideRight(3, 15));
	add(entities.shelterWallSide(21, 16));
	add(entities.shelterWallSide(3, 16));
	add(entities.shelterWallSide(21, 17));
	add(entities.shelterWallSide(3, 17));

	add(entities.shelterSofaLeft(9.59375, 9.042));
	add(entities.shelterSofaRight(6.125, 9.042));
	add(entities.shelterSofaBack(6.25, 11.209));
	add(entities.shelterSofaBack(10.625, 11.209));
	add(entities.shelterTableBig(8.5, 9.292));
	add(entities.radio2(8.5, 9.34));
	//add(entities.shelterSofaBehind(16.156, 8.125));
	//add(entities.shelterSofaBehind(19.156, 8.125));

	add(entities.posterVictory2Tall2(12.40625, 4));
	add(entities.posterVictoryTall2(19.3125, 9));

	add(entities.toilet1(3.84375, 9.125));
	add(entities.sink1(5.21875, 9.125));

	add(entities.shelterFlag(16.6875, 4));
	add(createSignWithText(19.59375, 5, 'Book', `"Story of the Blanks"`, entities.shelterBookonbed));
	add(entities.shelterPainting(7.9375, 9));
	add(entities.safe1(14.65625, 9.5417));

	add(entities.crate2B(18.96875, 10.459));
	add(entities.crate3BSideTall(20.5625, 11.917));
	add(entities.crate3ASide(20.5625, 11.917));
	add(entities.crate1ATall(20.4375, 10.5));
	add(entities.crate1B(20.25, 10));

	add(entities.ammobox1greenTall2(18.8125, 9.67));
	add(entities.ammobox1brownTall(18.8125, 9.67));
	add(entities.ammobox1brown(18.8125, 9.67));
	add(entities.ammobox1brownTall(20.15625, 10.917));
	add(entities.ammobox1green(20.15625, 10.917));
	add(entities.ammobox1556yellowTall2(18.8125, 9.67));
	add(entities.ammobox1556whiteTall(18.8125, 9.67));
	add(entities.ammobox1556whiteTall(20.15625, 10.917));

	add(entities.shelterWallTopEnd(14, 9));

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(2, 5, 15, false);

	add(entities.triggerLadder(7.59375, 4)).trigger = (_, client) => goToMap(world, client, '', 'shelter');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
