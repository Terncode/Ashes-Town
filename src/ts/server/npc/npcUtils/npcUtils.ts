import { MAX_HEALTH } from '../../../common/constants';
import { npcCollider, pony } from '../../../common/entities';
import { EntityFlags, Rect } from '../../../common/interfaces/interfaces';
import { rect } from '../../../common/rect';
import { clamp } from '../../../common/utils';
import { encryptInfo } from '../../characterUtils';
import { setEntityName, updateEntityHealth } from '../../entityUtils';
import { HealthHandler, IClient, KillableServerEntity, NPC, ServerEntity } from '../../serverInterfaces';

interface NPCInteractOptionBase {
    fn: (client: IClient) => void
    interactRect?: undefined;
    interactType?: undefined;
}

interface NPCInteractOptionType extends Omit<NPCInteractOptionBase, 'interactRect' | 'interactType'> {
    interactType: 'up' | 'right' | 'down' | 'left';
    interactRect?: undefined;
}

interface NPCInteractOptionRect extends Omit<NPCInteractOptionBase, 'interactRect' | 'interactType'> {
    interactType?: undefined
    interactRect: Rect;
}

interface NPCOptions {
    interact?: NPCInteractOptionBase | NPCInteractOptionType | NPCInteractOptionRect;
    hold?: number;
    toy?: number;
	serverUpdate?: (delta: number, now: number) => void;
}

export function createBaseNPC(x: number, y: number, name: string, info: string) {
	const entity = pony(x, y) as NPC;
	entity.flags |= EntityFlags.NPC;
	entity.encryptedInfoSafe = encryptInfo(info);
	entity.options = { npc: true };
	setEntityName(entity, name);
	return entity;
}

export function createNpc(x: number, y: number, name: string, info: string, options?: NPCOptions): NPC {
	const npc = createBaseNPC(x, y, name, info);
	if (options?.interact) {
		const interact = options.interact!;
		npc.options.npcInteract = true;
		//entity.options.npcInteractBounds = rect(-20, -50, 50, 100);
		npc.interact = (_, client) => interact.fn(client);
		if (interact.interactRect) {
			npc.options.npcInteractBounds = interact.interactRect;
		} else {
			switch (interact.interactType) {
				case 'left':
					npc.options.npcInteractBounds = rect(-50, -50, 70, 52);
					break;
				case 'right':
					npc.options.npcInteractBounds = rect(-20, -50, 70, 52);
					break;
				case 'up':
					npc.options.npcInteractBounds = rect(-30, -50, 62, 100);
					break;
				case 'down':
					npc.options.npcInteractBounds = rect(-30, -50, 62, 100);
					break;
			}
		}
	}

	if (options?.toy) {
		npc.options.toy = options.toy;
	}
	if (options?.hold) {
		npc.options.hold = options.hold;
	}
	if (options?.serverUpdate) {
		npc.serverUpdate = options?.serverUpdate;
	}

	return npc as NPC;
}

export function getNpcCollider(npc: NPC){
	return npcCollider(npc.x, npc.y);
}

export function getNpcWithCollider(x: number, y: number, name: string, info: string, options?: NPCOptions) {
	const npc = createNpc(x, y, name, info, options);
	return [npc, getNpcCollider(npc)];
}

export function createNpcHealthHandler(entity: ServerEntity, onHurt?: (damage: number, source?: IClient) => void,  onKill?: (source?: IClient) => void, fixedHealth?: number): KillableServerEntity {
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

	const set = (value: number, _localizationIndex?: string | number | undefined, attacker?: IClient) => {
		const now = Date.now();
		//healthDamageTaken = now;
		killabled.health.lastUpdate = now;
		const lastHealth = ref.current;
		const newHealth = Math.floor(clamp(value, 0, maxHealth));
		if (newHealth === ref.current) {
			 return newHealth;
		}
		ref.current = newHealth;

		if (ref.current <= 0) {
			if (onKill) {
				onKill(attacker);
			}
		} else {
			if (ref.current < lastHealth) {
				if (onHurt) {
					onHurt(lastHealth - newHealth, attacker);
				}
			}
			updateEntityHealth(killabled, ref.current);
		}
		return ref.current;
	};

	const ref: HealthHandler = killabled.health = {
		current: health || MAX_HEALTH,
		set,
		damage: (value, locale, attacker) => {
			const damage = clamp(ref.current - value, 0, maxHealth);
			return set(damage, locale, attacker);
		},
		heal: value => {
			const actualValue = clamp(ref.current + value, 0, maxHealth);
			return set(actualValue);
		},
		lastTakenDamage: 0,
		lastUpdate: 0,
	};
	return killabled;
}

