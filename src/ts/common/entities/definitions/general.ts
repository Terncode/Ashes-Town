// placeholder entity

import { EntityFlags, ServerFlags } from '../../interfaces/interfaces';
import { ponyColliders, ponyCollidersBounds, mixFlags, mixServerFlags, mixTrigger } from '../mixins';
import { registerMix, n } from '../register';

registerMix(n('null'), () => { throw new Error('Invalid type (0)'); });

// entities
export const pony = registerMix(n('pony'),
	base => {
		base.flags = EntityFlags.Movable | EntityFlags.CanCollide;
		base.colliders = ponyColliders;
		base.rtBounds.collidersBounds = ponyCollidersBounds;
	},
	mixFlags(EntityFlags.Interactive),
	mixServerFlags(ServerFlags.DoNotSave));

export const npc = registerMix(n('npc'),
	mixFlags(EntityFlags.Interactive));

export const item = registerMix(n('item'), mixTrigger(-5, -5, 20, 20, false));

export const dummy = registerMix(n('dummy'));
