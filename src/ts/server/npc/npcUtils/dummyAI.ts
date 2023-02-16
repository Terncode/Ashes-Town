import { ServerEntity, ServerMap } from '../../serverInterfaces';
import { createNpc, createNpcHealthHandler } from './npcUtils';


export function createDummyAI(x: number, y: number, name: string, info: string, serverMap: ServerMap, add: (e: ServerEntity) => ServerEntity, maxHealth = 100 ) {
	const npc = createNpc(x, y, name, info);
	const killableNPC = createNpcHealthHandler(npc, undefined, undefined, maxHealth);
	add(npc);
	serverMap.killable.push(killableNPC);
}
