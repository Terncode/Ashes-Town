import { ServerEntity } from '../../serverInterfaces';
import { createNpc, createNpcHealthHandler } from './npcUtils';


export function createTestHealthNPC(x: number, y: number, name: string,  info: string, add: (e: ServerEntity) => ServerEntity) {
	const npc = createNpc(x, y, name, info);
	const killableNPC = createNpcHealthHandler(npc, undefined, undefined, 100);

	killableNPC.serverUpdate = () => {
		let newHealth = killableNPC.health.current - 1;
		if (newHealth === 0) {
			newHealth = 100;
		}
		killableNPC.health.set(newHealth);
	};
	add(npc);
}
