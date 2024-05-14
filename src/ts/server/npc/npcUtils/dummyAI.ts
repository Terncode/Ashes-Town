import { KillableServerEntity, NPC, ServerEntity } from '../../serverInterfaces';
import { createNpc, createNpcHealthHandler } from './npcUtils';


export function createDummyAI(x: number, y: number, name: string, info: string, add: (e: ServerEntity) => ServerEntity, maxHealth?: number) {
	const npc = createNpc(x, y, name, info) as NPC & KillableServerEntity;
	createNpcHealthHandler(npc, undefined, undefined, maxHealth);
	add(npc);
	return npc;
}
