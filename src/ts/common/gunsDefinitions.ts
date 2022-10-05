import * as entities from './entities';
import { wpn_mouth_pistol10mmFiring, wpn_mouth_smg9mmFiring, wpn_mouth_magnum44Firing, wpn_mouth_plasmapistolFiring } from './entities';
import { point } from './utils';
import { WeaponDescriptions, FiringMode, WeaponData, InventoryAdditionalData } from './interfaces';
import { getItemFromHoldable, invMagazine } from './inventory';
import { battleSaddleAssaultRifle, battleSaddleMcclean, battleSaddleScavvy, battleSaddleCheeselegs, battleSaddleKrylorez, battleSaddleVdokh, battleSaddleWonderthunder, battleSaddleZdrada, getBattleSaddleInvItem } from './battleSaddleMap';

export const bulletEntities = new Set<number>();

// Holdable guns
export const holdWeapons: WeaponDescriptions = {};
holdWeapons[entities.smg9mm.type] = {
	shootingGun: wpn_mouth_smg9mmFiring.type,
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.75, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	gunDamage: { // damage that is dealt to the gun upon shooting
		min: 10,
		max: 20,
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10, // max damage that can be taken when it is shoot (max 100)
		force: 1, // Force used for pushback effect max (20)
		fireRate: 200, // in ms how much can gun fire per each bullet
		reloadTime: 1000, // reloading time
		accuracy: 100, // how accrued the gun is in percent 100 meaning target is always going to be shot less than that there is a chance of not being hit;
		magAmmo: 30,
	},
	sounds: {
		fire: ['9mmSmg_wpn9mm'],
		reload: ['9mmSmg_wpn9mmReload'],
	}
};
//aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
holdWeapons[entities.smg10mm.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.75, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 25,
	}
};
holdWeapons[entities.pistol9mm.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.6875, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 12,
	},
	sounds: {
		fire: ['pistol9mm_wpn9mmFire2D'],
		reload: ['pistol9mm_wpn9mmReload'],
	}
};
holdWeapons[entities.magnum44.type] = {
	magazine: invMagazine,
	shootingGun: wpn_mouth_magnum44Firing.type,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.8125, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot2],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 6,
	}
};
holdWeapons[entities.mmpistol127.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.75, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 8,
	}
};
holdWeapons[entities.diypistol.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.71875, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 9,
	}
},
holdWeapons[entities.diyrevolver.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.75, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot2],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 7,
	}
};
holdWeapons[entities.diyscrap.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.8125, 0.0416666666667),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 12,
	}
};
holdWeapons[entities.pistol10mm.type] = {
	magazine: invMagazine,
	shootingGun: wpn_mouth_pistol10mmFiring.type,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.6875, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 10,
	},
	sounds: {
		fire: ['pistol10mm_wpnPistol10mmFire2D'],
		reload: ['pistol10mm_wpnPistol10mmReload'],
		empty: ['pistol10mm_wpnPistol10mmFiredry']
	}
};
holdWeapons[entities.wpn_mouth_Klykys.type] = {
	magazine: invMagazine,
	//shootingGun: pistol10mmFiring.type,
	bullet: {
		entity: [entities.wpn_bullet_bullet5], // array of entities
		speed: 10, // The speed that bullet travel
		lifeTime: 1.2, // The time that bullet should disappear
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.5, 0.9),
		lifeTime: 1,
	},
	barrel: point(0.75, 0),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 70),
	},
	firingModes: FiringMode.Burst | FiringMode.Automatic,
	specifications: {
		damage: 7,
		force: 0,
		fireRate: 120,
		reloadTime: 1200,
		accuracy: 85,
		magAmmo: 25,
	},
};
//non-bullet weapons
holdWeapons[entities.plasmapistol.type] = {
	magazine: invMagazine,
	shootingGun: wpn_mouth_plasmapistolFiring.type,
	bullet: {
		entity: [entities.wpn_bullet_Plasma1, entities.wpn_bullet_Plasma2, entities.wpn_bullet_Plasma3 ],
		speed: 8,
		lifeTime: 1.2,
		//offset: point(1, 70),
		offset: point(0.5, 0.9),
	},
	barrel: point(0.75, 0),
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 10,
		force: 1,
		fireRate: 200,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 15,
	},
	sounds: {
		fire: ['plasmapistol_pistolplasmaFire3D']
	}
};

holdWeapons[entities.laserpistol.type] = {
	magazine: invMagazine,
	bullet: {
		//entity: [entities.wpn_bullet_Laser],
		entity: [entities.wpn_bullet_Laser],
		speed: 0,
		lifeTime: 250,
		offset: point(20, 71),
	},
	barrel: point(0.71875, 0),
	firingModes: FiringMode.Laser,
	specifications: {
		damage: 1,
		force: 0,
		fireRate: 250,
		reloadTime: 1000,
		accuracy: 100,
		magAmmo: 35,
	},
	sounds: {
		fire: ['laserRcw_wpnLaserrcwFire2D'],
		reload: ['laserRcw_wpnLaserrcwReload']
	}
};
//==================================================================================================

export const battleSaddleWeapons: WeaponDescriptions = {};
battleSaddleWeapons[battleSaddleAssaultRifle.type] = { // riflefal
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 10,
		lifeTime: 1.2,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1,
	},
	barrel: point(0.75, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot | FiringMode.Burst | FiringMode.Automatic,
	specifications: {
		damage: 10,
		force: 3,
		fireRate: 250,
		reloadTime: 1500,
		accuracy: 60,
		magAmmo: 30,
	},
	sounds: {
		fire: ['rifleassaultcarbine_wpnAssaultcarbine']
	}
};
battleSaddleWeapons[battleSaddleZdrada.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 10,
		lifeTime: 1.2,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1.2,
	},
	barrel: point(0.78125, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 40,
		force: 3,
		fireRate: 650,
		reloadTime: 2300,
		accuracy: 85,
		magAmmo: 7,
	},
};
battleSaddleWeapons[battleSaddleVdokh.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 15,
		lifeTime: 3,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1,
	},
	barrel: point(0.75, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 120,
		force: 30,
		fireRate: 1700,
		reloadTime: 7000,
		accuracy: 100,
		magAmmo: 1,
	},
};
battleSaddleWeapons[battleSaddleWonderthunder.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 10,
		lifeTime: 0.2,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1,
	},
	barrel: point(0.625, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot | FiringMode.Automatic,
	specifications: {
		damage: 40,
		force: 10,
		fireRate: 220,
		reloadTime: 2000,
		accuracy: 20,
		magAmmo: 12,
	},
};
battleSaddleWeapons[battleSaddleScavvy.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 10,
		lifeTime: 1.2,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1,
	},
	barrel: point(0.75, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot | FiringMode.Automatic,
	specifications: {
		damage: 25,
		force: 3,
		fireRate: 500,
		reloadTime: 2000,
		accuracy: 75,
		magAmmo: 15,
	},
};

battleSaddleWeapons[battleSaddleKrylorez.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 10,
		lifeTime: 1.5,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1,
	},
	barrel: point(0.6875, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot | FiringMode.Automatic,
	specifications: {
		damage: 5,
		force: 5,
		fireRate: 80,
		reloadTime: 2000,
		accuracy: 65,
		magAmmo: 60,
	},
};
battleSaddleWeapons[battleSaddleMcclean.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 10,
		lifeTime: 1.2,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1,
	},
	barrel: point(0.75, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 25,
		force: 4,
		fireRate: 500,
		reloadTime: 1500,
		accuracy: 85,
		magAmmo: 5,
	},
};
battleSaddleWeapons[battleSaddleCheeselegs.type] = {
	magazine: invMagazine,
	bullet: {
		entity: [entities.wpn_bullet_bullet5],
		speed: 10,
		lifeTime: 1,
	},
	casing: {
		entity: [entities.wpn_effect_caseAnim],
		offset: point(0.03, 1.25),
		lifeTime: 1,
	},
	barrel: point(0.75, 0.4),
	muzzleFlash: {
		entities: [entities.wpn_effect_animshot3],
		offset: point(15, 80),
	},
	firingModes: FiringMode.SingleShot | FiringMode.Automatic,
	specifications: {
		damage: 7,
		force: 3,
		fireRate: 140,
		reloadTime: 2000,
		accuracy: 75,
		magAmmo: 50,
	},
};
//melee mock test
holdWeapons[entities.fireaxe.type] = {
	magazine: invMagazine, //remove magazines being used
	bullet: {
		entity: [ entities.wpn_mouth_meleeSwingTest ],
		speed: 0,
		lifeTime: 0.3, // NEEDS LIFETIME NOT WORKING FIXED FIRST
	},
	barrel: point(0.75, 0),
	firingModes: FiringMode.SingleShot,
	specifications: {
		damage: 20,
		force: -20,
		fireRate: 2000,
		reloadTime: 0,
		accuracy: 80,
		magAmmo: 999, //remove magazines being used
	},
	sounds: {
		fire: ['propsDane_generic_large_swing0']
	}
};

function funCreateRef(gunType: number, battleSaddle: boolean) {
	const descriptor = battleSaddle ? battleSaddleWeapons : holdWeapons;
	const weaponDef = battleSaddle ? battleSaddleWeapons : holdWeapons;
	const gunDef = descriptor[gunType];
	const shootingGun = gunDef.shootingGun;

	for (const bulletEntity of gunDef.bullet.entity) {
		bulletEntities.add(bulletEntity.type);
		bulletEntities.add(bulletEntity.mirrored.type);
	}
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
	const item = getItemFromHoldable<WeaponData>(gun);
	if (item && item.additionalData !== InventoryAdditionalData.WeaponData) {
		throw new Error(`Invalid additionalData on inv weapon "${item.id}" is required for magazines to work`);
	}
	for (const bulletEntity of descriptor[gun].bullet.entity) {
		bulletEntities.add(bulletEntity.type);
		bulletEntities.add(bulletEntity.mirrored.type);
	}
	let damage = dam ? [dam.max, dam.min].filter(e => e) as number[] : null;
	if (DEVELOPMENT && damage) {
		const inv = isBattleSaddle ? getBattleSaddleInvItem(gun) : getItemFromHoldable(gun);
		if (inv && !inv.maxDurability) {
			console.error(`Missing durability on inv item "${inv.id}"`);
		}
	}
} : funCreateRef);

////smg9mm plasmapistol laserpistol pistol9mm smg10mm magnum44 mmpistol127 diypistol diyrevolver pistol10mm diyscrap
////