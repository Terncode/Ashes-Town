
import { updateEntityVelocity } from '../entityUtils';
import { ServerEntity, ServerMap, ServerRegion } from '../serverInterfaces';

export function stopMoving(npc: ServerEntity, now: number) {
	if (npc.vx !== 0 &&	npc.vy !== 0) {
		updateEntityVelocity(npc, 0, 0, now);
	}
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
