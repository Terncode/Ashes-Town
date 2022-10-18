import { MAX_HEALTH } from '../../common/constants';
import { clamp } from '../../lodash';
import { updateEntityOptions } from '../entityUtils';
import { createNpc } from '../mapUtils';
import { KillableServerEntity, ServerEntity, ServerMap } from '../serverInterfaces';

export function createDummyAI(x: number, y: number, name: string, info: string, serverMap: ServerMap, add: (e: ServerEntity) => ServerEntity ) {
	const npc = createNpc(x, y, name, 'none', info, add);
	const killableNPC = createNpcHealthHandler(npc);
    serverMap.killable.push(killableNPC);

	//npc.healthHander =


}

function createNpcHealthHandler(entity: ServerEntity, onHurt?: () => void,  onKill?: () => void): KillableServerEntity {
	const killabled = entity as KillableServerEntity;
	let health = 100;
	//let healthDamageTaken: number | undefined = 0;
	const getHealth = () => health || MAX_HEALTH;
	killabled.healthHandler = {
		get: getHealth,
		set: (value: number) => {
			const now = Date.now();
			//healthDamageTaken = now;
			killabled.healthHandler.lastUpdate = now;
			const lastHealth = health;
			health = clamp(value, 0, 100);

			if (health <= 0) {
				updateEntityOptions(killabled, { health: 1});
				if (onKill) {
					onKill();
				}
			} else {
				if (health < lastHealth) {
					if(onHurt) {
						onHurt();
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
