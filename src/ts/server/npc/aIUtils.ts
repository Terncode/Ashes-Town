
import { clamp } from 'lodash';
import { MAX_HEALTH } from '../../common/constants';
import { updateEntityOptions, updateEntityVelocity } from '../entityUtils';
import { IClient, KillableServerEntity, ServerEntity, ServerMap, ServerRegion } from '../serverInterfaces';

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

export function createNpcHealthHandler(entity: ServerEntity, onHurt?: (client?: IClient) => void,  onKill?: (client?: IClient) => void, fixedHealth?: number): KillableServerEntity {
	const maxHealth = fixedHealth ? fixedHealth : 100;
	const killabled = entity as KillableServerEntity;
	let health = 100;
	if (fixedHealth) {
		health = fixedHealth;
		if (entity.options) {
			entity.options.maxHealth = maxHealth;
			entity.options.health = health;
		} else {
			entity.options = {
				maxHealth,
				health
			};
		}
	}

	//let healthDamageTaken: number | undefined = 0;
	const getHealth = () => health || MAX_HEALTH;
	killabled.healthHandler = {
		get: getHealth,
		set: (value: number, client?: IClient) => {
			const now = Date.now();
			//healthDamageTaken = now;
			killabled.healthHandler.lastUpdate = now;
			const lastHealth = health;
			health = clamp(value, 0, maxHealth);

			if (health <= 0) {
				updateEntityOptions(killabled, { health: 1 });
				if (onKill) {
					onKill(client);
				}
			} else {
				if (health < lastHealth) {
					if (onHurt) {
						onHurt(client);
					}
				}
				updateEntityOptions(killabled, { health });
			}
			return health;
		},
		lastTakenDamage: 0,
		lastUpdate: 0,
	};
	return killabled;
}
