import * as fs from 'fs';
import { pathTo } from '../paths';
import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { give, createSign } from '../controllerUtils';
import { holdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloon.json'), 'utf8'));

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloonSpawn', MapType.Saloon, 3, 2, TileType.None, MapUsage.Public);

	map.spawnArea = rect(24, 53, 4, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(17, 14, 2, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);


add(entities.terminalOn (29.5, 43.09));

const topWall = 3;

const wallController = new WallController(world, map, entities.saloonWalls);
	map.controllers.push(wallController);
	wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 0; x < map.width; x++) {
			wallController.toggleWall(x, topWall, TileType.WallH);

			if (x !== 17 && x !== 18) {
				wallController.toggleWall(x, map.height, TileType.WallH);
			}
		}

		for (let y = topWall; y < map.height; y++) {
			wallController.toggleWall(0, y, TileType.WallV);
			wallController.toggleWall(map.width, y, TileType.WallV);
		}
	}

	wallController.lockOuterWalls = true;

	const saloonSofa = (x: number, y: number, facingLeft = true) => {
		add(entities.saloonsofaback(x, y));

		if (facingLeft) {
			add(entities.saloonsofa5(x - 0.09, y - 2.20833333333333));
		} else {
			add(entities.saloonsofa4(x - 1.031, y - 2.20833333333333));
		};
	};
	saloonSofa(11, 5.5, true);
	saloonSofa(15.125, 5.5, false);
	saloonSofa(19.5, 5.5, true);
	saloonSofa(23.625, 5.5, false);
	saloonSofa(0.3125, 15.875, true);
	saloonSofa(4.4375, 15.875, false);
	//saloonSofa(4.65625, 15.875, true);
	//saloonSofa(8.78125, 15.875, false);
	saloonSofa(9, 15.875), true;
	saloonSofa(13.125, 15.875, false);

/*	add(entities.saloonsofa2(22.09375, 5.792));
	add(entities.saloonsofa3(22.09375, 8.875));
	add(entities.saloonsofa2(22.09375, 8.92));
	add(entities.saloonsofa3(22.09375, 12));
	add(entities.saloonsofa2(22.09375, 12.042));
	add(entities.saloonsofa3(22.09375, 15.125)); */

	//aaaaaaaaaaaaaaaa

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);


const addInteract = (x: number, y: number) => {

	const drink = add(entities.salooninteractible(x, y));
	const bottle1 = add(entities.bottle1(x, y));
	const bottle2 = add(entities.bottle2(x, y));
	const whiskey1 = add(entities.whiskey1(x, y));
	const vodka1 = add(entities.vodka1(x, y));
	const sparklecola1 = add(entities.sparklecola1(x, y));
	remove(bottle1);
	remove(bottle2);
	remove(whiskey1);
	remove(vodka1);
	remove(sparklecola1);

	drink.interact = (_, client) => {
		if (client.pony.options!.hold === entities.whiskey1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlbottle1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlbottle2.type) {
			add(bottle2);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlwhiskey1.type) {
			add(whiskey1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlvodka1.type) {
			add(vodka1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowlsparklecola1.type) {
			add(sparklecola1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}
	}
	bottle1.interact = (_, client) => {
		remove(bottle1);
		holdItem(client.pony, entities.bottle1.type);
		add(drink);
	}
	bottle2.interact = (_, client) => {
		remove(bottle2);
		holdItem(client.pony, entities.bottle2.type);
		add(drink);
	}
	whiskey1.interact = (_, client) => {
		remove(whiskey1);
		holdItem(client.pony, entities.whiskey1.type);
		add(drink);
	}
	vodka1.interact = (_, client) => {
		remove(vodka1);
		holdItem(client.pony, entities.vodka1.type);
		add(drink);
	}
	sparklecola1.interact = (_, client) => {
		remove(sparklecola1);
		holdItem(client.pony, entities.sparklecola1.type);
		add(drink);
	}
}
addInteract(12.625, 3.25);
addInteract(12.625, 4);
addInteract(12.625, 4.75);
addInteract(13.5625, 3.25);
addInteract(13.5625, 4);
addInteract(13.5625, 4.75);

addInteract(21.125, 3.25);
addInteract(21.125, 4);
addInteract(21.125, 4.75);
addInteract(22.0625, 3.25);
addInteract(22.0625, 4);
addInteract(22.0625, 4.75);

addInteract(1.9375, 13.458);
addInteract(1.9375, 14.167);
addInteract(1.9375, 14.875);
addInteract(2.875, 13.458);
addInteract(2.875, 14.167);
addInteract(2.875, 14.875);

addInteract(10.625, 13.458);
addInteract(10.625, 14.167);
addInteract(10.625, 14.875);
addInteract(11.5625, 13.458);
addInteract(11.5625, 14.167);
addInteract(11.5625, 14.875);


addInteract(13.5, 8.625);
addInteract(13.0625, 9.04166666666667);
addInteract(13.96875, 9.04166666666667);
addInteract(13.5, 9.375);

addInteract(21, 12.125);
addInteract(20.5625, 12.5416666666667);
addInteract(21.46875, 12.5416666666667);
addInteract(21, 12.875);

addInteract(19, 8);
addInteract(18.5625, 8.41666666666667);
addInteract(19.46875, 8.41666666666667);
addInteract(19, 8.75);

addInteract(6.75, 11);
addInteract(6.3125, 11.4166666666667);
addInteract(7.21875, 11.4166666666667);
addInteract(6.75, 11.75);

//aaaaaaaaaaaaaaaaa

	add(entities.lanternOnWall(9, 3.25));

	add(entities.saloonstool2(2.5, 5.75));
	add(entities.saloonstool2(3.5, 5.75));
	add(entities.saloonstool2(4.5, 5.75));
	add(entities.saloonstool2(5.5, 5.75));
	add(entities.saloonstool2(6.5, 5.75));
	add(entities.saloonstool2(7.5, 5.75));
	add(entities.saloonstool2(8.5, 5.75));

	add(entities.saloontablerounded(6.75, 11));
	add(entities.saloontablerounded(19, 8));
	add(entities.saloontablerounded(21, 12.125));
	add(entities.saloonstool1(19.65625, 12.5));
	add(entities.saloonstool1(21, 13.625));
	add(entities.saloonstool1(22.3125, 12.5));
	add(entities.saloonstool1(21, 11.25));
	add(entities.saloontablerounded(13.5, 8.625));
	add(entities.saloonstool1(12.15625, 9));
	add(entities.saloonstool1(13.5, 10.125));
	add(entities.saloonstool1(14.8125, 9));
	add(entities.saloonstool1(13.5, 7.75));

	add(entities.saloongun(13.15625, 3.209));
	add(entities.saloonhorns(21.90625, 3.209));
	add(entities.saloonpiano(17.25, 4.125));
	add(entities.saloonstool1(17.875, 4.209));

	add(entities.saloontablesquare(13.0625, 3.167));
	add(entities.saloontablesquare(21.5625, 3.167));
	add(entities.saloontablesquare(2.375, 13.3));
	//add(entities.newtable2(6.71875, 13.3));
	add(entities.saloontablesquare(11.0625, 13.3));
	
	//add(entities.jukeboxOn(22.75, 3.75));

	add(entities.saloonstand1(4.71875, 5.75));
	add(entities.saloonstand2(8.75, 3.17));
	add(entities.salooncabinet1 (7.25, 3.67));
	add(entities.cabinetglass2 (7.25, 3.709));

	add(entities.collider3x1nofly(1.3125, 4.5));
	add(entities.collider3x1nofly(4.25, 4.5));
	add(entities.collider3x1nofly(7.1875, 4.5));
	add(entities.collider3x1nofly(1.3125, 5.375));
	add(entities.collider3x1nofly(4.25, 5.375));
	add(entities.collider3x1nofly(7.1875, 5.375));
	add(entities.collider1x3nofly(8.3125, 2));
	add(entities.collider1x3nofly(9.1875, 2));

	add(entities.drinksshelf(1.8125, 3.167));
	add(entities.drinksshelflower(1.8125, 3.167));
	add(entities.collider3x1nofly(0.5, 2.5));
	add(entities.collider3x1nofly(3.5, 2.5));
	add(entities.bottle1Tall(4.84375, 3.25));
	add(entities.bottle1Tall(3.25, 3.25));
	add(entities.bottle1Tall(2, 3.25));
	add(entities.vodkaTall(2.25, 3.209));
	add(entities.vodkaTall(4.25, 3.209));
	add(entities.whiskey1Tall(1.53125, 3.292));
	add(entities.whiskey1Tall(3.5, 3.292));
	add(entities.whiskey1Tall(5.125, 3.292));
	add(entities.bottle2Tall(2.59375, 3.25));

	const alcohol = [
		entities.bowlbottle1, entities.bowlbottle2, entities.bowlwhiskey1, entities.bowlvodka1, entities.bowlsparklecola1,
	].map(e => e.type);

	add(createSign(0.8125, 0.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	add(createSign(3.8125, 0.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider2x1interactable));
	add(createSign(0.8125, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	add(createSign(3.8125, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider2x1interactable));
	//add(entities.collider3x1nofly(0.8125, 0.125)).interact = give(client.pony, sample(alcohol);
	//add(entities.collider2x1nofly(3.8125, 6.125)).interact = giveAlcohol;
	//add(entities.collider3x1nofly(0.8125, 1.125)).interact = giveAlcohol;
	//add(entities.collider2x1nofly(3.8125, 1.125)).interact = giveAlcohol;

	add(entities.bottle2Tall2(1.375, 3.25));
	add(entities.bottle1Tall2(1.6875, 3.25));
	add(entities.whiskey1Tall2(2.15625, 3.292));
	add(entities.sparkleCola1Tall2(2.8125, 3.25));
	add(entities.bottle1Tall2(3.71875, 3.25));
	add(entities.whiskey1Tall2(4.28125, 3.292));
	add(entities.vodkaTall2(4.53125, 3.25));
	add(entities.sparkleCola1Tall2(5.09375, 3.25));

	add(entities.sparkleCola1Tall(2.25, 6.125)).interact = give(entities.sparklecola1.type);
	add(entities.sparkleCola1Tall(9.4375, 4.5)).interact = give(entities.sparklecola1.type);
	add(entities.whiskey1Tall(4.5, 6)).interact = give(entities.whiskey1.type);
	add(entities.vodkaTall(8.5625, 6)).interact = give(entities.vodka1.type);
	add(entities.vodkaTall(8.46875, 5.875)).interact = give(entities.vodka1.type);
	add(entities.vodkaTall(8.3125, 6.04166666666667)).interact = give(entities.vodka1.type);
	add(entities.bottle1Tall(4.78125, 6.08333333333333)).interact = give(entities.bottle1.type);
	add(entities.bottle2Tall(6.46875, 6.08333333333333)).interact = give(entities.bottle2.type);
	add(entities.bottle2Tall(9.4375, 3.75)).interact = give(entities.bottle2.type);

	add(entities.trigger3x1(18, 15.375)).trigger = (_, client) => goToMap(world, client, '', 'saloon');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
