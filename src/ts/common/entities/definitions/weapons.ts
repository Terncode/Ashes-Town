import { mixPickable, mixLightSprite, mixLight, mixAnimation, mixOrder } from '../mixins';
import { collectable, n, doodad, registerMix, addLongHoldItem } from '../register';
import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { statY } from '../quickMix';

//guns
export const pistol9mm = collectable(n('pistol9mm'),
	sprites.weprang_9mm, 0, mixPickable(26, 42));
export const smg9mm = collectable(n('smg9mm'),
	sprites.weprang_9mmsmg, 0, mixPickable(25, 44));
export const smg10mm = collectable(n('smg10mm'),
	sprites.weprang_10mmsmg, 0, mixPickable(25, 45));
export const magnum44 = collectable(n('magnum44'),
	sprites.weprang_44magnum, 0, mixPickable(24, 42));
export const mmpistol127 = collectable(n('mmpistol127'),
	sprites.weprang_127mm, 0, mixPickable(25, 44));
export const diypistol = collectable(n('diypistol'),
	sprites.weprang_diygun, 0, mixPickable(25, 44));
export const diyrevolver = collectable(n('diyrevolver'),
	sprites.weprang_diyrevolver, 0, mixPickable(25, 42));
export const laserpistol = collectable(n('laserpistol'),
	sprites.weprang_laser, 0, mixPickable(25, 44));
export const plasmapistol = collectable(n('plasmapistol'),
	sprites.weprang_plasma, 0, mixPickable(24, 42),
	mixLightSprite(sprites.light_plasmagun, 0x5cb14820, 9, 6));
export const pistol10mm = collectable(n('pistol10mm'),
	sprites.weprang_10mm, 0, mixPickable(26, 44));
export const flaregun = collectable(n('flaregun'),
	sprites.weprang_flaregun, 0, mixPickable(26, 42));
export const diyscrap = collectable(n('diyscrap'),
	sprites.weprang_scrap, 0, mixPickable(24, 45));
//rare unused weapons
export const alienBlaster = collectable(n('alien-blaster'),
	sprites.weprang_alienblaster, 0, mixPickable(17, 44));
export const enegryRifle = collectable(n('energy-rifle'),
	sprites.weprang_energyrifle, 0, mixPickable(18, 44));
//Explosive weapons
export const molotov = doodad(n('molotov'),
	sprites.wepexp_molotov, 5, 2, 0, mixPickable(22, 43));
export const grenade = doodad(n('grenade2'),
	sprites.wepexp_grenade2, 3, 3, 0, mixPickable(24, 41));
export const dynamite = doodad(n('dynamite'),
	sprites.wepexp_dynamite, 9, 2, 0, mixPickable(30, 41));
//Melee Weapons
export const baseballbat = doodad(n('baseballbat'),
	sprites.wepmel$blunt_baseballbat, 9, 2, 0, mixPickable(23, 42));
export const baton = collectable(n('baton'),
	sprites.wepmel$blunt_baton, 0, mixPickable(25, 46));
export const combatKnife = doodad(n('combat-knife'),
	sprites.wepmel$sharp_combat_knife, 9, 2, 0, mixPickable(27, 42));
export const combatKnifeBlood = doodad(n('combat-knife-blood'),
	sprites.wepmel$sharp_combatknifeblood, 9, 2, 0, mixPickable(27, 42));
export const katana = doodad(n('katana'),
	sprites.wepmel$sharp_katana, 17, 3, 0, mixPickable(20, 40));
export const knife = doodad(n('knife'),
	sprites.wepmel$sharp_knife, 9, 2, 0, mixPickable(24, 43));
export const knifeSpear = doodad(n('knife-spear'),
	sprites.wepmel$sharp_knifespear, 35, 2, 0, mixPickable(26, 42));
export const spear = collectable(n('spear'),
	sprites.wepmel$sharp_spear, 0, mixPickable(25, 44));
export const nukaSign = doodad(n('nukaSign'),
	sprites.wepmel$blunt_nukasign, 35, 16, 0,
	mixPickable(25, 41),
	mixLightSprite(sprites.light_nukasign, 0xff401dff, 35, 16),
	mixLight(0x981c1cfa, 27, -1, 130, 150));
export const sparkleSign = doodad(n('sparkleSign'), sprites.wepmel$blunt_sparklesign, 35, 16, 0,
	mixPickable(25, 41),
	mixLightSprite(sprites.light_sparklesign, 0x8d2fadff, 35, 16),
	mixLight(0xa65b98ff, 27, -1, 100, 120));
export const stopsign = doodad(n('stopsign'),
	sprites.wepmel$blunt_stopsign, 36, 11, 0, mixPickable(17, 43));
export const razor = doodad(n('razor'),
	sprites.wepmel$sharp_razor, 10, 0, 0, mixPickable(27, 41));
export const machetev1 = doodad(n('machetev1'),
	sprites.wepmel$sharp_machetev1, 13, 1, 0, mixPickable(23, 42));
export const machetev2 = doodad(n('machetev2'),
	sprites.wepmel$sharp_machetev2, 13, 1, 0, mixPickable(24, 42));
export const fireaxe = doodad(n('fireaxe'),
	sprites.wepmel$sharp_fireaxe, 16, 7, 0, mixPickable(30, 41));
export const baseballbat1 = doodad(n('baseballbat1'),
	sprites.wepmel$blunt_baseballbat1, 0, 0, 0, mixPickable(8, 39));
export const baseballbat2 = doodad(n('baseballbat2'),
	sprites.wepmel$blunt_baseballbat2, 0, 0, 0, mixPickable(8, 38));
export const board1 = doodad(n('board1'),
	sprites.wepmel$blunt_board1, 0, 0, 0, mixPickable(12, 40));
export const board2 = doodad(n('board2'),
	sprites.wepmel$blunt_board2, 0, 0, 0, mixPickable(12, 38));
export const cleaver = doodad(n('cleaver'),
	sprites.wepmel$sharp_cleaver, 0, 0, 0, mixPickable(17, 40));
export const golfclub = doodad(n('golfclub'),
	sprites.wepmel$blunt_golfclub, 0, 0, 0, mixPickable(10, 38));
export const hatchet1 = doodad(n('hatchet1'),
	sprites.wepmel$sharp_hatchet1, 0, 0, 0, mixPickable(19, 41));
export const hatchet2 = doodad(n('hatchet2'),
	sprites.wepmel$sharp_hatchet2, 0, 0, 0, mixPickable(19, 41));
export const hockeystick = doodad(n('hockeystick'),
	sprites.wepmel$blunt_hockeystick, 0, 0, 0, mixPickable(9, 36));
export const sledgehammer = doodad(n('sledgehammer'),
	sprites.wepmel$blunt_sledgehammer, 0, 0, 0, mixPickable(14, 36));

export const ripper = registerMix(n('ripper'),
	mixAnimation(sprites.wepmel_ripper, 24, 0, 0), mixPickable(9, 38));

const electroProdFrames = [
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
	15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26,
	27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40
];

export const electroProd = registerMix(n('electroProd'),
	mixAnimation(sprites.wepmel_electroprod, 24, 13, 2,
		{ animations: [electroProdFrames], lightSprite: sprites.light_electroprod }),
	mixLight(0x0d334aff, 6, -1, 100, 50),
	mixPickable(25, 40));
export const scythe = doodad(n('scythe'),
	sprites.wepmel$sharp_scythe, 19, 18, 0, mixPickable(23, 58));
export const scytheProp = doodad(n('scytheProp'),
	sprites.wepmel$decorations_scytheProp, 10, 38, 0);
export const scytheProp2 = doodad(n('scytheProp2'),
	sprites.wepmel$decorations_scytheProp2, 22, 30, 0, mixOrder(2));


export const wpnMeleeUniqueKrivbekhavi = doodad(n('wpn_melee_unique_krivbekhavi'),
	sprites.wepmel$sharp_grippa_looted, 9, 2, 0,
	mixPickable(27, 42),  mixLightSprite(sprites.light_grippa_looted, 0x3cfe43ff, 9, 2));
export const wpnMeleeUniqueXmasTree = doodad(n('wpn_melee_unique_xmas_tree'),
	sprites.xmasTreeTiny_weapon, 0, 0, 0, mixPickable(-12, 32),
	mixLightSprite(sprites.light_xmasTreeTiny_weapon, 0x3cfe43ff, 0, 0),
	mixLight(0xe6d33afa, -19, -13, 130, 90));

//export const wpnNPCGrippa = doodad(n('wpn_melee_npc_grippa'),
// sprites.grippa, 17, 3, 0,
// mixPickable(35, 38), mixLightSprite(sprites.light_grippa, 0x3cfe43ff, 17, 4)); //2023
export const wpnNPCGrippa = registerMix(n('wpn_melee_npc_grippa'),
	mixPickable (18, 6), mixAnimation(sprites.grippa2024, 10, 0, 0,
	 { lightSprite: sprites.grippa2024_light }), mixLight(0x560000ff, -17, -35, 100, 75)); //2024
export const wpnNPCGhoulbite = registerMix(n('wpn_melee_npc_ghoulbite'));
export const wpnNPCBite = registerMix(n('wpn_melee_npc_bite'));
export const wpnNPCXmasTree = doodad(n('wpn_melee_npc_xmas_tree'),
	sprites.xmasTreeTiny_weapon, 0, 0, 0,
	mixPickable(-12, 32),
	mixLightSprite(sprites.light_xmasTreeTiny_weapon, 0x3cfe43ff, 0, 0),
	mixLight(0xe6d33afa, -19, -13, 130, 90));
export const wpnNPCXmasTreeBig = doodad(n('wpn_melee_npc_xmas_tree_big'),
	sprites.xmasTreeTiny_weapon, 0, 0, 0, mixPickable(-12, 32),
	mixLight(0xe6d33afa, 24, 15, 320, 190));
export const wpn999 = doodad(n('wpn999'), sprites.admin_banhammer, 0, 0, 0,
	mixPickable(8, 31), mixLight(0xef0000fa, -17, -13, 100, 130));

export const xmasknifeSpear = doodad(n('xmasknifespear'),
	sprites.wepmelxmas_knifespear, 0, 0, 0, mixPickable(-9, 39),
	 mixLightSprite(sprites.light_xmas_knifespear, WHITE, 0, 0));
export const xmasstopsign = doodad(n('xmasstopsign'),
	sprites.wepmelxmas_stopsign, 0, 0, 0, mixPickable(-19, 30),
	mixLightSprite(sprites.light_xmas_stopsign, WHITE, 0, 0));

export const gunBullet = doodad(n('gunBullet'),
	sprites.weprangprojectiles_bullet, 8, 31, 0,
	mixLightSprite(sprites.light_gunBullet, 0xf3bb2bff, 0, 31), statY);
export const gunBulletLaser = doodad(n('gunBulletLaser'),
	sprites.weprangprojectiles_laser, 97, 31, 0, mixLight(0xa1051f20, 50, 30, 250, 22),
	mixLightSprite(sprites.light_gunBulletLaser, 0xff0000ff, 97, 31), statY);
export const gunBulletPlasma1 = doodad(n('gunBulletPlasma1'),
	sprites.weprangprojectiles_plasma1, 0, 33, 0, mixLight(0x5cb14820, -6, 29, 75, 55),
	mixLightSprite(sprites.light_gunBulletPlasma1, 0x54bb2dff, 0, 33), statY);
export const gunBulletPlasma2 = doodad(n('gunBulletPlasma2'),
	sprites.weprangprojectiles_plasma2, 0, 33, 0, mixLight(0x79b14820, -6, 29, 75, 55),
	mixLightSprite(sprites.light_gunBulletPlasma2, 0x54bb2dff, 0, 33), statY);
export const gunBulletPlasma3 = doodad(n('gunBulletPlasma3'),
	sprites.weprangprojectiles_plasma3, 0, 33, 0, mixLight(0x48b16b20, -6, 29, 75, 55),
	mixLightSprite(sprites.light_gunBulletPlasma3, 0x54bb2dff, 0, 33), statY);
export const gunCase = registerMix(n('gunCase'),
	mixAnimation(sprites.guns_case, 6, 2, 38, {lightSprite: sprites.light_gunCase}), mixOrder(1));


export const pistol10mmFiring = registerMix(n('pistol10mmFiring'),
	mixAnimation(sprites.guns_pistol10mmFiring, 26, 0, 0, {repeat: false}), mixPickable(19, 37)); //
export const pistol9mmFiring = registerMix(n('pistol9mmFiring'),
	mixAnimation(sprites.guns_pistol9mmFiring, 28, 0, 0, {repeat: false}), mixPickable(19, 37));
export const smg9mmFiring = registerMix(n('smg9mmFiring'),
	mixAnimation(sprites.guns_smg9mmFiring, 20, 0, 0, {repeat: false}), mixPickable(17, 37)); //
export const smg10mmFiring = registerMix(n('smg10mmFiring'),
	mixAnimation(sprites.guns_smg10mmFiring, 32, 0, 0, {repeat: false}), mixPickable(17, 37));
export const magnum44Firing = registerMix(n('magnum44Firing'),
	mixAnimation(sprites.guns_magnum44Firing, 28, 0, 0, {repeat: false}), mixPickable(15, 38));//
export const pistol127mmFiring = registerMix(n('pistol127mmFiring'),
	mixAnimation(sprites.guns_pistol127mmFiring, 32, 0, 0, {repeat: false}), mixPickable(17, 37));
export const diypistolFiring = registerMix(n('diypistolFiring'),
	mixAnimation(sprites.guns_diygunFiring, 32, 0, 0, {repeat: false}), mixPickable(18, 38));
export const diyrevolverFiring = registerMix(n('diyrevolverFiring'),
	mixAnimation(sprites.guns_diyrevolverFiring, 32, 0, 0, {repeat: false}), mixPickable(18, 38));
export const laserpistolFiring = registerMix(n('laserpistolFiring'),
	mixAnimation(sprites.guns_laserpistolFiring, 32, 0, 0,
		{ lightSprite: sprites.light_laserpistolFiring, repeat: false}), mixPickable(18, 37));
export const plasmapistolFiring = registerMix(n('plasmapistolFiring'),
	mixAnimation(sprites.guns_plasmapistolFiring, 30, 0, 0, {repeat: false}), mixPickable(15, 36));
export const diyscrapFiring = registerMix(n('diyscrapFiring'),
	mixAnimation(sprites.guns_scrapFiring, 32, 0, 0, {repeat: false}), mixPickable(15, 37));

export const unnamedgun1 = collectable(n('unnamedgun1'),
	sprites.weprang_unnamedgun, 0, mixPickable(25, 45));
export const unnamedgun2 = collectable(n('unnamedgun2'),
	sprites.weprang_unnamedgun2, 0, mixPickable(26, 46));
export const unnamedgun3 = collectable(n('unnamedgun3'),
	sprites.weprang_unnamedgun3, 0, mixPickable(26, 42));
export const unnamedgun1Firing = registerMix(n('unnamedgun1Firing'),
	mixAnimation(sprites.guns_unnamedgunFiring, 24, 0, 0, {repeat: false}), mixPickable(18, 36));
export const unnamedgun3Firing = registerMix(n('unnamedgun3Firing'),
	mixAnimation(sprites.guns_unnamedgun3Firing, 24, 0, 0, {repeat: false}), mixPickable(19, 35));

//export const gunflashSmall1 = registerMix(n('gunflashSmall1'),
// mixAnimation(sprites.guns_smallguns_flash1, 32, 8, 36));
export const wpnMouthMeleeSwing1Purple = registerMix(n('wpn_mouth_meleeSwing1_purple'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x80417cff, repeat: false}),
	mixOrder(1));
export const wpnWouthMeleeSwing1Red = registerMix(n('wpn_mouth_meleeSwing1_red'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xa31f2cff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1Wood = registerMix(n('wpn_mouth_meleeSwing1_wood'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xcfac7fff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1Gray = registerMix(n('wpn_mouth_meleeSwing1_gray'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x767676ff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1Gray2 = registerMix(n('wpn_mouth_meleeSwing1_gray2'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x818277ff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1Gray3 = registerMix(n('wpn_mouth_meleeSwing1_gray3'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x3b3b3bff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1White = registerMix(n('wpn_mouth_meleeSwing1_white'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xd9d9d9ff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1Brown = registerMix(n('wpn_mouth_meleeSwing1_brown'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x624c46ff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1Blue = registerMix(n('wpn_mouth_meleeSwing1_blue'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x2e7b77ff, repeat: false}),
	mixOrder(1));
export const wpnMouthMeleeSwing1BlueLight = registerMix(n('wpn_mouth_meleeSwing1_blueLight'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40,
		{ color: 0x2e7b77ff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1));
export const wpnMouthMeleeSwing1GreenLight = registerMix(n('wpn_mouth_meleeSwing1_greenLight'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40,
		{ color: 0x86c586ff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1));
export const wpnMouthMeleeSwing1RedLight= registerMix(n('wpn_mouth_meleeSwing1_redLight'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40,
		{ color: 0xa31f2cff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1));
export const wpnMouthMeleeSwing1PurpleLight = registerMix(n('wpn_mouth_meleeSwing1_purpleLight'),
	mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40,
		{ color: 0x80417cff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1));
export const wpnMouthMeleeGhoulBite = registerMix(n('wpn_mouth_meleeGhoulBite'),
	mixAnimation(sprites.weapons_melee_ghoulbite, 24, 11, 40, {repeat: false}), mixOrder(1));
export const wpnMouthMeleeBite = registerMix(n('wpn_mouth_meleeBite'),
	mixAnimation(sprites.weapons_melee_bite, 24, 11, 40, {repeat: false}), mixOrder(1));

const gunshotBigLight = mixLight(0xf28a29ff, 7, 30, 130, 70);
const gunshotMediumLight = mixLight(0xf28a29ff, 6, 30, 85, 50);
const gunshotSmallLight = mixLight(0xf28a29ff, 5, 30, 65, 40);
export const gunShotBig1 = registerMix(n('gunShotBig1'),
	mixAnimation(sprites.gunshots_big1, 14, 17, 36,
		{ lightSprite: sprites.light_gunShot_big1, repeat: false}), gunshotBigLight);
export const gunShotBig2 = registerMix(n('gunShotBig2'),
	mixAnimation(sprites.gunshots_big2, 14, 19, 34,
		{ lightSprite: sprites.light_gunShot_big2, repeat: false}), gunshotBigLight);
export const gunShotMedium1 = registerMix(n('gunShotMedium1'),
	mixAnimation(sprites.gunshots_medium1, 18, 12, 33,
		{ lightSprite: sprites.light_gunShot_medium1, repeat: false}), gunshotBigLight);
export const gunShotMedium2 = registerMix(n('gunShotMedium2'),
	mixAnimation(sprites.gunshots_medium2, 18, 17, 33,
		{ lightSprite: sprites.light_gunShot_medium2, repeat: false}), gunshotMediumLight);
export const gunShotSmall1 = registerMix(n('gunShotSmall1'),
	mixAnimation(sprites.gunshots_small1, 16, 10, 32,
		{ lightSprite: sprites.light_gunShot_small1, repeat: false}), gunshotSmallLight);
export const gunShotSmall2 = registerMix(n('gunShotSmall2'),
	mixAnimation(sprites.gunshots_small2, 16, 11, 32,
		{ lightSprite: sprites.light_gunShot_small2, repeat: false}), gunshotSmallLight);

// Firearm bullets
export const wpn_bullet_bullet5 = doodad(n('wpn_bullet_bullet5'),
	sprites.weprangprojectiles_bullet5, 0, 31, 0,
	mixLightSprite(sprites.light_gunBullet, 0xf3bb2bff, 0, 31), statY, mixOrder(1));
export const wpn_bullet_Laser = doodad(n('wpn_bullet_Laser'),
	sprites.weprangprojectiles_laser3, 97, 31, 0,
	mixLight(0xa1051f20, 50, 31, 250, 22),
	mixLightSprite(sprites.light_gunBulletLaser, 0xff0000ff, 97, 31), statY);
export const wpn_bullet_Plasma1 = doodad(n('wpn_bullet_Plasma1'),
	sprites.weprangprojectiles_plasma1, 0, 33, 0, mixLight(0x5cb14820, -6, 29, 75, 55),
	mixLightSprite(sprites.light_gunBulletPlasma1, 0x54bb2dff, 0, 33), statY);
export const wpn_bullet_Plasma2 = doodad(n('wpn_bullet_Plasma2'),
	sprites.weprangprojectiles_plasma2, 0, 33, 0, mixLight(0x79b14820, -6, 29, 75, 55),
	mixLightSprite(sprites.light_gunBulletPlasma2, 0x54bb2dff, 0, 33), statY);
export const wpn_bullet_Plasma3 = doodad(n('wpn_bullet_Plasma3'),
	sprites.weprangprojectiles_plasma3, 0, 33, 0, mixLight(0x48b16b20, -6, 29, 75, 55),
	mixLightSprite(sprites.light_gunBulletPlasma3, 0x54bb2dff, 0, 33), statY);

// Firearm casing
export const wpn_effect_caseAnim = registerMix(n('wpn_effect_caseAnim'),
	mixAnimation(sprites.casetest, 6, 2, 55, { lightSprite: sprites.light_gunCase }), mixOrder(1));

// Firearm muzzle flashes
const animshotLight = mixLight(0xf28a29ff, 10, 30, 130, 70);
export const wpn_effect_animshot1 = registerMix(n('wpn_effect_animshot1'),
	mixAnimation(sprites.guns_animshot1, 10, 19, 34, { lightSprite: sprites.light_animshot1, repeat: false }), animshotLight);
export const wpn_effect_animshot2 = registerMix(n('wpn_effect_animshot2'),
	mixAnimation(sprites.guns_animshot2, 10, 19, 34, { lightSprite: sprites.light_animshot2, repeat: false }), animshotLight);
export const wpn_effect_animshot3 = registerMix(n('wpn_effect_animshot3'),
	mixAnimation(sprites.guns_animshot3, 22, 16, 39, { lightSprite: sprites.light_animshot3, repeat: false }), animshotLight);

// Mouth guns
export const wpn_mouth_Klykys = collectable(n('wpn_mouth_Klykys'),
	sprites.weaponsNewMouth_b_klykys, 0, mixPickable(24, 46));

// Battle saddle guns
export const wpn_batsad_RifleFal = doodad(n('wpn_batsad_RifleFal'), sprites.weapons_riflefal, 0, 0, 0, mixPickable(20, 46));
export const wpn_batsad_IF9 = doodad(n('wpn_batsad_IF9'), sprites.weapons_if9, 0, 0, 0, mixPickable(22, 48));
export const wpn_batsad_Rifle1 = doodad(n('wpn_batsad_Rifle1'), sprites.weapons_rifle1, 0, 0, 0, mixPickable(22, 46));
export const wpn_batsad_Rifle2 = doodad(n('wpn_batsad_Rifle2'), sprites.weapons_rifle2, 0, 0, 0, mixPickable(22, 46));
export const wpn_batsad_Sniper1 = doodad(n('wpn_batsad_Sniper1'), sprites.weapons_sniper1, 0, 0, 0, mixPickable(21, 44));
export const wpn_batsad_Gauss1 = doodad(n('wpn_batsad_Gauss1'), sprites.weapons_gauss1, 0, 0, 0, mixPickable(17, 45));
export const wpn_batsad_MachineGun1 = doodad(n('wpn_batsad_MachineGun1'), sprites.weapons_machinegun1, 0, 0, 0, mixPickable(20, 43));
export const wpn_batsad_MiniGun = doodad(n('wpn_batsad_MiniGun'), sprites.weapons_mini_gun, 0, 0, 0, mixPickable(15, 48));
export const wpn_batsad_MissileLauncher = doodad(n('wpn_batsad_MissileLauncher'), sprites.weapons_missilelauncher1, 0, 0, 0, mixPickable(30, 45));
export const wpn_batsad_Incinirator1 = doodad(n('wpn_batsad_Incinirator1'), sprites.weapons_incinirator1, 0, 0, 0, mixPickable(21, 46));
export const wpn_batsad_Plasma1 = doodad(n('wpn_batsad_Plasma1'), sprites.weapons_plasmagun1, 0, 0, 0, mixPickable(24, 46));
export const wpn_batsad_Gauss2 = doodad(n('wpn_batsad_Gauss2'), sprites.weapons_gauss2, 0, 0, 0, mixPickable(17, 42));
export const wpn_batsad_AssaultRifle1 = doodad(n('wpn_batsad_AssaultRifle1'), sprites.weapons_assaultrifle1, 0, 0, 0, mixPickable(21, 45));
export const wpn_batsad_GrenadeLauncher1 = doodad(n('wpn_batsad_GrenadeLauncher1'), sprites.weapons_grenadelauncher, 0, 0, 0, mixPickable(22, 43));
export const wpn_batsad_Alien = doodad(n('wpn_batsad_Alien'), sprites.weapons_aliengun1, 0, 0, 0, mixPickable(22, 43));
export const wpn_batsad_AssaultRifleZebra1 = doodad(n('wpn_batsad_AssaultRifleZebra1'), sprites.weapons_assaultriflezebra1, 0, 0, 0, mixPickable(18, 43));
export const wpn_batsad_AssaultRifleZebra2 = doodad(n('wpn_batsad_AssaultRifleZebra2'), sprites.weapons_assaultriflezebra2, 0, 0, 0, mixPickable(13, 43));
export const wpn_batsad_Rifle3 = doodad(n('wpn_batsad_Rifle3'), sprites.weapons_rifle3, 0, 0, 0, mixPickable(20, 45));
export const wpn_batsad_AssaultRifle2 = doodad(n('wpn_batsad_AssaultRifle2'), sprites.weapons_assaultrifle2, 0, 0, 0, mixPickable(16, 46));
export const wpn_batsad_Shotgun1 = doodad(n('wpn_batsad_Shotgun1'), sprites.weapons_shotgun1, 0, 0, 0, mixPickable(19, 47));
export const wpn_batsad_Thompson = doodad(n('wpn_batsad_Thompson'), sprites.weapons_thompson, 0, 0, 0, mixPickable(25, 45));
export const wpn_batsad_Infiltrator = doodad(n('wpn_batsad_Infiltrator'), sprites.weapons_infiltrator, 0, 0, 0, mixPickable(18, 43));
export const wpn_batsad_Gauss3 = doodad(n('wpn_batsad_Gauss3'), sprites.weapons_gauss3, 0, 0, 0, mixPickable(10, 44));
export const wpn_batsad_Laser1 = doodad(n('wpn_batsad_Laser1'), sprites.weapons_laser1, 0, 0, 0, mixPickable(26, 45));
export const wpn_batsad_Shotgun2 = doodad(n('wpn_batsad_Shotgun2'), sprites.weapons_shotgun2, 0, 0, 0, mixPickable(19, 45));
export const wpn_batsad_AntimaterielSniperRifle = doodad(n('wpn_batsad_AntimaterielSniperRifle'), sprites.weapons_antimaterielsniperrifle, 0, 0, 0, mixPickable(10, 43));
export const wpn_batsad_Rifle4 = doodad(n('wpn_batsad_Rifle4'), sprites.weapons_rifle4, 0, 0, 0, mixPickable(14, 47));
export const wpn_batsad_Rifle5 = doodad(n('wpn_batsad_Rifle5'), sprites.weapons_rifle5, 0, 0, 0, mixPickable(19, 47));
export const wpn_batsad_Sniper2 = doodad(n('wpn_batsad_Sniper2'), sprites.weapons_sniper2, 0, 0, 0, mixPickable(24, 44));
export const wpn_batsad_Rifle6 = doodad(n('wpn_batsad_Rifle6'), sprites.weapons_rifle6, 0, 0, 0, mixPickable(21, 46));
export const wpn_batsad_Shotgun3 = doodad(n('wpn_batsad_Shotgun3'), sprites.weapons_shotgun3, 0, 0, 0, mixPickable(18, 48));
export const wpn_batsad_Bozar = doodad(n('wpn_batsad_Bozar'), sprites.weapons_bozar, 0, 0, 0, mixPickable(18, 43));
export const wpn_batsad_Scrap1 = doodad(n('wpn_batsad_Scrap1'), sprites.weapons_scrap1, 0, 0, 0, mixPickable(20, 47));
export const wpn_batsad_Rifle7 = doodad(n('wpn_batsad_Rifle7'), sprites.weapons_rifle7, 0, 0, 0, mixPickable(21, 47));
export const wpn_batsad_MachineGun2 = doodad(n('wpn_batsad_MachineGun2'), sprites.weapons_machinegun2, 0, 0, 0, mixPickable(17, 45));
export const wpn_batsad_Paciencia = doodad(n('wpn_batsad_Paciencia'), sprites.weapons_paciencia, 0, 0, 0, mixPickable(17, 46));
export const wpn_batsad_Scavvy = doodad(n('wpn_batsad_Scavvy'), sprites.weaponsNew_no_scavvy, 0, 0, 0, mixPickable(20, 45));
export const wpn_batsad_Vdokh = doodad(n('wpn_batsad_Vdokh'), sprites.weaponsNew_z_vdokh, 0, 0, 0, mixPickable(16, 43));
export const wpn_batsad_Wonderthunder = doodad(n('wpn_batsad_Wonderthunder'), sprites.weaponsNew_p_wonderthunder, 0, 0, 0, mixPickable(21, 45));
export const wpn_batsad_Zdrada = doodad(n('wpn_batsad_Zdrada'), sprites.weaponsNew_z_zdrada, 0, 0, 0, mixPickable(17, 46));
export const wpn_batsad_Krylorez = doodad(n('wpn_batsad_Krylorez'), sprites.weaponsNew_z_krylorez, 0, 0, 0, mixPickable(19, 47));
export const wpn_batsad_Cheeselegs = doodad(n('wpn_batsad_Cheeselegs'), sprites.weaponsNew_g_cheeselegs, 0, 0, 0, mixPickable(22, 47));
export const wpn_batsad_Mcclean = doodad(n('wpn_batsad_Mcclean'), sprites.weaponsNew_unnamed18, 0, 0, 0, mixPickable(18, 47));


addLongHoldItem(nukaSign.type);
addLongHoldItem(knifeSpear.type);
addLongHoldItem(scythe.type);
addLongHoldItem(spear.type);
addLongHoldItem(sparkleSign.type);
addLongHoldItem(stopsign.type);
addLongHoldItem(xmasstopsign.type);
addLongHoldItem(xmasknifeSpear.type);
