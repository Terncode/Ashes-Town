import * as inv from './inventory';
import * as entities from './entities';
import { n } from './entities';
import { BattleSaddleGun, CreateEntityMethod, CreateInventoryItem, WeaponData } from './interfaces';
const battleSaddleWeapons: BattleSaddleGun[] = [undefined as any];

const gunNameMap = new Map<string, BattleSaddleGun>();
const invGunMap = new Map<string, BattleSaddleGun>();

// row 1
export const battleSaddleAssaultRifle = createBattleSaddleGun(n('riflefal'), entities.bsRifleFal, inv.invRifleFal);
export const battleSaddleIF9 = createBattleSaddleGun(n('if9'), entities.bsIF9, inv.invIf9);
export const battleSaddleRifle1 = createBattleSaddleGun(n('rifle1'), entities.bsRifle1, inv.invRifle1);
export const battleSaddleRifle2 = createBattleSaddleGun(n('rifle2'), entities.bsRifle2, inv.invRifle2);
export const battleSaddleSniper1 = createBattleSaddleGun(n('sniper1'), entities.bsSniper1, inv.invSniper1);
export const battleSaddleGauss1 = createBattleSaddleGun(n('gauss1'), entities.bsGauss1, inv.invGauss1);
export const battleSaddleMachineGun1 = createBattleSaddleGun(n('machine-gun1'), entities.bsMachineGun1, inv.invMachineGun);
export const battleSaddleMiniGun = createBattleSaddleGun(n('mini-gun'), entities.bsMiniGun, inv.invMiniGun);
export const battleSaddleMissileLauncher = createBattleSaddleGun(n('missile-launcher'), entities.bsMissileLauncher, inv.invMissileLuncher);

// row 2
//export const battleSaddle = createBattleSaddleGun(n(''), entities., inv.); // missing flame
//export const battleSaddle = createBattleSaddleGun(n(''), entities., inv.); // missing flame big
export const battleSaddleIncinirator1 = createBattleSaddleGun(n('incinirator1'), entities.bsIncinirator1, inv.invIncinirator1);
export const battleSaddlePlasmagun1 = createBattleSaddleGun(n('plasmagun1'), entities.bsPlasma1, inv.invPlasmaGun1);
export const battleSaddleGauss2 = createBattleSaddleGun(n('gauss2'), entities.bsGauss2, inv.invGauss2);
export const battleSaddleAssaultRifle1 = createBattleSaddleGun(n('assault-rifle1'), entities.bsAssaultRifle1, inv.invAssaultRifle1);
export const battleSaddleGrenadeLauncher = createBattleSaddleGun(n('grenade-launcher'), entities.bsGrenadeLauncher1, inv.invGrenadeLauncher);
export const battleSaddleAlienGun = createBattleSaddleGun(n('alien-gun'), entities.bsAlien, inv.invAlienGun);
export const battleSaddleAssaultRifleZebra1 = createBattleSaddleGun(n('assault-rifle-zebra1'), entities.bsAssaultRifleZebra1, inv.invAssaultRifleZebra1);

// row 3
export const battleSaddleAssaultRifleZebra2 = createBattleSaddleGun(n('assault-rifle-zebra2'), entities.bsAssaultRifleZebra2, inv.invAssaultRifleZebra2);
export const battleSaddleRifle3 = createBattleSaddleGun(n('rifle3'), entities.bsRifle3, inv.invRifle3);
export const battleSaddleAssaultRifle2 = createBattleSaddleGun(n('assault-rifle2'), entities.bsAssaultRifle2, inv.invAssaultRifle2);
export const battleSaddleShotGun1 = createBattleSaddleGun(n('shot-gun2'), entities.bsShotgun1, inv.invShotGun1);
export const battleSaddleThompson = createBattleSaddleGun(n('thompson'), entities.bsThompson, inv.invThompson);
export const battleSaddleInfiltrator = createBattleSaddleGun(n('infiltrator'), entities.bsInfiltrator, inv.invInfiltrator);
export const battleSaddleGauss = createBattleSaddleGun(n('gauss3'), entities.bsGauss3, inv.invGauss3);
export const battleSaddleLaser1 = createBattleSaddleGun(n('laser1'), entities.bsLaser1, inv.invLaser1);
export const battleSaddleShotGun2 = createBattleSaddleGun(n('shotgun1'), entities.bsShotgun2, inv.invShotGun2);

// row 4
export const battleSaddleAntimaterielSniperRifle = createBattleSaddleGun(n('antimateriel-sniper-rifle'), entities.bsAntimaterielSniperRifle, inv.invAntimaterielSniperRifle);
export const battleSaddleRifle4 = createBattleSaddleGun(n('rifle4'), entities.bsRifle4, inv.invRifle4);
export const battleSaddleRifle5 = createBattleSaddleGun(n('rifle5'), entities.bsRifle5, inv.invRifle5);
export const battleSaddleSniper2 = createBattleSaddleGun(n('sniper2'), entities.bsSniper2, inv.invSniper2);
export const battleSaddlePpsh = createBattleSaddleGun(n('ppsh'), entities.bsSniper2, inv.invPpsh);
export const battleSaddleRifle6 = createBattleSaddleGun(n('rifle6'), entities.bsRifle6, inv.invRifle6);
export const battleSaddleShotGun3 = createBattleSaddleGun(n('shotgun3'), entities.bsShotgun3, inv.invShotGun3);
export const battleSaddleBozar = createBattleSaddleGun(n('bozar'), entities.bsBozar, inv.invBozar);
export const battleSaddleScrap1 = createBattleSaddleGun(n('scrap1'), entities.bsScrap1, inv.invScrap);

// for 5
export const battleSaddleRifle7 = createBattleSaddleGun(n('rifle7'), entities.bsRifle7, inv.invRifle7);
export const battleSaddleMachineGun2 = createBattleSaddleGun(n('machineGun2'), entities.bsMachineGun2, inv.invMachineGun2);
export const battleSaddlePaciencia = createBattleSaddleGun(n('paciencia'), entities.bsPaciencia, inv.invPaciencia);

//new
export const battleSaddleScavvy = createBattleSaddleGun(n('scavvy'), entities.bsScavvy, inv.invScavvy);
export const battleSaddleVdokh = createBattleSaddleGun(n('vdokh'), entities.bsVdokh, inv.invVdokh);
export const battleSaddleWonderthunder = createBattleSaddleGun(n('wonderthunder'), entities.bsWonderthunder, inv.invWonderthunder);
export const battleSaddleZdrada = createBattleSaddleGun(n('zdrada'), entities.bsZdrada, inv.invZdrada);
export const battleSaddleKrylorez = createBattleSaddleGun(n('krylorez'), entities.bsKrylorez, inv.invKrylorez);
export const battleSaddleCheeselegs = createBattleSaddleGun(n('cheeselegs'), entities.bsCheeselegs, inv.invCheeselegs);

// new ones?
export const battleSaddleMcclean = createBattleSaddleGun(n('mcclean'), entities.bsMcclean, inv.invMcclean);



// export const battleSaddleMiniGun = createBattleSaddleGun(n('minigun'), entities.bsMiniGun);
// export const battleSaddleMiniGunSpinning = createBattleSaddleGun(n('minigunSpinning'), entities.bsMiniGunSpinning);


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
