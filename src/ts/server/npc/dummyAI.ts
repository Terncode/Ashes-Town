import { createNpc } from '../mapUtils';
import { ServerEntity, ServerMap } from '../serverInterfaces';
import { createNpcHealthHandler } from './aIUtils';

export function createDummyAI(x: number, y: number, name: string, info: string, serverMap: ServerMap, add: (e: ServerEntity) => ServerEntity, maxHealth = 100 ) {
	const npc = createNpc(x, y, name, 'none', info, add);
	const killableNPC = createNpcHealthHandler(npc, undefined, undefined, maxHealth);
	serverMap.killable.push(killableNPC);
}
