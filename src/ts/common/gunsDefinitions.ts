import * as entities from './entities';
import { pistol10mmFiring, smg9mmFiring, magnum44Firing, plasmapistolFiring } from './entities';
import { point } from './utils';
import { WeaponDescriptions } from '../client/guns/gunsInterfaces';
import { CreateEntityMethod } from './interfaces';
import { getItemFromHoldable } from './inventory';
export const shootableGuns = new Map<CreateEntityMethod['type'], number[] | null>();

export const weaponDescriptions: WeaponDescriptions = {
	[entities.smg9mm.type] : {
		shootingGun: smg9mmFiring.type,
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
		muzzleFlash: [entities.animshot3],
		damageDamage: { // damage that is dealt to the gun upon shooting
			min: 10,
			max: 20,
		}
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
		shootingGun: magnum44Firing.type,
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
		shootingGun: pistol10mmFiring.type,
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
		shootingGun: plasmapistolFiring.type,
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

function funCreateRef(gunType: number) {
	const gunDef = weaponDescriptions[gunType];
	const shootingGun = gunDef.shootingGun;
	if (shootingGun) {
		if (!weaponDescriptions[shootingGun]) {
			weaponDescriptions[shootingGun] = gunDef;
		} else if (DEVELOPMENT) {
			console.error(`Shooting gun already referenced`);
		}
	}
}

export function gunDefIterator(callback: (type: number) => void) {
	Object.keys(weaponDescriptions).map(e => parseInt(e, 10)).forEach(callback);
}

gunDefIterator(SERVER ? gun => {
	const dam = weaponDescriptions[gun].damageDamage;
	let damage = dam ? [dam.max, dam.min].filter(e => e) as number[] : null;
	shootableGuns.set(gun, damage);
	if (DEVELOPMENT && damage) {
		const inv = getItemFromHoldable(gun);
		if (inv && !inv.maxDurability) {
			console.error(`Missing durability on inv item "${inv.id}"`);
		}
	}
	delete weaponDescriptions[gun]; // removing ref on server as it is not needed
} : funCreateRef);

////smg9mm plasmapistol laserpistol pistol9mm smg10mm magnum44 mmpistol127 diypistol diyrevolver pistol10mm diyscrap
////
