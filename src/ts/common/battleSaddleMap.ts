import * as inv from './inventory';
import * as entities from './entities';
import { n } from './entities';
import { BattleSaddleGun, CreateEntityMethod, CreateInventoryItem, WeaponData } from './interfaces';
const battleSaddleWeapons: BattleSaddleGun[] = [undefined as any];

const gunNameMap = new Map<string, BattleSaddleGun>();
const invGunMap = new Map<string, BattleSaddleGun>();

// row 1
export const battleSaddleAssaultRifle = createBattleSaddleGun(n('riflefal'), entities.riflefal, inv.invRifleFal);
export const battleSaddleIf9 = createBattleSaddleGun(n('if9'), entities.if9, inv.invIf9);
export const battleSaddleRifle1 = createBattleSaddleGun(n('rifle1'), entities.rifle1, inv.invRifle1);
export const battleSaddleRifle2 = createBattleSaddleGun(n('rifle2'), entities.rifle2, inv.invRifle2);
export const battleSaddleSniper1 = createBattleSaddleGun(n('sniper1'), entities.sniper1, inv.invSniper1);
export const battleSaddleGauss1 = createBattleSaddleGun(n('gauss1'), entities.gauss1, inv.invGauss1);
export const battleSaddleMachineGun1 = createBattleSaddleGun(n('machine-gun1'), entities.machineGun1, inv.invMachineGun);
export const battleSaddleMiniGun = createBattleSaddleGun(n('mini-gun'), entities.miniGun, inv.invMiniGun);
export const battleSaddleMissileLauncher = createBattleSaddleGun(n('missile-launcher'), entities.missileLauncher, inv.invMissileLuncher);

// row 2
//export const battleSaddle = createBattleSaddleGun(n(''), entities., inv.); // missing flame
//export const battleSaddle = createBattleSaddleGun(n(''), entities., inv.); // missing flame big
export const battleSaddleIncinirator1 = createBattleSaddleGun(n('incinirator1'), entities.incinirator1, inv.invIncinirator1);
export const battleSaddlePlasmagun1 = createBattleSaddleGun(n('plasmagun1'), entities.plasmagun1, inv.invPlasmaGun1);
export const battleSaddleGauss2 = createBattleSaddleGun(n('gauss2'), entities.gauss2, inv.invGauss2);
export const battleSaddleAssaultRifle1 = createBattleSaddleGun(n('assault-rifle1'), entities.assaultRifle1, inv.invAssaultRifle1);
export const battleSaddleGrenadeLauncher = createBattleSaddleGun(n('grenade-launcher'), entities.grenadeLauncher, inv.invGrenadeLauncher);
export const battleSaddleAlienGun = createBattleSaddleGun(n('alien-gun'), entities.alienGun, inv.invAlienGun);
export const battleSaddleAssaultRifleZebra1 = createBattleSaddleGun(n('assault-rifle-zebra1'), entities.assaultRifleZebra1, inv.invAssaultRifleZebra1);

// row 3
export const battleSaddleAssaultRifleZebra2 = createBattleSaddleGun(n('assault-rifle-zebra2'), entities.assaultRifleZebra2, inv.invAssaultRifleZebra2);
export const battleSaddleRifle3 = createBattleSaddleGun(n('rifle3'), entities.rifle3, inv.invRifle3);
export const battleSaddleAssaultRifle2 = createBattleSaddleGun(n('assault-rifle2'), entities.assaultRifle2, inv.invAssaultRifle2);
export const battleSaddleShotGun1 = createBattleSaddleGun(n('shot-gun2'), entities.shotgun1, inv.invShotGun1);
export const battleSaddleThompson = createBattleSaddleGun(n('thompson'), entities.thompson, inv.invThompson);
export const battleSaddleInfiltrator = createBattleSaddleGun(n('infiltrator'), entities.infiltrator, inv.invInfiltrator);
export const battleSaddleGauss = createBattleSaddleGun(n('gauss3'), entities.gauss3, inv.invGauss3);
export const battleSaddleLaser1 = createBattleSaddleGun(n('laser1'), entities.laser1, inv.invLaser1);
export const battleSaddleShotGun2 = createBattleSaddleGun(n('shotgun1'), entities.shotgun2, inv.invShotGun2);

// row 4
export const battleSaddleAntimaterielSniperRifle = createBattleSaddleGun(n('antimateriel-sniper-rifle'), entities.antimaterielSniperRifle, inv.invAntimaterielSniperRifle);
export const battleSaddleRifle4 = createBattleSaddleGun(n('rifle4'), entities.rifle4, inv.invRifle4);
export const battleSaddleRifle5 = createBattleSaddleGun(n('rifle5'), entities.rifle5, inv.invRifle5);
export const battleSaddleSniper2 = createBattleSaddleGun(n('sniper2'), entities.sniper2, inv.invSniper2);
export const battleSaddlePpsh = createBattleSaddleGun(n('ppsh'), entities.sniper2, inv.invPpsh);
export const battleSaddleRifle6 = createBattleSaddleGun(n('rifle6'), entities.rifle6, inv.invRifle6);
export const battleSaddleShotGun3 = createBattleSaddleGun(n('shotgun3'), entities.shotgun3, inv.invShotGun3);
export const battleSaddleBozar = createBattleSaddleGun(n('bozar'), entities.bozar, inv.invBozar);
export const battleSaddleScrap1 = createBattleSaddleGun(n('scrap1'), entities.scrap1, inv.invScrap);

// for 5
export const battleSaddleRifle7 = createBattleSaddleGun(n('rifle7'), entities.rifle7, inv.invRifle7);
export const battleSaddleMachineGun2 = createBattleSaddleGun(n('machineGun2'), entities.machineGun2, inv.invMachineGun2);
export const battleSaddlePaciencia = createBattleSaddleGun(n('paciencia'), entities.paciencia, inv.invPaciencia);


// new ones?
export const battleSaddleStoner = createBattleSaddleGun(n('stoner'), entities.stoner, inv.invStoner);
export const battleSaddleMcclean = createBattleSaddleGun(n('mcclean'), entities.mcclean, inv.invMcclean);
export const battleSaddleStemple = createBattleSaddleGun(n('stemple'), entities.stemple, inv.invStemple);


// export const battleSaddleMiniGun = createBattleSaddleGun(n('minigun'), entities.miniGun);
// export const battleSaddleMiniGunSpinning = createBattleSaddleGun(n('minigunSpinning'), entities.miniGunSpinning);


export function createBattleSaddleGun(name: string, entity: CreateEntityMethod, invItem?: CreateInventoryItem<WeaponData>): BattleSaddleGun {
	const type = battleSaddleWeapons.length;
	const weapon: BattleSaddleGun =  {
		name,
		entity,
		type,
		invItem
	};
	if (invItem) {
		if (invGunMap.has(invItem.id)) {
			throw new Error(`Weapon under name ${name} is trying to reference already referenced inventory item!`);
		}
		invGunMap.set(invItem.id, weapon);
	}
	if (name) {
		if (gunNameMap.has(name)) {
			throw new Error(`Weapon under name ${name} already registered!`);
		}
		gunNameMap.set(name, weapon);
	}

	battleSaddleWeapons.push(weapon);
	return weapon;
}

export function getBattleSaddleFromType(type: number) {
	return battleSaddleWeapons[type];
}
export function getBattleSaddleFromName(name: string) {
	return gunNameMap.get(name);
}
export function getBattleSaddleInvItem(type: number) {
	return battleSaddleWeapons[type] && battleSaddleWeapons[type].invItem;
}
export function getBattleSaddleEntity(type: number) {
	return battleSaddleWeapons[type].entity;
}
export function getBattleSaddleFromInvId(invId: string) {
	return invGunMap.get(invId);
}
