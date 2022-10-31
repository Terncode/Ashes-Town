
import { clamp } from 'lodash';
import { MAX_HEALTH } from '../../common/constants';
import { updateEntityHealth } from '../entityUtils';
import { HealthHandler, IClient, KillableServerEntity, ServerEntity, ServerMap, ServerRegion } from '../serverInterfaces';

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

export function createNpcHealthHandler(entity: ServerEntity, onHurt?: (source?: IClient) => void,  onKill?: (source?: IClient) => void, fixedHealth?: number): KillableServerEntity {
	const maxHealth = fixedHealth ? fixedHealth : MAX_HEALTH;
	const killabled = entity as KillableServerEntity;
	let health = maxHealth;

	if (entity.options) {
		entity.options.maxHealth = maxHealth;
	} else {
		entity.options = {
			maxHealth,
		};
	}


	//let healthDamageTaken: number | undefined = 0;
	const ref: HealthHandler = killabled.healthHandler = {
		current: health || MAX_HEALTH,
		set: (value: number, client?: IClient) => {
			const now = Date.now();
			//healthDamageTaken = now;
			killabled.healthHandler.lastUpdate = now;
			const lastHealth = health;
			const newHealth = clamp(value, 0, maxHealth);
			if (newHealth === ref.current) {
			 	return newHealth;
			}
			ref.current = newHealth;

			if (ref.current <= 0) {
				if (onKill) {
					onKill(client);
				}
			} else {
				if (ref.current < lastHealth) {
					if (onHurt) {
						onHurt(client);
					}
				}
				updateEntityHealth(killabled, ref.current);
			}
			return ref.current;
		},
		lastTakenDamage: 0,
		lastUpdate: 0,
	};
	return killabled;
}
