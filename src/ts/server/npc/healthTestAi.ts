import { createNpc } from '../mapUtils';
import { ServerEntity } from '../serverInterfaces';
import { createNpcHealthHandler } from './aIUtils';

export function createTestHealthNPC(x: number, y: number, name: string,  info: string, add: (e: ServerEntity) => ServerEntity) {
	const npc = createNpc(x, y, name, 'none', info, add);
	const killableNPC = createNpcHealthHandler(npc, undefined, undefined, 100);

	killableNPC.serverUpdate = () => {
		let newHealth = killableNPC.healthHandler.current - 1;
		if (newHealth === 0) {
			newHealth = 100;
		}
		killableNPC.healthHandler.set(newHealth);
	};
}
