import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import { stableDoorAnimation, stableDoorAlarmAnimation } from '../../common/entities';
//import { holdItem } from '../playerUtils';
import { setEntityAnimation } from '../entityUtils';
import * as entities from '../../common/entities';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable3.json'), 'utf8'));

export function createStable2Map(world: World): ServerMap {
	const map = createServerMap('stable3', MapType.Stable, 7, 7, TileType.None, MapUsage.Public);

	//function addEntities(entities: ServerEntity[]) {
		//return entities.map(add);
	//}

	map.spawnArea = rect(25, 23, 5, 4);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor2', rect(27, 32.5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);


	//stable door
	const addStableDoor = (x: number, y: number) => {
		const entity = add(entities.stableDoor(x, y));
		const collider = add(entities.colliderStableDoor(x - 0.875, y - 0.15));
		const light = add(entities.stableDoorLight(x - 1.1875, y - 1.25));
		const light2 = add(entities.stableDoorLightRed(x + 1.25, y - 2.625));
		//const terminalOn = add(entities.terminalDoorOn(x - 1.1875, y + .041666666666668));
		const alarm = add(entities.stableDoorAlarm(x, y));
		add(entities.stableDoorBottomTransp(x, y - 0.5))
	
		add(entities.triggerStableDoorTall(x - 1.0625, y - 0.18)).trigger = (_, client) => world.kick(client, 'unstuck');
		add(entities.triggerStableDoor(x + 1.15, y - 0.15)).trigger = (_, client) => world.kick(client, 'unstuck');
		add(entities.triggerStableDoor(x - 2.15, y - 0.15)).trigger = (_, client) => world.kick(client, 'unstuck');
		add(alarm);
	
		let boopDelay = 5;
		let closeDelay = 3;
		let lightDelay = 0;
		let closed = true;
	
		entity.boopY = 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5;
		entity.boopX = -1.25 | -1.26 | -1.27 | -1.28 | -1.29;
		entity.boop = () => {
			if (closed && boopDelay < 0) {
				setEntityAnimation(entity, stableDoorAnimation.Opening);
				remove(collider);
				add(light);
				add(light2);
				setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAon);
			//	add(terminalOn);
				lightDelay = 4;
				closeDelay = 3;
				closed = false;
				boopDelay = 5;
			}
		};
	
		entity.serverUpdate = delta => {
			closeDelay -= delta;
			boopDelay -= delta;
			lightDelay -= delta;
	
			if (!closed && closeDelay < 0) {
				closed = true;
				add(collider);
				setEntityAnimation(entity, stableDoorAnimation.Closing);
				closeDelay = 5;
			}
			if (lightDelay < 0) {
				remove(light);
				remove(light2);
			//	setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAoff);
			//	remove(terminalOn);
				setEntityAnimation(entity, stableDoorAnimation.Closed);
				lightDelay = 9999;
			}
		};
	};
	addStableDoor(32.5, 22);

	//extra triggers
	const addExtraTrigger = (x: number, y: number) => {
		const trigger = add(entities.triggerStableDoorTall(x, y));
		add(trigger).trigger = (_, client) => world.kick(client, 'unstuck');
	};
	addExtraTrigger(9.4375, 37.85);
	addExtraTrigger(40.4375, 15.85);

	//const addStableDoorOpen = (x: number, y: number) => {
	//	const entity = add(entities.stableDoor(x, y));
	//	setEntityAnimation(entity, stableDoorAnimation.Open);
	//};
	//addStableDoorOpen(16.5, 22);

	//walls
	add(entities.stableWallSecurityNoCover(38.625, 10));
	add(entities.stableWallSecurityNoCover(41.59375, 10));
	add(entities.stableWallSecurityNoCover(44.59375, 10));
	add(entities.stableWallSecurityNoCover(47.59375, 10));
	add(entities.stableWallSecurityNoCover(50.5625, 10));


	add(entities.stableWallSide(30, 22));
	add(entities.stableWallSingle(30.5, 22));

	add(entities.stableWallNoCover(16.5, 10));
	add(entities.stableWallNoCover(19.5, 10));
	add(entities.stableWallNoCover(22.5, 10));
	add(entities.stableWallSingleNoCover(24.5, 10));
	add(entities.stableWallSingleNoCover(25.5, 10));
	add(entities.stableWallSingleNoCover(29.5, 10));
	add(entities.stableWallNoCover(31.5, 10));
	add(entities.stableWallNoCover(34.5, 10));
	add(entities.stableWallSingleNoCover(36.5, 10));
	add(entities.stableWallSingle(14.5, 22));
	add(entities.stableWallSingle(7.5, 22));
	add(entities.stableWallSingle(6.5, 22));
	add(entities.stableWallSide(25, 21.96));
	add(entities.stableWallSide(25, 22));
	add(entities.stableWindowBig(11, 22));
	add(entities.stableWall(4.5, 22));
	add(entities.stableWindowBig(22, 22));
	add(entities.stableWallSingle(18.5, 22));
	add(entities.stableWallSingle(35.5, 22));
	add(entities.stableWallSingle(36.5, 22));
	add(entities.stableWallSingle(37.5, 22));

	add(entities.stableWall(44.5, 22));
	add(entities.stableWall(47.5, 22));
	add(entities.stableWallSingle(41.5, 22));
	add(entities.stableWallSingle(42.5, 22));
	add(entities.stableWall(50.5, 22));
	add(entities.stableWall(4.5, 28));
	add(entities.stableWall(7.5, 28));
	add(entities.stableWall(15.5, 28));
	add(entities.stableWall(18.5, 28));
	add(entities.stableWall(27.5, 28));
	add(entities.stableWallSingle(25.5, 28));
	add(entities.stableWallSingle(29.5, 28));
	add(entities.stableWall(36.5, 28));
	add(entities.stableWall(39.5, 28));
	add(entities.stableWall(47.5, 28));
	add(entities.stableWall(50.5, 28));
	add(entities.stableWallNoCover(7.5, 32));
	add(entities.stableWallNoCover(4.5, 32));
	add(entities.stableWallSingle(3.5, 38));
	add(entities.stableWall(5.5, 38));
	add(entities.stableWallNoCover(15.5, 32));
	add(entities.stableWindow(11.5, 38));
	add(entities.stableWallNoCover(18.5, 32));
	add(entities.stableWallSingle(13.5, 38));
	add(entities.stableWall(15.5, 38));
	add(entities.stableWall(18.5, 38));
	add(entities.stableWallSingle(20.5, 38));
	add(entities.stableWall(22.5, 38));
	add(entities.stableWallSingleNoCover(25.5, 32));
	add(entities.stableWallSingleNoCover(29.5, 32));
	add(entities.stableWallSingle(30.5, 38));
	add(entities.stableWallSingle(24.5, 38));
	add(entities.stableWallSingle(25.5, 38));
	add(entities.stableWallNoCover(36.5, 32));
	add(entities.stableWallNoCover(39.5, 32));
	add(entities.stableWindow(35.5, 38));
	add(entities.stableWall(32.5, 38));
	add(entities.stableWallNoCover(47.5, 32));
	add(entities.stableWindow(44.5, 38));
	add(entities.stableWall(41.5, 38));
	add(entities.stableWallNoCover(50.5, 32));
	add(entities.stableWall(50.5, 38));
	add(entities.stableWall(4.5, 47));
	add(entities.stableWall(7.5, 47));
	add(entities.stableWall(10.5, 47));
	add(entities.stableWall(13.5, 47));
	add(entities.stableWall(16.5, 47));
	add(entities.stableWall(19.5, 47));
	add(entities.stableWall(22.5, 47));
	add(entities.stableWall(25.5, 47));
	add(entities.stableWall(28.5, 47));
	add(entities.stableWall(31.5, 47));
	add(entities.stableWall(34.5, 47));
	add(entities.stableWall(37.5, 47));
	add(entities.stableWall(40.5, 47));
	add(entities.stableWall(43.5, 47));
	add(entities.stableWall(46.5, 47));
	add(entities.stableWall(49.5, 47));
	add(entities.stableWallSingle(51.5, 47));

	add(entities.stableWallSide(3, 13.041666666666666));
	add(entities.stableWallSide(3, 10.041666666666666));
	add(entities.stableWallMiddleSideLeft(3, 10));
	add(entities.stableWallMiddleBottom(15, 10));
	add(entities.stableWallTop(5, 10));
	add(entities.stableWallTop(8, 10));
	add(entities.stableWallTop(11, 10));
	add(entities.stableWallTop(13, 10));
	add(entities.stableWallTop(17, 10));
	add(entities.stableWallTop(20, 10));
	add(entities.stableWallTop(23, 10));
	add(entities.stableWallSide(25, 10.041666666666666));
	add(entities.stableWallSide(25, 13.041666666666666));
	add(entities.stableWallMiddleTop(25, 10));
	add(entities.stableWallMiddleTop(30, 10));
	add(entities.stableWallTopShort(25, 10));
	add(entities.stableWallMiddleTop(25, 10));
	add(entities.stableWallTop(27, 10));
	add(entities.stableWallTop(28, 10));
	add(entities.stableWallTop(31, 10));
	add(entities.stableWallSide(37, 10.041666666666666));
	add(entities.stableWallSide(37, 13.041666666666666));
	add(entities.stableWallTop(34, 10));
	add(entities.stableWallTopShort(36, 10));
	add(entities.stableWallMiddleTop(37, 10));
	add(entities.stableWallSide(45, 10.041666666666666));
	add(entities.stableWallSide(45, 13.041666666666666));

	add(entities.stableWallMiddleTop(45, 10));
	add(entities.stableWallTop(47, 10));
	add(entities.stableWallSide(52, 13.041666666666666));
	add(entities.stableWallSide(52, 10.041666666666666));
	add(entities.stableWallTop(50, 10));
	add(entities.stableWallTopRight(52, 10));
	add(entities.stableWallSide(3, 22.041666666666668));
	add(entities.stableWallSide(3, 19.041666666666668));
	add(entities.stableWallSide(3, 16.041666666666668));
	add(entities.stableWallMiddleSideLeft(3, 22));
	add(entities.stableWallTop(6, 22));
	add(entities.stableWallTopShort(4, 22));
	add(entities.stableWallTop(12, 22));
	add(entities.stableWallTop(9, 22));
	add(entities.stableWallTop(15, 22));
	add(entities.stableWallTop(21, 22));
	add(entities.stableWallTop(18, 22));
	add(entities.stableWallSide(25, 19.041666666666668));
	add(entities.stableWallSide(25, 16.041666666666668));

	add(entities.stableWallMiddleSideRight(25, 22));
	add(entities.stableWallMiddleSideLeft(30, 22));
	add(entities.stableWallSide(30, 19.042));
	add(entities.stableWallSide(30, 16.042));
	add(entities.stableWallSide(30, 13.042));
	add(entities.stableWallSide(30, 10.042));
	add(entities.stableWallTopShort(30, 10));


	add(entities.stableWallTop(23, 22));
	add(entities.stableWallSide(37, 21.958333333333332));
	add(entities.stableWallSide(37, 16.041666666666668));
	add(entities.stableWallSide(37, 19));
	add(entities.stableWallTop(35, 22));
	add(entities.stableWallTopShort(38, 22));
	add(entities.stableWallMiddleBottom(37, 22));
	add(entities.stableWallTop(32, 22));
	add(entities.stableWallTop(47, 22));
	add(entities.stableWallTop(43, 22));
	add(entities.stableWallTopShort(45, 22));
	add(entities.stableWallTop(40, 22));
	add(entities.stableWallSide(52, 22.041666666666668));
	add(entities.stableWallSide(52, 19.041666666666668));
	add(entities.stableWallSide(52, 16.041666666666668));
	add(entities.stableWallMiddleSideRight(52, 22));
	add(entities.stableWallTop(50, 22));
	add(entities.stableWallSide(3, 28.041666666666668));
	add(entities.stableWallSideShort(3, 29));
	add(entities.stableWallSide(3, 25.041666666666668));
	add(entities.stableWallTop(5, 28));
	add(entities.stableWallTopShort(7, 28));
	add(entities.stableWallMiddleSideLeft(3, 28));
	add(entities.stableWallSideShort(14, 29));
	add(entities.stableWallTopShort(8, 28));
	add(entities.stableWallTopRight(9, 28));
	add(entities.stableWallSideNoCollider(9, 28.08));
	add(entities.stableWallSideShort(9, 29));
	add(entities.stableWallTopLeft(14, 28));
	add(entities.stableWallSideNoCollider(14, 28.08));
	add(entities.stableWallSideShort(20, 29));
	add(entities.stableWallTop(16, 28));
	add(entities.stableWallTopShort(18, 28));
	add(entities.stableWallTopShort(19, 28));
	add(entities.stableWallTopRight(20, 28));
	add(entities.stableWallSideNoCollider(20, 28.041666666666668));
	add(entities.stableWallTop(27, 28));
	add(entities.stableWallTopShort(29, 28));
	add(entities.stableWallTopLeft(25, 28));
	add(entities.stableWallTopRight(30, 28));
	add(entities.stableWallSideNoCollider(25, 28.041666666666668));
	add(entities.stableWallSideNoCollider(30, 28.041666666666668));
	add(entities.stableWallSideShort(25, 29));
	add(entities.stableWallSideShort(30, 29));
	add(entities.stableWallSideShort(35, 29));
	add(entities.stableWallTop(37, 28));
	add(entities.stableWallTopShort(39, 28));
	add(entities.stableWallTopLeft(35, 28));
	add(entities.stableWallSideNoCollider(35, 28.08));
	add(entities.stableWallSideShort(41, 29));
	add(entities.stableWallSideShort(46, 29));
	add(entities.stableWallTopShort(40, 28));
	add(entities.stableWallTopLeft(46, 28));
	add(entities.stableWallTopRight(41, 28));
	add(entities.stableWallSideNoCollider(41, 28.08));
	add(entities.stableWallSideNoCollider(46, 28.08));
	add(entities.stableWallSide(52, 28.041666666666668));
	add(entities.stableWallSideShort(52, 29));
	add(entities.stableWallSide(52, 25.041666666666668));
	add(entities.stableWallTop(48, 28));
	add(entities.stableWallTopShort(50, 28));
	add(entities.stableWallTopShort(51, 28));
	add(entities.stableWallMiddleSideRight(52, 28));
	add(entities.stableWallSide(3, 32.041666666666664));
	add(entities.stableWallSide(3, 35.041666666666664));
	add(entities.stableWallSide(3, 38.041666666666664));
	add(entities.stableWallTop(5, 32));
	add(entities.stableWallTopShort(7, 32));
	add(entities.stableWallMiddleSideLeft(3, 32));
	add(entities.stableWallMiddleSideLeft(3, 38));
	add(entities.stableWallTop(5, 38));
	add(entities.stableWallSide(14, 32.041666666666664));
	add(entities.stableWallSide(9, 32.08));
	add(entities.stableWallTopShort(8, 32));
	add(entities.stableWallMiddleSideRight(9, 32));
	add(entities.stableWallMiddleSideLeft(14, 32));
	add(entities.stableWallTop(8, 38));
	add(entities.stableWallTop(15, 38));
	add(entities.stableWallTop(11, 38));
	add(entities.stableWallMiddleTop(13, 38));
	add(entities.stableWallSideNoCollider(13, 38.08));
	add(entities.stableWallSide(20, 32.041666666666664));
	add(entities.stableWallTop(16, 32));
	add(entities.stableWallTopShort(18, 32));
	add(entities.stableWallTopShort(19, 32));
	add(entities.stableWallMiddleSideRight(20, 32));
	add(entities.stableWallTop(17, 38));
	add(entities.stableWallTop(23, 38));
	add(entities.stableWallTopShort(19, 38));
	add(entities.stableWallTopShort(20, 38));
	add(entities.stableWallMiddleTop(21, 38));
	add(entities.stableWallSideNoCollider(21, 38.041666666666664));
	add(entities.stableWallTop(27, 32));
	add(entities.stableWallTopShort(29, 32));
	add(entities.stableWallSide(25, 32.08));
	add(entities.stableWallSide(30, 32.08));
	add(entities.stableWallMiddleSideLeft(25, 32));
	add(entities.stableWallMiddleSideRight(30, 32));
	add(entities.stableWallTop(26, 38));
	add(entities.stableWallTop(29, 38));
	add(entities.stableWallSide(35, 32.041666666666664));
	add(entities.stableWallTop(37, 32));
	add(entities.stableWallTopShort(39, 32));
	add(entities.stableWallMiddleSideLeft(35, 32));
	add(entities.stableWallTop(32, 38));
	add(entities.stableWallTop(36, 38));
	add(entities.stableWallTop(39, 38));
	add(entities.stableWallMiddleTop(34, 38));
	add(entities.stableWallSideNoCollider(34, 38.041666666666664));
	add(entities.stableWallSide(41, 32.041666666666664));
	add(entities.stableWallSide(46, 32.08));
	add(entities.stableWallTopShort(40, 32));
	add(entities.stableWallMiddleSideRight(41, 32));
	add(entities.stableWallMiddleSideLeft(46, 32));
	add(entities.stableWallTop(45, 38));
	add(entities.stableWallTopShort(41, 38));
	add(entities.stableWallTopShort(42, 38));
	add(entities.stableWallMiddleTop(43, 38));
	add(entities.stableWallSideNoCollider(43, 38.041666666666664));
	add(entities.stableWallSide(52, 32.041666666666664));
	add(entities.stableWallSide(52, 35.041666666666664));
	add(entities.stableWallSide(52, 38.041666666666664));
	add(entities.stableWallTop(48, 32));
	add(entities.stableWallTopShort(50, 32));
	add(entities.stableWallTopShort(51, 32));
	add(entities.stableWallMiddleSideRight(52, 32));
	add(entities.stableWallTop(48, 38));
	add(entities.stableWallTopShort(50, 38));
	add(entities.stableWallTopShort(51, 38));
	add(entities.stableWallMiddleSideRight(52, 38));
	add(entities.stableWallSide(3, 41.041666666666664));
	add(entities.stableWallSide(3, 44.041666666666664));
	add(entities.stableWallSide(3, 47.041666666666664));
	add(entities.stableWallTop(5, 47));
	add(entities.stableWallMiddleSideLeft(3, 47));
	add(entities.stableWallSide(13, 41.041666666666664));
	add(entities.stableWallSide(13, 42.7));
	add(entities.stableWallTop(14, 47));
	add(entities.stableWallTop(8, 47));
	add(entities.stableWallTop(11, 47));
	add(entities.stableWallSide(21, 41.041666666666664));
	add(entities.stableWallSide(21, 44.041666666666664));
	add(entities.stableWallSide(21, 46.95));
	add(entities.stableWallMiddleBottom(21, 47));
	add(entities.stableWallTop(17, 47));
	add(entities.stableWallTop(23, 47));
	add(entities.stableWallTopShort(19, 47));
	add(entities.stableWallTopShort(20, 47));
	add(entities.stableWallTop(26, 47));
	add(entities.stableWallTop(29, 47));
	add(entities.stableWallSide(34, 41.041666666666664));
	add(entities.stableWallSide(34, 44.041666666666664));
	add(entities.stableWallSide(34, 46.95));
	add(entities.stableWallMiddleBottom(34, 47));
	add(entities.stableWallTop(36, 47));
	add(entities.stableWallTop(39, 47));
	add(entities.stableWallTop(32, 47));
	add(entities.stableWallSide(43, 41.041666666666664));
	add(entities.stableWallSide(43, 44.041666666666664));
	add(entities.stableWallSide(43, 46.95));
	add(entities.stableWallMiddleBottom(43, 47));
	add(entities.stableWallTop(45, 47));
	add(entities.stableWallTopShort(41, 47));
	add(entities.stableWallTopShort(42, 47));
	add(entities.stableWallSide(52, 41.041666666666664));
	add(entities.stableWallSide(52, 44.041666666666664));
	add(entities.stableWallTop(48, 47));
	add(entities.stableWallTopShort(50, 47));
	add(entities.stableWallTopShort(51, 47));
	add(entities.stableWallMiddleSideRight(52, 47));
	add(entities.stableWallSide(52, 47.08));

	//doorbotoms
	add(entities.stableDoorBottom(32.5, 21.5));


	//terminals
	add(entities.terminal(5.34375, 22.041666666666668));
	add(entities.terminalScan(5.4375, 22.09));
	add(entities.terminalButtons(5.46875, 22.09));
	add(entities.terminalOff(41.5, 38.08));
	add(entities.terminalOff(50.5, 38.041666666666664));
	add(entities.terminalOn(30.8125, 38.0416666666667));
	add(entities.terminalScan(30.90625, 38.09));
	add(entities.terminalButtons(30.93755, 38.09));


	add(entities.cctvMoving(17.1875, 10.084));


	//door
	const stableElevator = add(entities.stableElevatorOpen(27.5, 32));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
	add(entities.triggerHouseDoor(27.5, 30.8)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
	//trigger = (_, client) => world.kick(client, 'unstuck');


	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
