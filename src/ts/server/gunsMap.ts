import { invGenericGun } from '../common/inventory';
import { GunServerDef } from './serverInterfaces';

const gunTypeMap = new Map<string, GunServerDef>();
const gunNameMap = new Map<number, GunServerDef>();
const invGunMap = new Map<string, GunServerDef>();

// changing name will remove gun from character saved state
// changing type will replace existing gun
const gunsMapping: GunServerDef[] = [
	{ type: 1, name: 'riflefal' , invItem: invGenericGun },
	{ type: 2, name: 'shotgunif9' },
	{ type: 3, name: 'shotgundoublebarrel' },
	{ type: 4, name: 'genericguntype1' }, // TOFIX: change name
	{ type: 5, name: 'sniper1' },
	{ type: 6, name: 'gauss1' },
	{ type: 7, name: 'machinegunsaw' },
	{ type: 8, name: 'minigun' },
	{ type: 9, name: 'missilelauncher' },
	{ type: 10, name: 'flamesmall' },
	{ type: 11, name: 'flamebig' },
	{ type: 12, name: 'flameinci' },
	{ type: 13, name: 'energyplasma' },
	{ type: 14, name: 'gauss2' },
	{ type: 15, name: 'rifleak' },
	{ type: 16, name: 'grenadelauncher' },
	{ type: 17, name: 'energyalien' },
	{ type: 18, name: 'riflezebra1' },
	{ type: 19, name: 'riflezebra2' },
	{ type: 20, name: 'genericguntype2' }, // TOFIX: change name
	{ type: 21, name: 'rifleservice' },
	{ type: 22, name: 'shotgunpump' },
	{ type: 23, name: 'smgtommy' },
	{ type: 24, name: 'smginfiltrator' },
	{ type: 25, name: 'gauss3' },
	{ type: 26, name: 'energylaser' },
	{ type: 27, name: 'shotguntos34' },
	{ type: 28, name: 'sniperantimateriel' },
	{ type: 29, name: 'genericguntype3' }, // TOFIX: change name
	{ type: 30, name: 'genericguntype4' }, // TOFIX: change name
	{ type: 31, name: 'sniper2' },
	{ type: 32, name: 'smgppsh' },
	{ type: 33, name: 'genericguntype5' }, // TOFIX: change name
	{ type: 34, name: 'genericguntype6' }, // TOFIX: change name
	{ type: 35, name: 'sniperbozar' },
	{ type: 36, name: 'riflescrap1' },
	{ type: 37, name: 'riflescrap2' },
	{ type: 38, name: 'genericguntype7' }, // TOFIX: change name
	{ type: 39, name: 'riflepaciencia' },
];
for (const gun of gunsMapping) {
	if (gunTypeMap.has(gun.name)) {
		throw new Error(`Gun under name "${gun.name}" already exist`);
	}

	gunTypeMap.set(gun.name, gun);
	gunNameMap.set(gun.type, gun);
	if (gun.invItem) {
		invGunMap.set(gun.invItem.id, gun);
	}

}
export function getGunType(name: string) {
	const gun = gunTypeMap.get(name);
	return gun ? gun.type : undefined;
}
export function getGunName(type: number) {
	const gun = gunNameMap.get(type);
	return gun ? gun.name : undefined;
}
export function getGunInvItem(type: number) {
	const gun = gunNameMap.get(type);
	return gun && gun.invItem ? gun.invItem : undefined;
}
export function getGunFromInvId(invId: string) {
	return invGunMap.get(invId);
}
