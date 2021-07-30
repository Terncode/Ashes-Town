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
		barrel: point(0.75, 0),
		muzzleFlash: [entities.animshot3]
	},
	//aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
	[entities.smg10mm.type] : {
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
		barrel: point(0.75, 0),
		muzzleFlash: [entities.animshot3]
	},
	[entities.pistol9mm.type] : {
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
		barrel: point(0.6875, 0),
		muzzleFlash: [entities.animshot3]
	},
	[entities.magnum44.type] : {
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
		barrel: point(0.8125, 0),
		muzzleFlash: [entities.animshot2]
	},
	[entities.mmpistol127.type] : {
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
		barrel: point(0.75, 0),
		muzzleFlash: [entities.animshot3]
	},
	[entities.diypistol.type] : {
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
		barrel: point(0.71875, 0),
		muzzleFlash: [entities.animshot3]
	},
	[entities.diyrevolver.type] : {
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
		barrel: point(0.75, 0),
		muzzleFlash: [entities.animshot2]
	},
	[entities.diyscrap.type] : {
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
		barrel: point(0.8125, 0.0416666666667),
		muzzleFlash: [entities.animshot3]
	},
	[entities.pistol10mm.type] : {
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
		barrel: point(0.6875, 0),
		muzzleFlash: [entities.animshot3]
	},
	//aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
	[entities.plasmapistol.type] : {
		bullet: {
			entity: [entities.gunBulletPlasma1, entities.gunBulletPlasma2, entities.gunBulletPlasma3 ],
			speed: 15,
			lifeTime: 2,
		},
		barrel: point(0.8125, 0),
	},


	[entities.laserpistol.type] : {
		bullet: {
			//entity: [entities.gunBulletLaser],
			entity: [entities.gunBulletLaser],
			speed: 0,
			lifeTime: 0.55,
		},
		barrel: point(0.71875, 0),
	}
};

////smg9mm plasmapistol laserpistol pistol9mm smg10mm magnum44 mmpistol127 diypistol diyrevolver pistol10mm diyscrap
////          