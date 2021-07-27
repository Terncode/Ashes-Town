import * as entities from '../../common/entities';
import { point } from '../../common/utils';
import { WeaponDescriptions } from './gunsInterfaces';

export const weaponDescriptions: WeaponDescriptions = {
	[entities.smg9mm.type] : {
		bullet: {
			entity: [entities.bullet5], // array of entities
			speed: 20, // The speed that bullet travel
			lifeTime: 2, // The time that bullet should disappear
		},
		casing: {
			entity: [entities.caseAnim],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.78125, 0),
		muzzleFlash: [entities.shot1, entities.shot2, entities.shot3]
	},


	[entities.plasmapistol.type] : {
		bullet: {
			entity: [entities.plasma],
			speed: 15,
			lifeTime: 2,
		},
		barrel: point(0.71875, 0),
	},


	[entities.laserpistol.type] : {
		bullet: {
			entity: [entities.laser3],
			speed: 0,
			lifeTime: 0.75,
		},
		barrel: point(0.71875, 0),
	}
};
