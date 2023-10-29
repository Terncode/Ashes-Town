import { isEntityColliding } from '../../../common/collision';
import { REGION_SIZE, PONY_SPEED_SPRINT } from '../../../common/constants';
import { pony } from '../../../common/entities';
import { EntityFlags, Point } from '../../../common/interfaces/interfaces';
import { pushUniq, distanceXY, point, distance, last, shuffle } from '../../../common/utils';
import { encryptInfo } from '../../characterUtils';
import { fixPosition, moveTowards, setEntityName, stopMoving } from '../../entityUtils';
import { ServerMap, NPC, IClient, ServerRegion } from '../../serverInterfaces';
import { World } from '../../world';
import { PathFinder } from './pathFinder';

export function createFollowNpc(x: number, y: number, name: string, info: string, serverMap: ServerMap, world: World ) {
	const entity = pony(x, y) as NPC;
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
	const t = 1;

	let lastX = x;
	let lastY = y;
	const STUCK_DETECTION = 0.1;
	const UNSTUCK = 10;
	let stuckCounter = 1;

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
				for (const client of region.subClients) {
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
						stopMoving(entity, now);
					} else {
						const path = pathFinder.trace();
						entity.wayPoints = waypoints = path;
						following = closest;
					}
				} else {
					stopMoving(entity, now);
					following = undefined;
					entity.wayPoints = undefined;
				}
			}
		}
		if (following && (following.offline || following.map !== serverMap) ) {
			stopMoving(entity, now);
			following = undefined;
			waypoints = [];
		}
		if (waypoints.length) {
			for (let i = 0; i < waypoints.length; i++) {
				const waypoint = waypoints[i];
				const dist = distance(entity, waypoint);
				if (dist < t) {
					waypoints.splice(i, waypoints.length - i);
					if (waypoints.length === 0) {
						delete entity.wayPoints;
						stopMoving(entity, now);
					}
					break;
				}
			}
			if (waypoints.length) {
				const waypoint = last(waypoints)!;
				moveTowards(entity, waypoint.x, waypoint.y, PONY_SPEED_SPRINT, now);
				if (distanceXY(lastX,lastY, entity.x,entity.y) < STUCK_DETECTION) {
					stuckCounter++;
				} else {
					stuckCounter = 0;
				}
				if (stuckCounter > UNSTUCK) {
					fixPosition(entity, serverMap, waypoint.x, waypoint.y, false, false); // 🤫
					stuckCounter = 0;
				}
			}
		} else if (following && distance(following.pony, entity) > 3) {
			if (distanceXY(lastX,lastY, entity.x,entity.y) < STUCK_DETECTION) {
				stuckCounter++;
			} else {
				stuckCounter = 0;
			}
			if (stuckCounter > UNSTUCK) {
				const points: Point[] = [];
				const a = 2;
				for (let x = entity.x - a; x < entity.x + a; x += a) {
					for (let y = entity.y - a; y < entity.y + a; y += a) {
						if (x !== entity.x && y !== entity.y) {
							points.push(point(x, y));
						}
					}
				}
				shuffle(points);
				for (const {x , y} of points) {
					if (!isEntityColliding(x,y,serverMap, false)){
						fixPosition(entity, serverMap, x, y, false, false);
						stuckCounter = 0;
						return;
					}
				}
				fixPosition(entity, serverMap, x, y, false, false);
			}

		}
		lastX = entity.x;
		lastY = entity.y;

	};
	world.addEntity(entity, serverMap);
}


export function createRegionAround(serverMap: ServerMap, region?: ServerRegion) {
	if (!region) {
		return [];
	}
	const index = serverMap.__regions.indexOf(region);
	const topLeft =      serverMap.__regions[index - serverMap.regionsX - 1];
	const top =          serverMap.__regions[index - serverMap.regionsX];
	const topRight =     serverMap.__regions[index - serverMap.regionsX + 1];

	const left =         serverMap.__regions[index - 1];
	const middle =       serverMap.__regions[index];
	const right =        serverMap.__regions[index + 1];

	const bottomLeft =   serverMap.__regions[index + serverMap.regionsX - 1];
	const bottomMiddle = serverMap.__regions[index + serverMap.regionsX  ];
	const bottomRight =  serverMap.__regions[index + serverMap.regionsX + 1];

	return [topLeft, top, topRight, left, middle, right, bottomLeft, bottomMiddle, bottomRight].filter(e => e);
}
