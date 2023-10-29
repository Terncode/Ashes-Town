/* eslint-disable */ // TODO: remove eslint-disable
import * as entities from './entities';
import { pistol10mmFiring, pistol9mmFiring, smg9mmFiring, smg10mmFiring, magnum44Firing, pistol127mmFiring, diypistolFiring, diyrevolverFiring, laserpistolFiring, plasmapistolFiring, diyscrapFiring, unnamedgun1Firing, unnamedgun3Firing } from './entities';
import { point } from './utils';
import { CreateEntityMethod } from './interfaces/interfaces';
import { WeaponDescriptions } from './gunsInterfaces';
export const shootableGuns = new Set<CreateEntityMethod['type']>();

const flashSmall = [entities.gunShotSmall1, entities.gunShotSmall2];
const flashMedium = [entities.gunShotMedium1, entities.gunShotMedium2];
const flashBig = [entities.gunShotBig1, entities.gunShotBig2];

// TODO: move guns definitions to weapons

export const weaponDescriptions: WeaponDescriptions = {
		//pistol111111111111111111111111111111111111111111
	[entities.pistol9mm.type] : {
		shootingGun: pistol9mmFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.6875, 0),
		muzzleFlash: flashMedium,
	},
	[entities.magnum44.type] : {
		shootingGun: magnum44Firing.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.8125, 0),
		muzzleFlash: flashBig,
	},
	[entities.mmpistol127.type] : {
		shootingGun: pistol127mmFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.75, 0),
		muzzleFlash: flashBig,
	},
	[entities.diypistol.type] : {
		shootingGun: diypistolFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.71875, 0),
		muzzleFlash: flashSmall,
	},
	[entities.diyrevolver.type] : {
		shootingGun: diyrevolverFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.75, 0),
		muzzleFlash: flashMedium,
	},
	[entities.diyscrap.type] : {
		shootingGun: diyscrapFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.78125, 0.0416666666667),
		muzzleFlash: flashSmall,
	},
	[entities.pistol10mm.type] : {
		shootingGun: pistol10mmFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.6875, 0),
		muzzleFlash: flashMedium,
	},
		//smg2222222222222222222222222222222222222222
	[entities.smg9mm.type] : {
		shootingGun: smg9mmFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.75, 0),
		muzzleFlash: flashMedium,
	},
	[entities.smg10mm.type] : {
		shootingGun: smg10mmFiring.type,
		bullet: {
			entity: [entities.gunBullet], 
			speed: 20,
			lifeTime: 2,
		},
		casing: {
			entity: [entities.gunCase],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.75, 0),
		muzzleFlash: flashMedium,
	},
		//energy33333333333333333333333333333333333333333333333333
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
		shootingGun: laserpistolFiring.type,
		bullet: {
			//entity: [entities.gunBulletLaser],
			entity: [entities.gunBulletLaser],
			speed: 0,
			lifeTime: 0.55,
		},
		barrel: point(0.71875, 0),
	},
		//unnamed4444444444444444444444444444444444444444444444444
	[entities.unnamedgun1.type] : {
			shootingGun: unnamedgun1Firing.type,
			bullet: {
				entity: [entities.gunBullet], 
				speed: 20,
				lifeTime: 2,
			},
			casing: {
				entity: [entities.gunCase],
				offset: point(0.875, 1.15625),
				lifeTime: 1,
			},
			barrel: point(0.71875, 0),
			muzzleFlash: flashMedium,
	},
	[entities.unnamedgun2.type] : {
			bullet: {
				entity: [entities.gunBullet], 
				speed: 20,
				lifeTime: 2,
			},
			casing: {
				entity: [entities.gunCase],
				offset: point(0.875, 1.15625),
				lifeTime: 1,
			},
			barrel: point(0.65625, 0),
			muzzleFlash: flashMedium,
	},
	[entities.unnamedgun3.type] : {
			shootingGun: unnamedgun3Firing.type,
			bullet: {
				entity: [entities.gunBullet], 
				speed: 20,
				lifeTime: 2,
			},
			casing: {
				entity: [entities.gunCase],
				offset: point(0.875, 1.15625),
				lifeTime: 1,
			},
			barrel: point(0.6875, 0),
			muzzleFlash: flashBig,
	},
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
	shootableGuns.add(gun);
	delete weaponDescriptions[gun]; // removing ref on server as it is not needed
} : funCreateRef);