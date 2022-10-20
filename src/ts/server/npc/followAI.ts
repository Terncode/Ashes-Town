import { IClient, NPC, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import * as entities from '../../common/entities';
import { EntityFlags, Point } from '../../common/interfaces';
import { encryptInfo } from '../characterUtils';
import { fixPosition, moveTowards, setEntityName } from '../entityUtils';
import { attachDebugMethod, distance, distanceXY, last, point, pushUniq } from '../../common/utils';
import { PathFinder } from './pathFinder';
import { PONY_SPEED_SPRINT,  REGION_SIZE } from '../../common/constants';
import { createRegionAround, stopMoving } from './AIUtils';
import { isEntityColliding } from '../../common/collision';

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
					fixPosition(entity, serverMap, waypoint.x, waypoint.y, false); // 🤫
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
				points.sort(() => Math.random() > 0.5 ? 1 : -1);
				for (const {x , y} of points) {
					if (!isEntityColliding(x,y,serverMap, false)){
						fixPosition(entity, serverMap, x, y, false);
						stuckCounter = 0;
						return;
					}
				}
				fixPosition(entity, serverMap, x, y, false);
			}

		}
		lastX = entity.x;
		lastY = entity.y;

	};
	world.addEntity(entity, serverMap);
}
