import * as entities from './entities';
import { pistol10mmFiring, smg9mmFiring, magnum44Firing, plasmapistolFiring } from './entities';
import { point } from './utils';
import { CreateEntityMethod, WeaponDescriptions } from './interfaces';
import { getItemFromHoldable } from './inventory';
import { getGunInvItem } from './gunsMap';
export const shootableWeapons = new Map<CreateEntityMethod['type'], number[] | null>();
export const shootableBattleSaddleWeapons = new Map<CreateEntityMethod['type'], number[] | null>();

// Holdable guns
export const holdWeapons: WeaponDescriptions = {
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
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 70),
		},
		gunDamage: { // damage that is dealt to the gun upon shooting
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
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 70),
		},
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
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 70),
		}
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
		muzzleFlash: {
			entities: [entities.animshot2],
			offset: point(15, 70),
		}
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
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 70),
		}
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
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 70),
		}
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
		muzzleFlash: {
			entities: [entities.animshot2],
			offset: point(15, 70),
		}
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
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 70),
		}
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
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 70),
		}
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


export const battleSaddleWeapons: WeaponDescriptions = {
	1: { // riflefal
		bullet: {
			entity: [entities.bullet5],
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.caseAnim],
			offset: point(0.5, 1.5),
			lifeTime: 1,
		},
		barrel: point(0.75, 0.4),
		muzzleFlash: {
			entities: [entities.animshot3],
			offset: point(15, 80),
		}
	},
};

function funCreateRef(gunType: number, battleSaddle: boolean) {
	const descriptor = battleSaddle ? battleSaddleWeapons : holdWeapons;
	const weaponDef = battleSaddle ? battleSaddleWeapons : holdWeapons;
	const gunDef = descriptor[gunType];
	const shootingGun = gunDef.shootingGun;
	if (shootingGun) {
		if (!weaponDef[shootingGun]) {
			weaponDef[shootingGun] = gunDef;
		} else if (DEVELOPMENT) {
			console.error(`Shooting gun already referenced`);
		}
	}
}

export function gunDefIterator(callback: (type: number, battleSaddle: boolean, i: number) => void) {
	Object.keys(holdWeapons).map(e => parseInt(e, 10)).forEach((item, i) => callback(item, false, i));
	Object.keys(battleSaddleWeapons).map(e => parseInt(e, 10)).forEach((item, i) => callback(item, true, i));
}

gunDefIterator(SERVER ? (gun, isBattleSaddle) => {
	const descriptor = isBattleSaddle ? battleSaddleWeapons : holdWeapons;
	const dam = descriptor[gun].gunDamage;
	let damage = dam ? [dam.max, dam.min].filter(e => e) as number[] : null;
	const map = isBattleSaddle ? shootableBattleSaddleWeapons : shootableWeapons;
	map.set(gun, damage);
	if (DEVELOPMENT && damage) {
		const inv = isBattleSaddle ? getGunInvItem(gun) : getItemFromHoldable(gun);
		if (inv && !inv.maxDurability) {
			console.error(`Missing durability on inv item "${inv.id}"`);
		}
	}
	delete descriptor[gun]; // removing ref on server as it is not needed
} : funCreateRef);

////smg9mm plasmapistol laserpistol pistol9mm smg10mm magnum44 mmpistol127 diypistol diyrevolver pistol10mm diyscrap
////
