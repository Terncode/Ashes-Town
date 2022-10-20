import { IClient, NPC, ServerMap, ServerRegion } from '../serverInterfaces';
import { World } from '../world';
import * as entities from '../../common/entities';
import { EntityFlags, Point } from '../../common/interfaces';
import { encryptInfo } from '../characterUtils';
import { moveTowards, setEntityName } from '../entityUtils';
import { distance, last, pushUniq } from '../../common/utils';
import { PathFinder } from './pathFinder';
import { PONY_SPEED_SPRINT,  REGION_SIZE } from '../../common/constants';

export function createFollowNpc(x: number, y: number, name: string, info: string, serverMap: ServerMap, world: World ) {
	const entity = entities.pony(x, y) as NPC;
	entity.flags |= EntityFlags.NPC;
	entity.encryptedInfoSafe = encryptInfo(info);
	entity.options = { npc: true };
	setEntityName(entity, name);
	let region = entity.region;
	let monitoringRegions = createRegionAround(serverMap, entity.region!);

	const FIND_CLOSES_ENTITY = 0.25;
	const clientSeeDistance = REGION_SIZE * 3; // increasing this will use more ram
	let findCloses = 0;
	let waypoints: Point[] = [];
	let following: IClient | undefined;
	const t = 0.5;

	entity.serverUpdate = (delta, now) => {
		findCloses += delta;
		if (region !== entity.region) {
			monitoringRegions = createRegionAround(serverMap, entity.region!);
			region = entity.region;
		}

		if (findCloses > FIND_CLOSES_ENTITY) {
			findCloses = 0;
			let clients: IClient[] = [];
			for (const region of monitoringRegions) {
				for (const client of region.clients) {
					pushUniq(clients, client);
				}
			}
			const closest = clients.sort((a,b) => distance(entity, a.pony) > distance(entity, b.pony) ? 1 : -1)[0];
			if (closest) {
				const dist = distance(closest.pony, entity);
				if (dist < clientSeeDistance) {
					const pathFinder = new PathFinder(serverMap, entity, closest.pony);
					pathFinder.find();
					if (pathFinder.unsuccessful) {
						following = undefined;
						entity.wayPoints = undefined;
						waypoints = [];
					} else {
						const path = pathFinder.trace();
						entity.wayPoints = waypoints = path;
						following = closest;
					}
					//world.addEntity(entities.spawnPole(path[0].x, path[0].y), serverMap);
				} else {
					following = undefined;
					entity.wayPoints = undefined;
				}
			}
		}
		if (following && (following.offline || following.map !== serverMap) ) {
			moveTowards(entity, entity.x, entity.y, 0, now);
			following = undefined;
			waypoints = [];
		}
		if (waypoints.length) {
			for (let i = 0; i < waypoints.length; i++) {
				const waypoint = waypoints[i];
				const dist = distance(entity, waypoint);
				if (dist < t) {
					//console.log(dist, i, waypoints.length - i);
					waypoints.splice(i, waypoints.length - i);
					if (waypoints.length === 0) {
						delete entity.wayPoints;
						moveTowards(entity, waypoint.x, waypoint.y, 0, now);
					}
					break;
				}
			}
			if (waypoints.length) {
				const waypoint = last(waypoints)!;
				moveTowards(entity, waypoint.x, waypoint.y, PONY_SPEED_SPRINT, now);
			}

		}

	};
	world.addEntity(entity, serverMap);
}

export function createRegionAround(serverMap: ServerMap, region?: ServerRegion) {
	if (!region) {
		return [];
	}
	const index = serverMap.regions.indexOf(region);
	const topLeft =      serverMap.regions[index - serverMap.regionsX - 1];
	const top =          serverMap.regions[index - serverMap.regionsX];
	const topRight =     serverMap.regions[index - serverMap.regionsX + 1];

	const left =         serverMap.regions[index - 1];
	const middle =       serverMap.regions[index];
	const right =        serverMap.regions[index + 1];

	const bottomLeft =   serverMap.regions[index + serverMap.regionsX - 1];
	const bottomMiddle = serverMap.regions[index + serverMap.regionsX  ];
	const bottomRight =  serverMap.regions[index + serverMap.regionsX + 1];

	return [topLeft, top, topRight, left, middle, right, bottomLeft, bottomMiddle, bottomRight].filter(e => e);
}
