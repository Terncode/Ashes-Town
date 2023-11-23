import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { EntityFlags } from '../../interfaces/interfaces';
import { repeat } from '../../utils';
import { collider, mixAnimation, mixChildrenDraw, mixColliderRect, mixColliderRounded, mixColliders, mixCover,
	mixDraw, mixDrawShadow, mixFlags, mixInteract, mixLight, mixLightSprite, mixOrder, mixWalkableRect } from '../mixins';
import { cabinetCollider, giveBook, mixNeonLight, stableDrinkFountainCollider, stableDrinkFountainInteract,
	stableWallCollider, stableWallCover, stableWallHalfCollider, stableWallHalfSingleCollider, stableWallLongCollider, stableWallLongCover, stableWallMiddleСollider, stableWallSeeThrough, stableWallTopChild, stableWallTopChildLeft, stableWallTopChildLong, stableWallTopHalfLeft1, stableWallTopHalfLeft2, stableWallTopHalfRight1, stableWallTopHalfRight2, stableWallTopSideCollider, stableWallTopSideCollider2, stableWallTopSideLongCollider, wallsideWidth } from '../quickMix';
import { decalOffset, doodad, n, registerMix } from '../register';

//stable workshop
export const deadSpritebotHeadTall = doodad(n('deadSpritebotHeadTall'), sprites.halloween2_spritebothead, 11, 67, 0, mixOrder(1));
export const deadSpritebotHeadTall2 = doodad(n('deadSpritebotHeadTall2'), sprites.halloween2_spritebothead, 11, 40, 0, mixOrder(1));
export const blowtorchTall2 = doodad(n('blowtorchTall2'), sprites.mischeld1_blowtorch, 14, 21, 0, mixOrder(1));
export const crowbarTall = doodad(n('crowbarTall'), sprites.wepmel$blunt_crowbar, 9, 16, 0, mixOrder(1));
export const board1Tall = doodad(n('board1Tall'), sprites.wepmel$blunt_board1, 10, 28, 0, mixOrder(3));
export const board1Tall2 = doodad(n('board1Tall2'), sprites.wepmel$blunt_board1, 8, 31, 0, mixOrder(2));
export const board1Tall3 = doodad(n('board1Tall3'), sprites.wepmel$blunt_board1, 6, 34, 0, mixOrder(1));
export const gunsmithRifleFlippedTall = doodad(n('gunsmithRifleFlippedTall'), sprites.gunsmith_rifleFlipped, 20, 26, 0, mixOrder(1)); //flipped vertically
export const wrenchTall = doodad(n('wrenchTall'), sprites.wepmel$blunt_wrench, 0, 8, 0, mixOrder(1));
export const screwdriverProp = doodad(n('screwdriverProp'), sprites.wepmel$decorations_screwdriverProp, 9, 0, 0, mixOrder(1));
export const screwdriverPropTall = doodad(n('screwdriverPropTall'), sprites.wepmel$decorations_screwdriverProp, 8, 15, 0, mixOrder(1));
export const baseballbat1Tall = doodad(n('baseballbat1Tall'), sprites.wepmel$blunt_baseballbat1, 12, 55, 0, mixOrder(1));
//stable kitchen
export const mreTall = doodad(n('mreTall'), sprites.food3_mreheld, 5, 37, 0, mixOrder(1));
export const drinksStellar = doodad(n('drinksStellar'), sprites.drinksTall_stellar1, 17, 67, 0, mixOrder(1));
export const drinksStellar2 = doodad(n('drinksStellar2'), sprites.drinksTall_stellar2, 17, 70, 0, mixOrder(1));
export const fruitStellar = doodad(n('fruitStellar'), sprites.foodFruit_stellar1, 19, 60, 0, mixOrder(1));

export const table1metalstableonly = doodad(n('table-1-metalstableonly'), sprites.table_1metal, 0, 25, 0, mixColliderRect(-4, -9, 37, 23));
export const table1metalstableonlyDouble = doodad(n('table1metalstableonlyDouble'), sprites.table_1metalDouble, 25, 25, 0, mixColliderRect(-29, -9, 58, 23));


//stablekitty
export const enum StableKittyAnimation {
	Still = 0,
	Idle = 1,
	Walk = 2,
	Run = 3,
}

const stableKittyStill = [0];
const stableKittyIdle = [0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0, ...repeat(40, 0)];
const stableKittyWalk = [3, 3, 4, 4, 5, 5, 6, 6, 7, 7];
const stableKittyRun = [8, 9, 10, 11];

export const stableKitty = registerMix(n('stableKitty'),
	mixAnimation(sprites.stableKitty, 14, 8, 15, {
		animations: [stableKittyStill, stableKittyIdle, stableKittyWalk, stableKittyRun],
	}),
	mixFlags(EntityFlags.Movable));

//stablekittyxmas
export const enum StableKittyXmasAnimation {
	Still = 0,
	Idle = 1,
	Walk = 2,
	Run = 3,
}

const stableKittyXmasStill = [0];
const stableKittyXmasIdle = [0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0, ...repeat(40, 0)];
const stableKittyXmasWalk = [3, 3, 4, 4, 5, 5, 6, 6, 7, 7];

export const stableKittyXmas = registerMix(n('stableKitty-xmas'),
	mixAnimation(sprites.stableKittyXmas, 14, 11, 18, {
		animations: [stableKittyXmasStill, stableKittyXmasIdle, stableKittyXmasWalk],
	}),
	mixFlags(EntityFlags.Movable));

export const stableKittyHalloween = registerMix(n('stableKittyHalloween'),
	mixAnimation(sprites.stableKittyHalloween, 14, 9, 17, {
		animations: [stableKittyXmasStill, stableKittyXmasIdle, stableKittyXmasWalk],
	}),
	mixFlags(EntityFlags.Movable));

export const stableKittyDoor1 = doodad(n('stable-wall-cat-door1'), sprites.stableExtras_kittyDoor1, 16, 25, 0,
	mixFlags(EntityFlags.StaticY));
export const stableKittyDoor2 = doodad(n('stable-wall-cat-door2'), sprites.stableExtras_kittyDoor2, 16, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(-1));

export const stabletec = doodad(n('stabletec'), sprites.stabletec, 39, 53, 0, mixOrder(1));


export const stablemedicalsofa1 = doodad(n('stable-medicalsofa1'), sprites.stableSofa_sofa1Right, -6, 19, 0, mixColliderRect(10, -4, 30, 10));

export const stablemedicalsofa2 = doodad(n('stable-medicalsofa2'), sprites.stableSofa_sofa2Right, 0, 118, 0,
	mixColliders(
		collider(10, -4, 30, 10),
		collider(0, -100, 22, 100, true, true)
	));

export const erPanel = doodad(n('erPanel'), sprites.stableEntrancePanel, 18, 44, 0,
	mixColliderRounded(-24, -13, 50, 19, 5, true));

//stable door entrance vaultdoor
export const vaultdoorInside = doodad(n('vaultdoorinside'), sprites.vaultdoor_inside, 46, 102, 0,
	mixColliderRounded(-48, 0, 96, 0, 0, true),
	mixFlags(EntityFlags.StaticY));

export const vaultdoorOutside = doodad(n('vaultdooroutside'), sprites.vaultdoor_outside, 16, 113, 0);


export const stableWallShadowSmall = doodad(n('stableWallShadowSmall'), sprites.stableExtras_wallShadowSmall, 0, -12);

export const ventFanOn = registerMix(n('vent-fan-on'),
	mixAnimation(sprites.stable_vent_fan_on, 5, 12, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const ventFanOnGarden = registerMix(n('ventFanOnGarden'),
	mixAnimation(sprites.stable_vent_fan_on, 5, 12, 96),
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const ventFanOff = doodad(n('vent-fan-off'), sprites.stableExtras_ventFanOff, 12, 65, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const benchMetal = doodad(n('metal-bench'), sprites.metal_bench1, 10, 5, 0,
	mixFlags(EntityFlags.StaticY));
export const benchMetal2 = doodad(n('benchMetal2'), sprites.metal_bench2, 34, 8, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const benchMetalLong = doodad(n('benchMetalLong'), sprites.metal_benchLong, 55, 8, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

//used to stack 3 benches on top of another
export const benchMetal2Tall1 = doodad(n('benchMetal2Tall1'), sprites.metal_bench2, 34, 15, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(2), mixColliderRect(-42, -12, 87, 27, true, false));
export const benchMetal2Tall2 = doodad(n('benchMetal2Tall2'), sprites.metal_bench2, 34, 22, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(3));

export const table3metal = doodad(n('table3metal'), sprites.table_3metal, 11, 8, 0, mixColliderRect(-17, 1, 34, 20));
export const medTable = doodad(n('medTable'), sprites.metal$stableLab_labTable, 29, 52, 0, mixColliderRect(-41, -25, 84, 30));
export const medTumba = doodad(n('medTumba'), sprites.metal$stableLab_labTumba, 13, 31, 0, mixColliderRect(-22, -22, 44, 27));
export const medTumba2 = doodad(n('medTumba2'), sprites.metal$stableLab_labTumba2, 11, 31, 0, mixColliderRect(-21, -22, 43, 27));
export const medShirma = doodad(n('medShirma'), sprites.metal$stableLab_labShirma, 37, 59, 0, mixColliderRect(-35, -6, 81, 10), mixFlags(EntityFlags.SeeThrough));

export const stableProj = doodad(n('tesstableProjectortProj'), sprites.metal$stableConference_projector, 10, 14, 0, mixOrder(1));
export const stableProjStand = doodad(n('stableProjStand'), sprites.metal$stableConference_mictumba, 21, 33, 0, mixColliderRect(-32, -19, 62, 22));
export const stableProjMic = doodad(n('stableProjMic'), sprites.misc7_radiosetMicOnly, -6, 34, 0, mixOrder(1));
export const stableProjScreen = doodad(n('stableProjScreen'), sprites.metal$stableConference_projectorscreen, 52, 72, 0, mixColliderRect(-64, -10, 129, 20));

export const stableStandCafe = doodad(n('stableStandCafe'), sprites.stands_stableCafe, 20, 27, 0, mixColliderRect(-26, -6, 48, 111));
export const stableStandCafeGlass = doodad(n('stableStandCafeGlass'), sprites.glass_cafe, 10, 8, 0, mixOrder(1));
export const stableStandWorkshop = doodad(n('stableStandWorkshop'), sprites.stands_stableWorkshop, 20, 27, 0, mixColliderRect(-26, -6, 51, 111));
export const stableStandLibrary1 = doodad(n('stableStandLibrary1'), sprites.stands_stableLibrary1, 0, 41, 0, mixColliderRect(0, -6, 27, 21));
export const stableStandLibrary2 = doodad(n('stableStandLibrary2'), sprites.stands_stableLibrary2, 0, 27, 0, mixColliderRect(-6, -6, 122, 21));
export const stableStandMedbay1 = doodad(n('stableStandMedbay1'), sprites.stands_stableMedbay1, 0, 41, 0, mixColliderRect(2, -6, 17, 21));
export const stableStandMedbay2 = doodad(n('stableStandMedbay2'), sprites.stands_stableMedbay2, 0, 27, 0, mixColliderRect(-6, -6, 88, 21));
export const stableStandMedbay3 = doodad(n('stableStandMedbay3'), sprites.stands_stableMedbay3, 15, 27, 0, mixColliderRect(-21, -6, 43, 90));
export const stableStandSecurity1 = doodad(n('stableStandSecurity1'), sprites.stands_stableSecurity1, -14, 27, 0, mixColliderRect(18, -6, 90, 21));
export const stableStandSecurity2 = doodad(n('stableStandSecurity2'), sprites.stands_stableSecurity2, 15, 27, 0, mixColliderRect(-21, -6, 43, 68));
export const stableStandSecurity3 = doodad(n('stableStandSecurity3'), sprites.stands_stableSecurity3, 15, 35, 0, mixColliderRect(-21, 4, 43, 11));
export const stableStandSchool = doodad(n('stableStandSchool'), sprites.stands_stableSchool, 0, 27, 0, mixColliderRect(2, -6, 116, 21));
export const stableStandOffice1 = doodad(n('stableStandOffice1'), sprites.stands_stableOffice1, 15, 14, 0, mixColliderRect(-21, -6, 43, 81));
export const stableStandOffice2 = doodad(n('stableStandOffice2'), sprites.stands_stableOffice2, 15, 27, 0);

//cctv
export const cctv1 = registerMix(n('cctv1'),
	mixAnimation(sprites.cctv1, 1, 0, 60, { lightSprite: sprites.cctv1_light }), mixOrder(3));

export const cctv2 = registerMix(n('cctv2'),
	mixAnimation(sprites.cctv2, 1, 0, 60, { lightSprite: sprites.cctv2_light }), mixOrder(3));

const cctvMovingFrames = [
	1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0,
	0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0,
	0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1,
	1, 2, 3, 4, 5, 6, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8,
	8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8,
	8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8,
	8, 8, 8, 8, 8, 8, 8, 6, 5, 4, 3, 2];

export const cctvMoving = registerMix(n('cctvMoving'),
	mixAnimation(sprites.cctvmoving, 10, 0, 60, {
		animations: [cctvMovingFrames],
		lightSprite: sprites.cctv_light,
	}),
	mixFlags(EntityFlags.Movable), mixOrder(3));


export const stableSofa1Left = doodad(n('stableSofa1Left'), sprites.stableSofa_sofa1Left, -6, 19, 0, mixColliderRect(10, -4, 30, 10));

export const stableSofa2Left = doodad(n('stableSofa1Lef2'), sprites.stableSofa_sofa2Left, 0, 118, 0,
	mixColliders(
		collider(10, -4, 30, 10),
		collider(0, -100, 22, 100, true, true)
	));

export const stableSofaL1 = doodad(n('stableSofaL1'), sprites.stableSofa_sofaL1, 0, 20, 0, mixColliderRect(-8, -4, 26, 25));
export const stableSofaL2 = doodad(n('stableSofaL2'), sprites.stableSofa_sofaL2, 0, 134, 0, mixColliderRect(11, -10, 159, 19));
export const stableSofaL3 = doodad(n('stableSofaL3'), sprites.stableSofa_sofaL3, 0, 18, 0, mixColliderRect(-8, -4, 46, 10));
export const stableSofaL4 = doodad(n('stableSofaL4'), sprites.stableSofa_sofaL4, -3, -8, 0, mixColliderRect(152, 2, 18, 100));

export const stableSecurityBed = doodad(n('stableSecurityBed'), sprites.stableSecurity_bed, 30, 10, 0, mixOrder(1));
export const stableSecurityBedSide1	 = doodad(n('stableSecurityBedSide1'), sprites.stableSecurity_bedside1, 34, 65 - 31, 0, mixOrder(1), mixColliderRect(-36, -22, 10, 38));
export const stableSecurityBedSide2 = doodad(n('stableSecurityBedSide2'), sprites.stableSecurity_bedside2, -30, 65 - 31, 0, mixOrder(1), mixColliderRect(27, -22, 10, 38));

const bookshelfInteract = mixInteract(3, -59, 47, 58, 2);
const bookshelfInteractSide = mixInteract(2, -73, 15, 98, 2);
const bookshelfInteractSideLong = mixInteract(2, -73, 15, 134, 2);

export const stableLibraryBookshelf = registerMix(n('stableLibraryBookshelf'), mixDraw(sprites.stableLibrary_bookshelf, 0, 74), mixColliderRect(-8, -12, 69, 19), mixLightSprite(sprites.bookshelf_light, 0xffffffff, 0, 74), mixLight(0xffffff80, -25, -25, 250, 175), mixFlags(EntityFlags.SeeThrough));
export const stableLibraryBookshelfLong = registerMix(n('stableLibraryBookshelfLong'), mixDraw(sprites.stableLibrary_bookshelfLong, 0, 74), mixColliderRect(-8, -12, 118, 19), mixLightSprite(sprites.bookshelfLong_light, 0xffffffff, 0, 74), mixLight(0xffffff80, -50, -25, 525, 175), mixFlags(EntityFlags.SeeThrough));
export const stableLibraryBookshelfSide = doodad(n('stableLibraryBookshelfSide'), sprites.stableLibrary_bookshelfSide, 9, 75, 0, mixColliderRect(-21, -4, 44, 36), mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractSide, giveBook);
export const stableLibraryBookshelfSideLong = doodad(n('stableLibraryBookshelfSideLong'), sprites.stableLibrary_bookshelfSideLong, 9, 75, 0, mixColliderRect(-21, -4, 44, 76), mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractSideLong, giveBook);
export const stableLibraryBookshelfBooks1 = doodad(n('stableLibraryBookshelfBooks1'), sprites.stableLibrary$booksBookshelf_1, -4, 58, 0,  mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook, mixOrder(1));
export const stableLibraryBookshelfBooks2 = doodad(n('stableLibraryBookshelfBooks2'), sprites.stableLibrary$booksBookshelf_2, -4, 58, 0,  mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook, mixOrder(1));
export const stableLibraryBookshelfBooks3 = doodad(n('stableLibraryBookshelfBooks3'), sprites.stableLibrary$booksBookshelf_3, -4, 58, 0,  mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook, mixOrder(1));
export const stableLibraryBookshelfBooks4 = doodad(n('stableLibraryBookshelfBooks4'), sprites.stableLibrary$booksBookshelf_4, -4, 58, 0,  mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook, mixOrder(1));
export const stableLibraryBookshelfBooks5 = doodad(n('stableLibraryBookshelfBooks5'), sprites.stableLibrary$booksBookshelf_5, -4, 58, 0,  mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook, mixOrder(1));
export const stableLibraryBookshelfBooks6 = doodad(n('stableLibraryBookshelfBooks6'), sprites.stableLibrary$booksBookshelf_6, -4, 58, 0,  mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook, mixOrder(1));

export const stableLibraryBook1 = doodad(n('stableLibraryBook1'), sprites.stableLibrary$books_book1, 0, 0, 0, mixOrder(1), mixInteract(1, 1, 13, 15, 2));
export const stableLibraryBook1Tall = doodad(n('stableLibraryBook1Tall'), sprites.stableLibrary$books_book1, 0, 6, 0, mixOrder(1), mixInteract(1, -5, 13, 15, 2));
export const stableLibraryBook2 = doodad(n('stableLibraryBook2'), sprites.stableLibrary$books_book2, 0, 0, 0, mixOrder(1), mixInteract(1, 1, 13, 15, 2));
export const stableLibraryBook2Tall = doodad(n('stableLibraryBook2Tall'), sprites.stableLibrary$books_book2, 0, 7, 0, mixOrder(1), mixInteract(1, -6, 13, 15, 2));
export const stableLibraryBookOpen1 = doodad(n('stableLibraryBookOpen1'), sprites.stableLibrary$books_bookOpen1, 0, 10, 0, mixOrder(1), mixInteract(1, -9, 11, 16, 2));
export const stableLibraryBookOpen2 = doodad(n('stableLibraryBookOpen2'), sprites.stableLibrary$books_bookOpen2, 0, 5, 0, mixOrder(1), mixInteract(1, -4, 11, 16, 2));
export const stableLibraryBookOpen3 = doodad(n('stableLibraryBookOpen3'), sprites.stableLibrary$books_bookOpen3, 0, 5, 0, mixOrder(1), mixInteract(1, -4, 24, 18, 2));
export const stableLibraryBookOpen3Tall = doodad(n('stableLibraryBookOpen3Tall'), sprites.stableLibrary$books_bookOpen3, 0, 9, 0, mixOrder(1), mixInteract(1, -8, 24, 18, 2));
export const stableLibraryBookPile1 = doodad(n('stableLibraryBookPile1'), sprites.stableLibrary$books_bookPile1, 0, 17, 0, mixOrder(1), mixInteract(1, -16, 15, 17, 2));
export const stableLibraryBookPile1Tall = doodad(n('stableLibraryBookPile1Tall'), sprites.stableLibrary$books_bookPile1, 0, 25, 0, mixOrder(1), mixInteract(1, -24, 15, 17, 2));
export const stableLibraryBookPile2 = doodad(n('stableLibraryBookPile2'), sprites.stableLibrary$books_bookPile2, 0, 24, 0, mixOrder(1), mixInteract(1, -23, 15, 17, 2));
export const stableLibraryBookPile2Tall = doodad(n('stableLibraryBookPile2Tall'), sprites.stableLibrary$books_bookPile2, 0, 33, 0, mixOrder(1), mixInteract(1, -32, 15, 17, 2));

export const stablePillar = doodad(n('stablePillar'), sprites.stableExtras_pillar, 27, 112, 0);
export const stablePillarBase = doodad(n('stablePillarBase'), sprites.stableExtras_pillarBase, 32, 3, 0, mixColliderRect(-38, 2, 75, 48, true));

export const stableStairsL = doodad(n('stableStairsL'), sprites.stairs_concreteL, 48, -1, 0);
export const stableStairsVertical1 = doodad(n('stableStairsVertical1'), sprites.stairs_concreteV1, 0, -6, 0);
export const stableStairsVertical2 = doodad(n('stableStairsVertical2'), sprites.stairs_concreteV2, -2, -6, 0);
export const stableStairsVertical3 = doodad(n('stableStairsVertical3'), sprites.stairs_concreteV3, 0, -6, 0);
export const stableStairs = doodad(n('stableStairs'), sprites.stairs_darktile, 18, -1, 0);


export const stableRailingMiddleLeftFix = doodad(n('stableRailingMiddleLeftFix'), sprites.railings_stableMiddleLeftFix, 5, 23, 0, mixOrder(1));
export const stableRailingLeft = doodad(n('stableRailingLeft'), sprites.railings_stableLeft, -8, 24, 0, mixColliderRect(14, -2, 0, 6));
export const stableRailingRight = doodad(n('stableRailingRight'), sprites.railings_stableRight, -10, 24, 0, mixColliderRect(0, -2, 16, 6));
export const stableRailingVertical = doodad(n('stableRailingVertical'), sprites.railings_stableVertical, 0, 24, 0, mixColliderRect(-10, 1, 28, 57), mixOrder(1));
export const stableRailingVerticalLeft = doodad(n('stableRailingVerticalLeft'), sprites.railings_stableVerticalLeft, 5, 21, 0, mixColliderRect(-16, 2, 28, 47));
export const stableRailingVerticalRight = doodad(n('stableRailingVerticalRight'), sprites.railings_stableVerticalRight, -3, 21, 0, mixColliderRect(-8, 2, 28, 47));
export const stableRailingOvermareLeft = doodad(n('stableRailingOvermareLeft'), sprites.railings_stableOvermareLeft, 0, 28, 0, mixColliderRect(-20, -2, 105, 12, true, true), mixOrder(1));
export const stableRailingOvermareRight = doodad(n('stableRailingOvermareRight'), sprites.railings_stableOvermareRight, 0, 28, 0, mixColliderRect(-11, -2, 105, 12, true, true), mixOrder(1));

export const stableRailingBackLeft = doodad(n('stableRailingBackLeft'), sprites.railings_stableBackLeft, 2, 23, 0,
	mixColliders(
		collider(-9, -2, 47, 6),
		collider(-9, 7, 17, 12),
	));
export const stableRailingBackLeftRight1 = doodad(n('stableRailingBackLeftRight1'), sprites.railings_stableBackLeftRight1, 0, 23, 0, mixColliderRect(-7, -2, 41, 6));
export const stableRailingBackLeft2 = doodad(n('stableRailingBackLeft2'), sprites.railings_stableBackLeft2, 4, 23, 0, mixColliderRect(-11, -2, 17, 21));
export const stableRailingBackLeft3 = doodad(n('stableRailingBackLeft3'), sprites.railings_stableBackLeft3, 4, 23, 0, mixColliderRect(-11, -2, 47, 6));
export const stableRailingBackLeft4 = doodad(n('stableRailingBackLeft4'), sprites.railings_stableBackLeft4, 2, 23, 0, mixColliderRect(-9, -2, 17, 30));
export const stableRailingBackMiddle = doodad(n('stableRailingBackMiddle'), sprites.railings_stableBackMiddle, 0, 23, 0, mixColliderRect(-7, -2, 42, 6));
export const stableRailingBackRight = doodad(n('stableRailingBackRight'), sprites.railings_stableBackRight, 0, 23, 0,
	mixColliders(
		collider(-7, -2, 47, 6),
		collider(23, 7, 17, 12),
	));
export const stableRailingBackRight2 = doodad(n('stableRailingBackRight2'), sprites.railings_stableBackRight2, 0, 23, 0, mixColliderRect(-7, -2, 17, 21));
export const stableRailingBackRight3 = doodad(n('stableRailingBackRight3'), sprites.railings_stableBackRight3, -2, 23, 0, mixColliderRect(-5, -2, 47, 6));
export const stableRailingBackRight4 = doodad(n('stableRailingBackRight4'), sprites.railings_stableBackRight4, 4, 23, 0, mixColliderRect(-9, -2, 17, 30));
export const stableRailingFrontLeft = doodad(n('stableRailingFrontLeft'), sprites.railings_stableFrontLeft, 3, 48, 0,
	mixColliderRect(-9, -26, 17, 51));
export const stableRailingFrontLeft1 = doodad(n('stableRailingFrontLeft1'), sprites.railings_stableFrontLeft1, 0, 50, 0, mixColliderRect(-7, -29, 48, 30));
export const stableRailingFrontLeft2 = doodad(n('stableRailingFrontLeft2'), sprites.railings_stableFrontLeft2, 2, 50, 0);
export const stableRailingFrontLeft3 = doodad(n('stableRailingFrontLeft3'), sprites.railings_stableFrontLeft3, -2, 50, 0, mixColliderRect(-5, -29, 46, 30));
export const stableRailingFrontLeft4 = doodad(n('stableRailingFrontLeft4'), sprites.railings_stableFrontLeft4, 2, 19, 0, mixColliderRect(-9, -2, 18, 24));
export const stableRailingFrontRight4 = doodad(n('stableRailingFrontRight4'), sprites.railings_stableFrontRight4, 4, 19, 0, mixColliderRect(-10, -2, 18, 24));
export const stableRailingFrontMiddle = doodad(n('stableRailingFrontMiddle'), sprites.railings_stableFrontMiddle, 0, 26, 0, mixColliderRect(-7, -5, 45, 30));
export const stableRailingFrontRight = doodad(n('stableRailingFrontRight'), sprites.railings_stableFrontRight, 0, 48, 0,
	mixColliderRect(23, -26, 17, 51));
export const stableRailingFrontRight1 = doodad(n('stableRailingFrontRight1'), sprites.railings_stableFrontRight1, 3, 50, 0, mixColliderRect(-10, -29, 48, 30));
export const stableRailingFrontRight2 = doodad(n('stableRailingFrontRight2'), sprites.railings_stableFrontRight2, 3, 50, 0);
export const stableRailingFrontRight3 = doodad(n('stableRailingFrontRight3'), sprites.railings_stableFrontRight3, 3, 50, 0, mixColliderRect(-10, -29, 46, 30));
export const stableRailingSideLeft = doodad(n('stableRailingSideLeft'), sprites.railings_stableSideLeft, 3, 24, 0, mixColliderRect(-9, -2, 17, 21));
export const stableRailingSideRight = doodad(n('stableRailingSideRight'), sprites.railings_stableSideRight, 2, 24, 0, mixColliderRect(-9, -2, 17, 21));
export const stableRailingFrontEntranceLeft = doodad(n('stableRailingFrontEntranceLeft'), sprites.railings_stableFrontEntranceLeft, -8, 27, 0);
export const stableRailingFrontEntranceRight = doodad(n('stableRailingFrontEntranceRight'), sprites.railings_stableFrontEntranceRight, 0, 27, 0);
export const stableRailingFrontEntranceLeft2 = doodad(n('stableRailingFrontEntranceLeft2'), sprites.railings_stableFrontLeft4, 2, 23, 0, mixColliderRect(-9, 5, 17, 14));
export const stableRailingFrontEntranceRight2 = doodad(n('stableRailingFrontEntranceRight2'), sprites.railings_stableFrontRight4, 4, 23, 0, mixColliderRect(-9, 5, 17, 14));

export const stableRailingFrontMechanicusLeft = doodad(n('stableRailingFrontMechanicusLeft'), sprites.railings_stableFrontMechanicusLeft, 0, 26, 0, mixColliderRect(-7, -5, 45 + 5, 30));
export const stableRailingFrontMechanicusLeft2 = doodad(n('stableRailingFrontMechanicusLeft2'), sprites.railings_stableFrontMechanicusLeft2, 0, 26, 0, mixColliderRect(-7 + 3, -5, 45, 30));
export const stableRailingFrontMechanicusRight = doodad(n('stableRailingFrontMechanicusRight'), sprites.railings_stableFrontMechanicusRight, 0, 26, 0, mixColliderRect(-7, -5, 45 + 5, 30));
export const stableRailingFrontMechanicusRight2 = doodad(n('stableRailingFrontMechanicusRight2'), sprites.railings_stableFrontMechanicusRight2, 0, 26, 0, mixColliderRect(-7, -5, 45, 30));

export const stableBorderVertical = doodad(n('stableBorderVertical'), sprites.stableExtras_borderVertical, 0, -9, 0);
export const stableBorderHorizontal = doodad(n('stableBorderHorizontal'), sprites.stableExtras_borderHorizontal, 0, -8, 0);
export const stableBorderZig1 = doodad(n('stableBorderZig1'), sprites.stableExtras_borderZig1, 0, -8, 0, mixOrder(1));
export const stableBorderZig2 = doodad(n('stableBorderZig2'), sprites.stableExtras_borderZig2, 0, -8, 0, mixOrder(1));
export const stableBorderCorner1 = doodad(n('stableBorderCorner1'), sprites.stableExtras_borderCorner1, 0, -8, 0);
export const stableBorderCorner2 = doodad(n('stableBorderCorner2'), sprites.stableExtras_borderCorner2, 0, -8, 0);
export const stableBorderCorner3 = doodad(n('stableBorderCorner3'), sprites.stableExtras_borderCorner3, 0, -9, 0);
export const stableBorderCorner4 = doodad(n('stableBorderCorner4'), sprites.stableExtras_borderCorner4, 0, -9, 0);
export const stableBorderCorner1B = doodad(n('stableBorderCorner1B'), sprites.stableExtras_borderCorner1B, 0, -8, 0);
export const stableBorderCorner2B = doodad(n('stableBorderCorner2B'), sprites.stableExtras_borderCorner2B, 0, -8, 0);

const stableFurDresCol1 = mixColliderRect(-24, -4, 47, 16);
const stableFurDresCol2 = mixColliderRect(-16, -4, 34, 36);
export const stableFurnitureDresserFront1 = doodad(n('stableFurnitureDresserFront1'), sprites.stableFurniture_dresserFront1, 19, 35, 0, stableFurDresCol1);
export const stableFurnitureDresserFront2 = doodad(n('stableFurnitureDresserFront2'), sprites.stableFurniture_dresserFront2, 19, 35, 0, stableFurDresCol1);
export const stableFurnitureDresserBack = doodad(n('stableFurnitureDresserBack'), sprites.stableFurniture_dresserBack, 19, 35, 0, stableFurDresCol1);
export const stableFurnitureDresserLeft1 = doodad(n('stableFurnitureDresserLeft1'), sprites.stableFurniture_dresserLeft1, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureDresserLeft2 = doodad(n('stableFurnitureDresserLeft2'), sprites.stableFurniture_dresserLeft2, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureDresserRight1 = doodad(n('stableFurnitureDresserRight1'), sprites.stableFurniture_dresserRight1, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureDresserRight2 = doodad(n('stableFurnitureDresserRight2'), sprites.stableFurniture_dresserRight2, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureCabinetMetal1 = doodad(n('stableFurnitureCabinetMetal1'), sprites.stableFurniture_cabinetMetal1, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetMetal2 = doodad(n('stableFurnitureCabinetMetal2'), sprites.stableFurniture_cabinetMetal2, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetWood1 = doodad(n('stableFurnitureCabinetWood1'), sprites.stableFurniture_cabinetWood1, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetWood2 = doodad(n('stableFurnitureCabinetWood2'), sprites.stableFurniture_cabinetWood2, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetMetalLeft = doodad(n('stableFurnitureCabinetMetalLeft'), sprites.stableFurniture_cabinetLeft1, 12, 99, 0, mixColliderRect(-21, -40, 44, 46));
export const stableFurnitureCabinetMetalRight = doodad(n('stableFurnitureCabinetMetalRight'), sprites.stableFurniture_cabinetRight1, 12, 99, 0, mixColliderRect(-23, -40, 44, 46));

export const stableFurnitureDrinkFountainLeft = doodad(n('stableFurnitureDrinkFountainLeft'), sprites.stableFurniture_drinkingfountainLeft, 6, 26, 0, stableDrinkFountainCollider, stableDrinkFountainInteract);
export const stableFurnitureDrinkFountainRight = doodad(n('stableFurnitureDrinkFountainRight'), sprites.stableFurniture_drinkingfountainRight, 7, 26, 0, stableDrinkFountainCollider, stableDrinkFountainInteract);

export const enum StableFurnitureDrinkFountainAnimation {
        nowater = 0,
        water = 1,
    }
const water = [0, 1, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 4, 5, 6];
const nowater = [6];
export const stableFurnitureDrinkFountainWaterRight = registerMix(n('stableFurnitureDrinkFountainWaterRight'),
	mixAnimation(sprites.stableFurniture_drinkingfountainWaterRight, 12, 0, 22, {
		repeat: false,
		animations: [ nowater, water ]
	}), mixOrder(1));
export const stableFurnitureDrinkFountainWaterLeft = registerMix(n('stableFurnitureDrinkFountainWaterLeft'),
	mixAnimation(sprites.stableFurniture_drinkingfountainWaterLeft, 12, -2, 22, {
		repeat: false,
		animations: [ nowater, water ]
	}), mixOrder(1));


//new halfwalls
export const stableWallHalf = doodad(n('stableWallHalf'), sprites.stableWalls$half_wallHalf, 0, 18, 0, stableWallHalfCollider);
export const stableWallHalfSingle = doodad(n('stableWallHalfSingle'), sprites.stableWalls$half_wallHalfSingle, 0, 18, 0, stableWallHalfSingleCollider);
export const stableWallHalfMed = doodad(n('stableWallHalfMed'), sprites.stableWalls$half_wallHalf, 0, 18, 2, stableWallHalfCollider);
export const stableWallHalfMedSingle = doodad(n('stableWallHalfMedSingle'), sprites.stableWalls$half_wallHalfSingle, 0, 18, 2, stableWallHalfSingleCollider);
export const stableWallHalfSecurity = doodad(n('stableWallHalfSecurity'), sprites.stableWalls$half_wallHalf, 0, 18, 1, stableWallHalfCollider);
export const stableWallHalfSecuritySingle = doodad(n('stableWallHalfSecuritySingle'), sprites.stableWalls$half_wallHalfSingle, 0, 18, 1, stableWallHalfSingleCollider);


export const stableWallHalfLeft1 = doodad(n('stableWallHalfLeft1'), sprites.stableWalls$half_wallHalfLeft1, 0, 72, 0, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfRight1 = doodad(n('stableWallHalfRight1'), sprites.stableWalls$half_wallHalfRight1, 0, 72, 0, stableWallCollider, stableWallTopHalfRight1);
export const stableWallHalfMedLeft1 = doodad(n('stableWallHalfMedLeft1'), sprites.stableWalls$half_wallHalfLeft1, 0, 72, 2, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfMedRight1 = doodad(n('stableWallHalfMedRight1'), sprites.stableWalls$half_wallHalfRight1, 0, 72, 2, stableWallCollider, stableWallTopHalfRight1);
export const stableWallHalfSecurityLeft1 = doodad(n('stableWallHalfSecurityLeft1'), sprites.stableWalls$half_wallHalfLeft1, 0, 72, 1, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfSecurityRight1 = doodad(n('stableWallHalfSecurityRight1'), sprites.stableWalls$half_wallHalfRight1, 0, 72, 1, stableWallCollider, stableWallTopHalfRight1);
export const stableWallHalfLeftCorner1 = doodad(n('stableWallHalfLeftCorner1'), sprites.stableWalls$half_wallHalfLeftCorner1, 0, 72, 0, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfRightCorner1 = doodad(n('stableWallHalfRightCorner1'), sprites.stableWalls$half_wallHalfRightCorner1, 0, 72, 0, stableWallCollider, stableWallTopHalfRight1);

export const stableWallHalfLeft2 = doodad(n('stableWallHalfLeft2'), sprites.stableWalls$half_wallHalfLeft2, 0, 72, 0, stableWallCollider, stableWallTopHalfLeft2);
export const stableWallHalfRight2 = doodad(n('stableWallHalfRight2'), sprites.stableWalls$half_wallHalfRight2, 0, 72, 0, stableWallCollider, stableWallTopHalfRight2);
export const stableWallHalfMedLeft2 = doodad(n('stableWallHalfMedLeft2'), sprites.stableWalls$half_wallHalfLeft2, 0, 72, 2, stableWallCollider, stableWallTopHalfLeft2);
export const stableWallHalfMedRight2 = doodad(n('stableWallHalfMedRight2'), sprites.stableWalls$half_wallHalfRight2, 0, 72, 2, stableWallCollider, stableWallTopHalfRight2);
export const stableWallHalfSecurityLeft2 = doodad(n('stableWallHalfSecurityLeft2'), sprites.stableWalls$half_wallHalfLeft2, 0, 72, 1, stableWallCollider, stableWallTopHalfLeft2);
export const stableWallHalfSecurityRight2 = doodad(n('stableWallHalfSecurityRight2'), sprites.stableWalls$half_wallHalfRight2, 0, 72, 1, stableWallCollider, stableWallTopHalfRight2);

export const stableWallHalfSide = doodad(n('stableWallHalfSide'), sprites.stableWalls$half_wallHalfSide, 0, 72 + 48, 0, mixOrder(1), mixColliderRect(-8, -120, wallsideWidth, 72, true));
export const stableWallHalfSideShort = doodad(n('stableWallHalfSideShort'), sprites.stableWalls$half_wallHalfSideShort, 0, 72, 0, mixColliderRect(-8, -72, wallsideWidth, 24, true), mixOrder(1));
export const stableWallHalfSideToTop = doodad(n('stableWallHalfSideToTop'), sprites.stableWalls$half_wallHalfSideToTop, 0, 120, 0, mixOrder(1), mixColliderRect(-8, -120, wallsideWidth, 72, true));
export const stableWallHalfSideMiddle = doodad(n('stableWallHalfSideMiddle'), sprites.stableWalls$half_wallHalfMiddle, 0, 24, 0, mixColliderRounded(-8, -24, wallsideWidth, 24, 0, true), mixOrder(1));
export const stableWallHalfSideMiddleLeft = doodad(n('stableWallHalfSideMiddleLeft'), sprites.stableWalls$half_wallHalfMiddleLeft, 0, 24, 0, mixColliderRounded(-8, -24, wallsideWidth, 24, 0, true), mixOrder(1));

export const stableWallHalfSideCornerLeft = doodad(n('stableWallHalfSideCornerLeft'), sprites.stableWalls$half_wallHalfCornerLeft, 0, 18, 0, mixOrder(1));
export const stableWallHalfSideCornerRight = doodad(n('stableWallHalfSideCornerRight'), sprites.stableWalls$half_wallHalfCornerRight, 0, 18, 0, mixOrder(1));

export const stableWallTopMiddleCenterTop = doodad(n('stable-wall-middle-center-top'), sprites.stableWalls$tops_middleCenterTop, 16, 78, 0, mixOrder(2));
export const stableWallMiddle = doodad(n('stable-wall-middle-center-bottom'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 0, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddle2 = doodad(n('stable-wall-middle-center-bottom2'), sprites.stableWalls$palettes_wallMiddleCenterBottom2, 0, 72, 0, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddleBehind = doodad(n('stableWallMiddleBehind'), sprites.stableWalls$palettes_wallMiddleBehind, 0, 72, 0, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(-1), stableWallMiddleСollider);
export const stableWallMiddleNoCollider = doodad(n('stable-wall-middle-center-bottom-nocollider'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 0, mixOrder(2));

export const stableWallMiddleSecurity = doodad(n('stableWallMiddleSecurity'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 1, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddleSecurityBehind = doodad(n('stableWallMiddleSecurityBehind'), sprites.stableWalls$palettes_wallMiddleBehind, 0, 72, 1, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(-1), stableWallMiddleСollider);
export const stableWallMiddleSecurityNoCollider= doodad(n('stable-wall-middle-center-bottom-nocollider-security'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 1, mixOrder(1));

export const stableWallMiddleMedical = doodad(n('stableWallMiddleMedical'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 2, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddleMedicalBehind = doodad(n('stableWallMiddleMedicalBehind'), sprites.stableWalls$palettes_wallMiddleBehind, 0, 72, 2, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(-1), stableWallMiddleСollider);
export const stableWallMiddleMedicalNoCollider = doodad(n('stableWallMiddleMedicalNoCollider'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 2, mixOrder(2));
export const stableWallMiddleMedicalShortCollider = doodad(n('stableWallMiddleMedicalShortCollider'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 2, mixColliderRounded(-4, -48, 16, 48, 0, true), mixOrder(2));

export const stableWallTopMiddleBottomNoCollision = doodad(n('stable-wall-middle-bottom-nocollision'), sprites.stableWalls$tops_middleBottom, 0, 96, 0, mixOrder(2));
export const stableWallTopMiddleBottom = doodad(n('stable-wall-middle-bottom'), sprites.stableWalls$tops_middleBottom, 0, 96, 0, mixOrder(2),
	mixColliders(
		collider(-20, 0, 23*3-22, 0),
		collider(-8, -24, wallsideWidth, 24)
	));
export const stableWallTopMiddleTop = doodad(n('stable-wall-middle-top'), sprites.stableWalls$tops_middleTop, 0, 78, 0, mixOrder(3),
	mixColliders(
		collider(-20, 0, 23*3-22, 0),
		collider(-8, 0, wallsideWidth, 24)
	));
export const stableWallTopMiddleSideLeft = doodad(n('stable-wall-middle-side-left'), sprites.stableWalls$tops_middleSideRight, 0, 96, 0, mixOrder(3),
	mixColliderRect(-8, -48, wallsideWidth, 72));
export const stableWallTopMiddleSideRight = doodad(n('stable-wall-middle-side-right'), sprites.stableWalls$tops_middleSideLeft, 0, 96, 0, mixOrder(3),

	mixColliders(
		//collider(-32, 8, 32 + 15, 0),
		collider(-8, -48, wallsideWidth, 72)
	));
export const stableWallTopMiddleSideLeftNoCol = doodad(n('stable-wall-middle-side-leftNoCol'), sprites.stableWalls$tops_middleSideRight, 0, 96, 0, mixOrder(3));

export const stableWallTopMiddleSideRightNoCol = doodad(n('stable-wall-middle-side-rightNoCol'), sprites.stableWalls$tops_middleSideLeft, 0, 96, 0, mixOrder(3));
export const stableWallTopFixMedbay = doodad(n('stableWallTopFixMedbay'), sprites.stableWalls$tops_fixMedbay, 0, 96, 0, mixOrder(5));

export const stableWallLong = doodad(n('stableWallLong'), sprites.stableWalls$palettes_wall, 0, 72, 0, stableWallLongCover, stableWallLongCollider, stableWallSeeThrough, stableWallTopChildLong);
export const stableWallLongNoCover = doodad(n('stableWallLongNoCover'), sprites.stableWalls$palettes_wall, 0, 72, 0, stableWallLongCollider, stableWallTopChildLong);
export const stableWallLongMedical = doodad(n('stableWallLongMedical'), sprites.stableWalls$palettes_wall, 0, 72, 2, stableWallLongCover, stableWallLongCollider, stableWallSeeThrough, stableWallTopChildLong);
export const stableWallLongMedicalNoCover = doodad(n('stableWallLongMedicalNoCover'), sprites.stableWalls$palettes_wall, 0, 72, 2, stableWallLongCollider, stableWallTopChildLong);
export const stableWallLongSecurity = doodad(n('stableWallLongSecurity'), sprites.stableWalls$palettes_wall, 0, 72, 1, stableWallLongCover, stableWallLongCollider, stableWallSeeThrough, stableWallTopChildLong);
export const stableWallLongSecurityNoCover = doodad(n('stableWallLongSecurityNoCover'), sprites.stableWalls$palettes_wall, 0, 72, 1, stableWallLongCollider, stableWallTopChildLong);

export const stableWallNoBorders = doodad(n('stableWallNoBorders'), sprites.stableWalls$palettes_wallSingleNoBorders, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);
export const stableWallNoBordersNoCover = doodad(n('stableWallNoBordersNoCover'), sprites.stableWalls$palettes_wallSingleNoBorders, 0, 72, 0, stableWallCollider, stableWallTopChild);

export const stableWall = doodad(n('stableWall'), sprites.stableWalls$palettes_wallSingle, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);
export const stableWallMedical = doodad(n('stableWallMedical'), sprites.stableWalls$palettes_wallSingle, 0, 72, 2, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);
export const stableWallSecurity = doodad(n('stableWallSecurity'), sprites.stableWalls$palettes_wallSingle, 0, 72, 1, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);

export const stableWallLeft = doodad(n('stableWallLeft'), sprites.stableWalls$palettes_wallLeft, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);
export const stableWallLeft2 = doodad(n('stableWallLeft2'), sprites.stableWalls$palettes_wallLeft2, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);
export const stableWallMedicalLeft = doodad(n('stableWallMedicalLeft'), sprites.stableWalls$palettes_wallLeft, 0, 72, 2, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);
export const stableWallSecurityLeft = doodad(n('stableWallSecurityLeft'), sprites.stableWalls$palettes_wallLeft, 0, 72, 1, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);

export const stableWallLeftNoCover = doodad(n('stableWallLeftNoCover'), sprites.stableWalls$palettes_wallLeft, 0, 72, 0, stableWallCollider, stableWallTopChildLeft);
export const stableWallLeftNoCover2 = doodad(n('stableWallLeftNoCover2'), sprites.stableWalls$palettes_wallLeft2, 0, 72, 0, stableWallCollider, stableWallTopChildLeft);
export const stableWallMedicalLeftNoCover = doodad(n('stableWallMedicalLeftNoCover'), sprites.stableWalls$palettes_wallLeft, 0, 72, 2, stableWallCollider, stableWallTopChildLeft);
export const stableWallSecurityLeftNoCover = doodad(n('stableWallSecurityLeftNoCover'), sprites.stableWalls$palettes_wallLeft, 0, 72, 1, stableWallCollider, stableWallTopChildLeft);

export const stableWallNoCover = doodad(n('stableWallNoCover'), sprites.stableWalls$palettes_wallSingle, 0, 72, 0, stableWallCollider, stableWallTopChild);
export const stableWallMedicalNoCover = doodad(n('stableWallMedicalNoCover'), sprites.stableWalls$palettes_wallSingle, 0, 72, 2, stableWallCollider, stableWallTopChild);
export const stableWallSecurityNoCover = doodad(n('stableWallSecurityNoCover'), sprites.stableWalls$palettes_wallSingle, 0, 72, 1, stableWallCollider, stableWallTopChild);

export const stableWallGardenGraffitiLeft1 = doodad(n('stableWallGardenGraffitiLeft1'), sprites.stableGarden_graffitiLeft1, -8, 109, 0, mixColliderRounded(0, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiLeft2 = doodad(n('stableWallGardenGraffitiLeft2'), sprites.stableGarden_graffitiLeft2, 0, 109, 0, mixColliderRounded(-8, 0, 47, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiRight1 = doodad(n('stableWallGardenGraffitiRight1'), sprites.stableGarden_graffitiRight1, 0, 109, 0, mixColliderRounded(-8, 0, 47*2, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiRight2 = doodad(n('stableWallGardenGraffitiRight2'), sprites.stableGarden_graffitiRight2, 1, 109, 0, mixColliderRounded(-7, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiMiddle1 = doodad(n('stableWallGardenGraffitiMiddle1'), sprites.stableGarden_graffitiMiddle1, 0, 109, 0, mixColliderRounded(-8, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiMiddle2 = doodad(n('stableWallGardenGraffitiMiddle2'), sprites.stableGarden_graffitiMiddle2, 0, 109, 0, mixColliderRounded(-8, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiMiddle3 = doodad(n('stableWallGardenGraffitiMiddle3'), sprites.stableGarden_graffitiMiddle3, 0, 109, 0, mixColliderRounded(-8, 0, 47*4, 0, 0, true), mixOrder(-1));

export const stableWallKitty = doodad(n('stable-wall-cat'), sprites.stableWalls_wallKitty, 0, 72, 0,
	mixCover(0, -72, 0, 0),
	stableWallCollider,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), stableWallTopChild);

export const stableWindowKitchen = doodad(n('stable-window-kitchen'), sprites.stableWalls$windows_wallWindowKitchen, 0, 72, 0,
	mixCover(0, -72, 0, 0),
	mixColliderRect(12, 0, 72, 0, true),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const stableInWall = doodad(n('stableInWall'), sprites.stable2_inwall, 1, 72, 0,
	mixCover(-1, -72, 0, 0),
	mixColliderRounded(-1, 0, 32, 0, 0, true),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), stableWallTopChild);

export const stableInWallNoCover = doodad(n('stableInWallNoCover'), sprites.stable2_inwall, 1, 72, 0,
	mixColliderRounded(-1, 0, 32, 0, 0, true), mixFlags(EntityFlags.StaticY), stableWallTopChild);

export const stableInWallConcrete = doodad(n('stableInWallConcrete'), sprites.stable2_inwallConcrete, 1, 72, 0,
	mixCover(-1, -72, 0, 0),
	mixColliderRounded(-1, 0, 32, 0, 0, true),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), stableWallTopChild);

export const stableInWallConcreteNoCover = doodad(n('stableInWallConcreteNoCover'), sprites.stable2_inwallConcrete, 1, 72, 0,
	mixColliderRounded(-1, 0, 32, 0, 0, true),
	mixFlags(EntityFlags.StaticY), stableWallTopChild);

const stableWindowCover =  mixCover(0, -72, 0, 0);
const stableWindowCol =  mixColliderRect(0, 0, 32, 0, true);
const stableWindowFlag =  mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough);
export const stableWindowLeft = doodad(n('stableWindowLeft'), sprites.stableWalls$windows_wallWindowLeft, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindowLeftLeft = doodad(n('stableWindowLeftLeft'), sprites.stableWalls$windows_wallWindowLeftLeft, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindowRight = doodad(n('stableWindowRight'), sprites.stableWalls$windows_wallWindowRight, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindow1 = doodad(n('stableWindow1'), sprites.stableWalls$windows_wallWindow1, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindow2 = doodad(n('stableWindow2'), sprites.stableWalls$windows_wallWindow2, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);

export const stableWallTopSide = doodad(n('stable-wall-side'), sprites.stableWalls$tops_side, 0, 72 + 48, 0, mixOrder(1), stableWallTopSideLongCollider);
export const stableWallTopSideBehind = doodad(n('stable-wall-behind'), sprites.stableWalls$tops_side, 0, 72, 0, mixColliderRect(-8, -72, wallsideWidth, 72, true), mixOrder(-1), stableWallTopSideLongCollider);
export const stableWallTopSideBehindNoCollider = doodad(n('stable-wall-behind-no-collider'), sprites.stableWalls$tops_side, 0, 72, 0, mixOrder(-1));
export const stableWallTopSideNoCollider = doodad(n('stable-wall-side-no-collider'), sprites.stableWalls$tops_side, 0, 72 + 48, 0, mixOrder(1));
export const stableWallTopSideShort = doodad(n('stable-wall-side-short'), sprites.stableWalls$tops_sideShort, 0, 24 + 48, 0, stableWallTopSideCollider, mixOrder(1));
export const stableWallTopSideShortNoCollider = doodad(n('stableWallTopSideShortNoCollider'), sprites.stableWalls$tops_sideShort, 0, 24 + 48, 0, mixOrder(1));
export const stableWallTopSideShortDouble = doodad(n('stableWallTopSideShortDouble'), sprites.stableWalls$tops_sideDouble, 0, 48 + 48, 0, mixOrder(1), mixColliderRect(-8, -24, wallsideWidth, 48, true));

export const stableWallTopSideShortEndTop = doodad(n('stableWallTopSideShortEndTop'), sprites.stableWalls$tops_sideShortEndTop, 0, 24 + 48, 0, stableWallTopSideCollider, mixOrder(4));
export const stableWallTopSideShortEndBottom = doodad(n('stableWallTopSideShortEndBottom'), sprites.stableWalls$tops_sideShortEndBottom, 0, 24 + 48, 0, stableWallTopSideCollider, mixOrder(4));

export const stableWallTop = doodad(n('stable-wall-top'), sprites.stableWalls$tops_top, 0, 78, 0, mixOrder(1));
export const stableWallTopShort = doodad(n('stable-wall-top-short'), sprites.stableWalls$tops_topShort, 0, 78, 0, mixOrder(1));
export const stableWallTopShortEndLeft = doodad(n('stableWallTopShortEndLeft'), sprites.stableWalls$tops_topShortEndLeft, 0, 78, 0, mixOrder(1));
export const stableWallTopShortEndRight = doodad(n('stableWallTopShortEndRight'), sprites.stableWalls$tops_topShortEndRight, 0, 78, 0, mixOrder(1));
export const stableWallTopTiny = doodad(n('stableWallTopTiny'), sprites.stableWalls$tops_topTiny, 8, 78, 0, mixOrder(1));
export const stableWallTopCorner1 = doodad(n('stableWallTopCorner1'), sprites.stableWalls$tops_topCorner1, 0, 78, 0, mixOrder(2), stableWallTopSideCollider);
export const stableWallTopCorner2 = doodad(n('stableWallTopCorner2'), sprites.stableWalls$tops_topCorner2, 0, 78, 0, mixOrder(2), stableWallTopSideCollider);
export const stableWallTopCorner3 = doodad(n('stableWallTopCorner3'), sprites.stableWalls$tops_topCorner3, 0, 96, 0, mixOrder(2), stableWallTopSideCollider2); //stable-wall-top-left
export const stableWallTopCorner4 = doodad(n('stableWallTopCorner4'), sprites.stableWalls$tops_topCorner4, 0, 96, 0, mixOrder(2), stableWallTopSideCollider2); //stable-wall-top-rightt
export const stableWallTopCenter = doodad(n('stable-wall-top-center'), sprites.stableWalls$tops_topCenter, 12, 87, 0, mixOrder(2));

export const stableWallTopHalfWallSingleLeft = doodad(n('stableWallTopHalfWallSingleLeft'), sprites.stableWalls$tops_topWallHalfSingleLeft, 1, 78, 0, mixOrder(1));
export const stableWallTopHalfWallSingleRight = doodad(n('stableWallTopHalfWallSingleRight'), sprites.stableWalls$tops_topWallHalfSingleRight, 1, 78, 0, mixOrder(1));

export const stableDoorLightGreen = registerMix(n('stable-door-lightGreen'), mixLight(0x0cff00ff, 0, 0, 50, 50));
export const stableDoorLightRed = registerMix(n('stable-door-lightRed'), mixLight(0xff0000ff, 0, 0, 50, 50));

export const stableWallDoorArc = doodad(n('stableWallDoorArc'), sprites.stableWalls$arcs_wallDoorArc, 31, 65, 0, mixFlags(EntityFlags.StaticY));
export const stableWallDoor = doodad(n('stable-wallDoor'), sprites.stableWalls$palettes_wallDoor, 0, 72, 0,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorNoCol = doodad(n('stable-wallDoorNoCol'), sprites.stableWalls$palettes_wallDoor, 0, 72, 0,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorNoCover = doodad(n('stableWallDoorNoCover'), sprites.stableWalls$palettes_wallDoor, 0, 72, 0,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorMedical = doodad(n('stableWallDoorMedical'), sprites.stableWalls$palettes_wallDoor, 0, 72, 2,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorSecurity = doodad(n('stableWallDoorSecurity'), sprites.stableWalls$palettes_wallDoor, 0, 72, 1,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);


export const enum stableDoorAnimation {
	Closing = 0,
	Opening = 1,
	Closed = 2,
}

const stableDoorClosing = [22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
const stableDoorOpening = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const stableDoorClosed = [0];

export const stableDoor = registerMix(n('stableDoor'),
	//mixCover(-48, -72, 96, 72),
	mixAnimation(sprites.stableDoor, 26, 21, 55, {
		repeat: false,
		animations: [ stableDoorClosing, stableDoorOpening, stableDoorClosed ]
	}),
	mixFlags(EntityFlags.SeeThrough | EntityFlags.StaticY));

export const stableDoorBottom = doodad(n('stable-door-bottom'), sprites.stableExtras_doorBottom, 19, -10, 0, mixOrder(-1));
export const stableDoorBottomTransp = doodad(n('stable-door-bottomTransp'), sprites.stableExtras_doorBottom2, 20, -8, 0);

export const enum stableDoorAlarmAnimation {
	sDoorAblank = 0,
	sDoorAon = 1,
}
const stableDoorAlarmBlank = [0];
const stableDoorAlarmOn = [2, 3, 4, 3, 2, 1];
const stableDoorAlarmOnDecontamination = [1];

export const stableDoorAlarm = registerMix(n('stableDoorAlarm'),
	mixOrder(2),
	mixAnimation(sprites.stableDoorAlarm, 8, -35, 69, {
		repeat: true,
		animations: [ stableDoorAlarmBlank, stableDoorAlarmOn ]
	}),
	mixFlags(EntityFlags.SeeThrough));

export const stableWallArcDecontamination = doodad(n('stableWallArcDecontamination'), sprites.stableWalls$arcs_wallDoorArcDecontamination, 39, 68, 0,
	mixColliders(
		collider(-54, -16, 30, 23, true),
		collider(24, -16, 30, 23, true)));
export const stableDoorAlarmDecontamination = registerMix(n('stableDoorAlarmDecontamination'),
	mixOrder(2),
	mixAnimation(sprites.stableDoorAlarmDecontamination, 8, 16, 71, {
		repeat: false,
		animations: [ stableDoorAlarmBlank, stableDoorAlarmOnDecontamination ]
	}));
export const stableDoorDecontaminationSpray = registerMix(n('stableDoorDecontaminationSpray'),
	mixAnimation(sprites.stableWallArcDecontamination_spray, 16, 26, 56, {
		repeat: false,
	}));

export const stableElevatorOpen = doodad(n('stable-elevator-open'), sprites.stableWalls_wallElevator, 0, 72, 0,
	mixColliders(
		collider(0, -26, 24, 26, true),
		collider(70, -26, 24, 26, true),
	), mixFlags(EntityFlags.StaticY), stableWallTopChildLong);

export const stableElevatorShadow = doodad(n('stableElevatorShadow'), sprites.stableExtras_elevatorShadow, 0, 49, 0);

export const elevatorFloor = decalOffset(n('elevatorFloor'), sprites.elevator_floor, 25, 4);
export const elevatorTop = decalOffset(n('elevatorTop'), sprites.elevator_top, 70, 171);

export const elevatorlamp = registerMix(n('elevatorlamp'),
	mixDraw(sprites.stableExtras_elevatorlamp, 11, 60),
	mixLightSprite(sprites.elevatorlamp, WHITE, 11, 60),
	mixNeonLight, mixOrder(1));

export const stableElevatorClosed = doodad(n('stableElevatorClosed'), sprites.stableWalls_wallElevatorClosed, 4, 52, 0,
	mixColliderRect(0, -24, 32, 24, true), mixOrder(1));
export const stableElevatorClosed2 = doodad(n('stableElevatorClosed2'), sprites.stableWalls_wallElevatorClosed2, -6, 38, 0, mixOrder(1));


export const stableJailBarsWall = doodad(n('stableJailBarsWall'), sprites.stableSecurity_jailWall, 0, 73, 0, mixOrder(1),
	mixColliders(
		collider(3, -7, 51, 13),
		collider(100, -7, 16, 13)
	));
export const stableJailBarsDoor = doodad(n('stableJailBarsDoor'), sprites.stableSecurity_jailDoor, 23, 53, 0, mixOrder(2));

export const stableSecurityMonitor = doodad(n('stableSecurityMonitor'), sprites.stableSecurity_monitor, 0, 58, 0, mixColliderRect(-10, 0, 84, 13), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const stableSecurityMonitorShadow = doodad(n('stableSecurityMonitorShadow'), sprites.stableSecurity_monitorShadow, -3, 48, 0, mixOrder(3), mixFlags(EntityFlags.SeeThrough));
export const stableSecurityMonitorScan = registerMix(n('stableSecurityMonitorScan'),
	mixAnimation(sprites.stableSecurity_monitorScanlines, 6, -3, 48), mixOrder(2), mixFlags(EntityFlags.SeeThrough));

export const stableGardenUVlight = doodad(n('gardenUVlight'), sprites.stablePower_uvlight, 74, 62, 0, mixLightSprite(sprites.light_uvlight, 0x9000ffff, 68, 56), mixColliderRect(-79, -24, 159, 29));
export const stableGardenUVlightVertical1 = doodad(n('stableGardenUVlightVertical1'), sprites.stablePower_uvlightVertical1, 22, 138, 0, mixLightSprite(sprites.light_uvlightVertical, 0x9000ffff, 22, 125), mixColliderRect(-24, -2, 49, 10));
export const stableGardenUVlightVertical2 = doodad(n('stableGardenUVlightVertical2'), sprites.stablePower_uvlightVertical2, 10, 39-7, 0, mixColliderRect(-24, -2+7, 49, 10));

export const stableGardenUVlightLight = registerMix(n('stableGardenUVlightLight'),
	mixLight(0x9000ffff, 0, 0, 450, 175));
export const stableGardenUVlightLightVertical = registerMix(n('stableGardenUVlightLightVertical'),
	mixLight(0x9000ffff, 0, 0, 175, 450));

export const wateringcanBigLeft = doodad(n('wateringcanBigLeft'), sprites.stableGarden_leika1, 19, 20, 0, mixColliderRounded(-16, -14, 36, 18, 5));
export const wateringcanBigRight = doodad(n('wateringcanBigRight'), sprites.stableGarden_leika2, 14, 20, 0, mixColliderRounded(-21, -14, 36, 18, 5));
export const wateringcanSmallLeft = doodad(n('wateringcanSmallLeft'), sprites.stableGarden_leika3, 10, 27, 0);
export const wateringcanSmallRight = doodad(n('wateringcanSmallRight'), sprites.stableGarden_leika4, 7, 20, 0, mixOrder(1));
export const gardenPochva1 = doodad(n('gardenPochva1'), sprites.stableGarden_pochva1, 12, 29, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva2 = doodad(n('gardenPochva2'), sprites.stableGarden_pochva2, 12, 29, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva3 = doodad(n('gardenPochva3'), sprites.stableGarden_pochva3, 12, 23, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva4 = doodad(n('gardenPochva4'), sprites.stableGarden_pochva4, 12, 23, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva5 = doodad(n('gardenPochva5'), sprites.stableGarden_pochva5, 16, 20, 0, mixColliderRect(-20, -16, 40, 20));
export const gardenPochva6 = doodad(n('gardenPochva6'), sprites.stableGarden_pochva6, 14, 25, 0, mixOrder(1));
export const gardenTomat = doodad(n('gardenTomat'), sprites.stableGarden_tomat, 4, 7, 0);
export const gardenTomatPlant = doodad(n('gardenTomatPlant'), sprites.stableGarden_tomatPlant, 17, 42, 0, mixColliderRect(-25, -1, 49, 26));
//planted in pot trees = tree1 Y 73+18, tree2 Y 71+18, tree3 Y 72+18
const stableTreeCollider = mixColliderRounded(-13, -2, 26, 5, 4);
export const gardenTree1A = doodad(n('gardenTree1A'), sprites.stableGarden_trees_tree1, 25, 75, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree1B = doodad(n('gardenTree1B'), sprites.stableGarden_trees_tree1, 25, 75, 1, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree1C = doodad(n('gardenTree1C'), sprites.stableGarden_trees_tree1, 25, 75, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree2A = doodad(n('gardenTree2A'), sprites.stableGarden_trees_tree2, 23, 74, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree2B = doodad(n('gardenTree2B'), sprites.stableGarden_trees_tree2, 23, 74, 1, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree2C = doodad(n('gardenTree2C'), sprites.stableGarden_trees_tree2, 23, 74, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree3A = doodad(n('gardenTree3A'), sprites.stableGarden_trees_tree3, 23, 75, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree3B = doodad(n('gardenTree3B'), sprites.stableGarden_trees_tree3, 23, 75, 1, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree3C = doodad(n('gardenTree3C'), sprites.stableGarden_trees_tree3, 23, 75, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);

export const gardenBush1 = doodad(n('gardenBush1'), sprites.stableGarden_trees_bush1, 13, 20, 0, mixColliderRounded(-14, -8, 30, 12, 5));
export const gardenBush2 = doodad(n('gardenBush2'), sprites.stableGarden_trees_bush2, 13, 20, 0, mixColliderRounded(-14, -8, 30, 12, 5));
export const gardenBush3 = doodad(n('gardenBush3'), sprites.stableGarden_trees_bush3, 12, 19, 0, mixColliderRounded(-14, -8, 30, 12, 5));

export const gardenFlower1A = doodad(n('gardenFlower1A'), sprites.stableGarden_trees_flower1A, 2, 8, 0);
export const gardenFlower1B = doodad(n('gardenFlower1B'), sprites.stableGarden_trees_flower1B, 5, 8, 0);
export const gardenFlower1C = doodad(n('gardenFlower1C'), sprites.stableGarden_trees_flower1C, 5, 8, 0);
export const gardenFlower2A = doodad(n('gardenFlower2A'), sprites.stableGarden_trees_flower2A, 4, 12, 0);
export const gardenFlower2B = doodad(n('gardenFlower2B'), sprites.stableGarden_trees_flower2B, 4, 12, 0);
export const gardenFlower2C = doodad(n('gardenFlower2C'), sprites.stableGarden_trees_flower2C, 4, 11, 0);

export const gardenTreeMainBase = doodad(n('gardenTreeMainBase'), sprites.stableGarden_trees_treeMainBase, 98, 18, 0);
export const gardenTreeMainTrunk = doodad(n('gardenTreeMainTrunk'), sprites.stableGarden_trees_treeMainTrunk, 49, 140, 0, mixCover(-40, -150, 90, 120), mixColliderRounded(-45, -32, 91, 63, 5), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const gardenTreeMainListva = doodad(n('gardenTreeMainListva'), sprites.stableGarden_trees_treeMainListva, 113, 277, 0, mixCover(-100, -256, 218, 194), mixOrder(3), mixFlags(EntityFlags.SeeThrough));
//export const gardenTreeMainShadow = doodad(n('gardenTreeMainShadow'), sprites.stableGarden_trees_treeMainShadow, 112, 140, 0, mixOrder(3));
export const gardenTreeMainShadow = registerMix(n('gardenTreeMainShadow'), mixDrawShadow(sprites.stableGarden_trees_treeMainShadow, 112, 140), mixOrder(2));

export const gardenZemlya1 = doodad(n('gardenZemlya1'), sprites.stableGarden_zemlya1, 65, 11, 0, mixColliderRect(-73, -1, 145, 26));
export const gardenZemlya2 = doodad(n('gardenZemlya2'), sprites.stableGarden_zemlya2, 17, 11, 0, mixColliderRect(-25, -1, 47+2, 128));

export const gardenZemlya3 = doodad(n('gardenZemlya3'), sprites.stableGarden_zemlya3, 65, 11, 0, mixColliderRect(-73, -1, 145, 50));
export const gardenZemlya4 = doodad(n('gardenZemlya4'), sprites.stableGarden_zemlya4, 32, 11, 0, mixColliderRect(-40, -1, 78, 128));
export const gardenZemlya5 = doodad(n('gardenZemlya5'), sprites.stableGarden_zemlya5, 30, 11, 0, mixColliderRect(-38, -1, 78, 50));

// TODO: remove?
//const CCCCCCCCCCC = mixChildrenDraw([
//	{ drawMix: mixDraw(sprites.stableGarden$treefruit_apples1A, 22, 55), mixOrder(1)}, mixOrder(1)
//], mixOrder(1));
//export const gardenTree3CCCCCC = doodad(n('gardenTree3CCCCCC'), sprites.stableGarden_trees_tree3, 23, 75, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider, CCCCCCCCCCC);

export const gardenApples1A = doodad(n('gardenApples1A'), sprites.stableGarden$treefruit_apples1A, 22, 52, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenApples2B = doodad(n('gardenApples2B'), sprites.stableGarden$treefruit_apples2B, 23, 55, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenApples3C = doodad(n('gardenApples3C'), sprites.stableGarden$treefruit_apples3C, 21, 59, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenOranges2C = doodad(n('gardenOranges2C'), sprites.stableGarden$treefruit_oranges2C, 23, 55, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenOranges3A = doodad(n('gardenOranges3A'), sprites.stableGarden$treefruit_oranges3A, 21, 59, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenOranges3B = doodad(n('gardenOranges3B'), sprites.stableGarden$treefruit_oranges3B, 21, 59, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenLemons1B = doodad(n('gardenLemons1B'), sprites.stableGarden$treefruit_lemons1B, 24, 44, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenLemons1C = doodad(n('gardenLemons1C'), sprites.stableGarden$treefruit_lemons1C, 24, 44, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenLemons2A = doodad(n('gardenLemons2A'), sprites.stableGarden$treefruit_lemons2A, 23, 41, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));

export const stableGardenPlantGrape1 = doodad(n('stableGardenPlantGrape1'), sprites.stableGarden_plants_grape, 56, 41, 0, mixColliderRect(-65, -7, 130, 13), mixOrder(1));
export const stableGardenPlantGrape2 = doodad(n('stableGardenPlantGrape2'), sprites.stableGarden_plants_grape, 56, 41, 1, mixColliderRect(-65, -7, 130, 13), mixOrder(1));
export const stableGardenPlantPotato1 = doodad(n('stableGardenPlantPotato1'), sprites.stableGarden_plants_potato1, 10, 21, 0);
export const stableGardenPlantPotatoGrown = doodad(n('stableGardenPlantPotatoGrown'), sprites.stableGarden_plants_potatoGrown, 13, 29, 0);
export const stableGardenPlantPumpkinsFlower1 = doodad(n('stableGardenPlantPumpkinsFlower1'), sprites.stableGarden_plants_pumpkinsFlower1, 4, 2, 0);
export const stableGardenPlantPumpkinsFlower2 = doodad(n('stableGardenPlantPumpkinsFlower2'), sprites.stableGarden_plants_pumpkinsFlower2, 4, 2, 0);
export const stableGardenPlantPumpkinsFlower3 = doodad(n('stableGardenPlantPumpkinsFlower3'), sprites.stableGarden_plants_pumpkinsFlower3, 4, 2, 0);
export const stableGardenPlantPumpkinsFlower4 = doodad(n('stableGardenPlantPumpkinsFlower4'), sprites.stableGarden_plants_pumpkinsFlower4, 4, 2, 0);
export const stableGardenPlantPumpkins1 = doodad(n('stableGardenPlantPumpkins1'), sprites.stableGarden_plants_pumpkins1, 4, 4, 0);
export const stableGardenPlantPumpkins2 = doodad(n('stableGardenPlantPumpkins2'), sprites.stableGarden_plants_pumpkins2, 4, 4, 0);
export const stableGardenPlantPumpkins3 = doodad(n('stableGardenPlantPumpkins3'), sprites.stableGarden_plants_pumpkins3, 7, 9, 0, mixColliderRounded(-7, -3, 13, 10, 3, false));
export const stableGardenPlantPumpkins4 = doodad(n('stableGardenPlantPumpkins4'), sprites.stableGarden_plants_pumpkins4, 7, 12, 0, mixColliderRounded(-7, -3, 13, 10, 3, false));
export const stableGardenPlantPumpkinsGrown = doodad(n('stableGardenPlantPumpkinsGrown'), sprites.stableGarden_plants_pumpkinsGrown, 18, 18, 0, mixColliderRounded(-25, -13, 54, 25, 3, false));
export const stableGardenPlantRadish1 = doodad(n('stableGardenPlantRadish1'), sprites.stableGarden_plants_radish1, 4, 10, 0);
export const stableGardenPlantRadish2 = doodad(n('stableGardenPlantRadish2'), sprites.stableGarden_plants_radish2, 4, 8, 0);
export const stableGardenPlantRadish3 = doodad(n('stableGardenPlantRadish3'), sprites.stableGarden_plants_radish3, 3, 6, 0);
export const stableGardenPlantSapling = doodad(n('stableGardenPlantSapling'), sprites.stableGarden_plants_sapling, 7, 7, 0);

export const stableDecontaminationSuits = doodad(n('stableDecontaminationSuits'), sprites.stableDecon_suits, 30, 52, 0, mixColliderRect(-35, -11, 80, 14));
export const stableDecontaminationSuitsOpen = doodad(n('stableDecontaminationSuitsOpen'), sprites.stableDecon_suitsOpen, 30, 59, 0, mixColliderRect(-35, -11, 80, 14));
export const stableDecontaminationSuitsHelmets = doodad(n('stableDecontaminationSuitsHelmets'), sprites.stableDecon_helmets, 15, 64, 0, mixColliderRect(-20, -23, 40, 27));

export const stableLabCabinet = doodad(n('stableLabCabinet'), sprites.stableLab_cabinet, 0, 41, 0, mixColliderRect(-6, 0, 88, 12));
export const stableLabCabinetHanging = doodad(n('stableLabCabinetHanging'), sprites.stableLab_cabinethanging,  0, 56, 0, mixColliderRect(-6, 0, 67, 13), mixOrder(1));
export const stableLabGoggles = doodad(n('stableLabGoggles'), sprites.stableLab_goggles, 0, 7, 0, mixOrder(1));
export const stableLabMachine1 = doodad(n('stableLabMachine1'), sprites.stableLab_machine1, 0, 62, 0, mixColliderRect(-8, -1, 62, 14), mixOrder(1));
export const stableLabMachine2 = doodad(n('stableLabMachine2'), sprites.stableLab_machine2, 0, 36, 0, mixColliderRect(-8, -1, 81, 21), mixOrder(1));
export const stableLabPencil = doodad(n('stableLabPencil'), sprites.stableLab_pencil, 0, 0, 0, mixOrder(1));
export const stableLabPencil2 = doodad(n('stableLabPencil2'), sprites.stableLab_pencil, 0, 8, 0, mixOrder(1));
export const stableLabShelf = doodad(n('stableLabShelf'), sprites.stableLab_shelf, 0, 41, 0, mixColliderRect(-6, 0, 67, 8));
export const stableLabTable = doodad(n('stableLabTable'), sprites.stableLab_table, 0, 12, 0, mixColliderRect(-8, 2, 95, 38));
export const stableLabTable2 = doodad(n('stableLabTable2'), sprites.stableLab_table2, 0, 12, 0, mixColliderRect(-8, 2, 57, 62));
export const stableLabWhiteboard = doodad(n('stableLabWhiteboard'), sprites.stableLab_whiteboard, 52, 72, 0, mixColliderRect(-64, -3, 129, 17));
export const stableLabGorelka = doodad(n('stableLabGorelka'), sprites.stableLab_gorelka, 0, 0, 0, mixOrder(1));
export const stableLabPotionMixing = doodad(n('stableLabPotionMixing'), sprites.potions$decor_potionsMixing, 0, 25, 0, mixOrder(1));
export const stableLabPotion1Green = doodad(n('stableLabPotion1Green'), sprites.potions$decor_potion1, 0, 0, 0, mixOrder(1));
export const stableLabPotion1Red = doodad(n('stableLabPotion1Red'), sprites.potions$decor_potion1, 0, 0, 1, mixOrder(1));
export const stableLabPotion1Yellow = doodad(n('stableLabPotion1Yellow'), sprites.potions$decor_potion1, 0, 46, 2, mixOrder(1));
export const stableLabPotion2Green = doodad(n('stableLabPotion2Green'), sprites.potions$decor_potion2, 0, 0, 0, mixOrder(1));
export const stableLabPotion2Red = doodad(n('stableLabPotion2Red'), sprites.potions$decor_potion2, 0, 46, 1, mixOrder(1));
export const stableLabPotion2Yellow = doodad(n('stableLabPotion2Yellow'), sprites.potions$decor_potion2, 0, 0, 2, mixOrder(1));
export const stableLabPotion3Green = doodad(n('stableLabPotion3Green'), sprites.potions$decor_potion3, 0, 4, 0, mixOrder(1));
export const stableLabPotion3Red = doodad(n('stableLabPotion3Red'), sprites.potions$decor_potion3, 0, 0, 1, mixOrder(1));
export const stableLabPotion3Yellow = doodad(n('stableLabPotion3Yellow'), sprites.potions$decor_potion3, 0, 0, 2, mixOrder(1));
export const stableLabPotion4Green = doodad(n('stableLabPotion4Green'), sprites.potions$decor_potion4, 0, 0, 0, mixOrder(1));
export const stableLabShelfStuff = doodad(n('stableLabShelfStuff'), sprites.stableLab_shelfStuff, 0, 26, 0, mixOrder(2));
export const stableLabMicroscope = doodad(n('stableLabMicroscope'), sprites.stableLab_microscope, 0, 15, 0, mixOrder(1));

const stableLabFramesMachine1 = [0, 0, 0, 0, 1, 1, 0, 1];
const stableLabFramesMachine2A = [0, 1, 1, 2, 3, 3, 3, 2, 1, 2, 2, 1, 0, 0, 0];
const stableLabFramesMachine2B = [3, 3, 3, 3, 3, 3, 3, 2, 1, 1, 1, 0, 1, 2, 2, 2];
const stableLabFramesMachine3A = [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 1, 0];
const stableLabFramesMachine3B = [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0];
const stableLabFramesMachine3C = [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0];
const stableLabFramesMachine3D = [1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0];

export const stableLabMachine2Anim1 = registerMix(n('stableLabMachine2Anim1'),
	mixAnimation(sprites.stableLab_machineAnim1, 8, 0, 20, {
		animations: [stableLabFramesMachine1]}), mixOrder(2));
export const stableLabMachine2Anim2A = registerMix(n('stableLabMachine2Anim2A'),
	mixAnimation(sprites.stableLab_machineAnim2A, 8, 0, 28, {
		animations: [stableLabFramesMachine2A]}), mixOrder(2));
export const stableLabMachine2Anim2B = registerMix(n('stableLabMachine2Anim2B'),
	mixAnimation(sprites.stableLab_machineAnim2B, 8, 0, 21, {
		animations: [stableLabFramesMachine2B]}), mixOrder(2));
export const stableLabMachine2Anim3A = registerMix(n('stableLabMachine2Anim3A'),
	mixAnimation(sprites.stableLab_machineAnim3, 4, 0, 7,
		{ animations: [stableLabFramesMachine3A]}), mixOrder(2));
export const stableLabMachine2Anim3B = registerMix(n('stableLabMachine2Anim3B'),
	mixAnimation(sprites.stableLab_machineAnim3, 1, 0, 25,
		{ animations: [stableLabFramesMachine3B]}), mixOrder(2));
export const stableLabMachine2Anim3D = registerMix(n('stableLabMachine2Anim3D'),
	mixAnimation(sprites.stableLab_machineAnim3, 1, 0, 24,
		{ animations: [stableLabFramesMachine3D]}), mixOrder(2));
export const stableLabMachine2Anim3C = registerMix(n('stableLabMachine2Anim3C'),
	mixAnimation(sprites.stableLab_machineAnim3, 2, 0, 22,
		{ animations: [stableLabFramesMachine3C]}), mixOrder(2));
export const stableLabMachine2Anim4 = registerMix(n('stableLabMachine2Anim4'),
	mixAnimation(sprites.stableLab_machineAnim4, 4, 0, 5), mixOrder(2));
export const stableLabMachine2Anim5 = registerMix(n('stableLabMachine2Anim5'),
	mixAnimation(sprites.stableLab_machineAnim5, 12, 0, 28), mixOrder(2));

export const stableGymTreadmillBehindLeft = doodad(n('stableGymTreadmillBehindLeft'), sprites.stableGym_treadmillBehindLeft, 0, 34, 0,
	mixColliders(
		collider(-10, 3, 96, 2),
		collider(-10, 8, 39, 12),
	));
export const stableGymTreadmillTopLeft = doodad(n('stableGymTreadmillTopLeft'), sprites.stableGym_treadmillTopLeft, 0, 24, 0, mixColliderRect(-10, 0, 96, 7));
export const stableGymTreadmillFloorLeft = doodad(n('stableGymTreadmillFloorLeft'), sprites.stableGym_treadmillFloorLeft, 0, -7, 0);
export const stableGymTreadmillAnimated1Left = registerMix(n('stableGymTreadmillAnimated1Left'), mixAnimation(sprites.stableGym_treadmillAnimatedLeft, 12, 0, -7));
export const stableGymTreadmillAnimated2Left = registerMix(n('stableGymTreadmillAnimated2Left'), mixAnimation(sprites.stableGym_treadmillAnimatedLeft, 6, 0, -7));

const treadMillColliders = mixColliders(
	collider(-25, -5, 57, 4, true, false),
	collider(-43, -8, 18, 30, true, false),
	collider(-25, 17, 57, 4, true, false),
);

export const stableGymTreadmill = doodad(n('stableGymTreadmill'), sprites.stableGym_treadmillFloorLeft, 44, 10, 0,
	mixChildrenDraw([
		{ mixins: [ mixDraw(sprites.stableGym_treadmillBehindLeft, 42, 35)]},
		{ mixins: [ mixDraw(sprites.stableGym_treadmillTopLeft, 44, 23)], offset: { y: 18}},
		{ mixins: [ mixAnimation(sprites.stableGym_treadmillAnimatedLeft, 18, 19, 1)] },
	]),
	treadMillColliders,
);

export const stableGymTreadmillSlow = doodad(n('stableGymTreadmillSlow'), sprites.stableGym_treadmillFloorLeft, 44, 10, 0,
	mixChildrenDraw([
		{ mixins: [ mixDraw(sprites.stableGym_treadmillBehindLeft, 42, 35)]},
		{ mixins: [ mixDraw(sprites.stableGym_treadmillTopLeft, 44, 23)], offset: { y: 18}},
		{ mixins: [ mixAnimation(sprites.stableGym_treadmillAnimatedLeft, 6, 19, 1)] },
	]),
	treadMillColliders,
);

export const stableGymTreadmillTopRight = doodad(n('stableGymTreadmillTopRight'), sprites.stableGym_treadmillTopRight, 1, 24, 0, mixColliderRect(-12, 0, 96, 7));
export const stableGymTreadmillBehindRight = doodad(n('stableGymTreadmillBehindRight'), sprites.stableGym_treadmillBehindRight, 0, 34, 0,
	mixColliders(
		collider(-11, 3, 96, 2),
		collider(46, 8, 39, 12),
	));
export const stableGymTreadmillFloorRight = doodad(n('stableGymTreadmillFloorRight'), sprites.stableGym_treadmillFloorRight, 1, -7, 0);
export const stableGymTreadmillAnimated1Right = registerMix(n('stableGymTreadmillAnimated1Right'), mixAnimation(sprites.stableGym_treadmillAnimatedRight, 12, 23, -7));
export const stableGymTreadmillAnimated2Right = registerMix(n('stableGymTreadmillAnimated2Right'), mixAnimation(sprites.stableGym_treadmillAnimatedRight, 6, 23, -7));


///for flip
export const stableGymTreadmillTop = doodad(n('stableGymTreadmillTop'), sprites.stableGym_treadmillTop, 0, 24, 0, mixColliderRect(-10, 0, 96, 7));
export const stableGymTreadmillBehind = doodad(n('stableGymTreadmillBehind'), sprites.stableGym_treadmillBehind, 0, 34, 0,
	mixColliders(
		collider(-10, 3, 96, 2),
		collider(-10, 8, 39, 12),
	));
export const stableGymTreadmillFloor = doodad(n('stableGymTreadmillFloor'), sprites.stableGym_treadmillFloor, 0, -7, 0);
export const stableGymTreadmillAnimated1 = registerMix(n('stableGymTreadmillAnimated1'), mixAnimation(sprites.stableGym_treadmillAnimated, 12, 0, -7));
export const stableGymTreadmillAnimated2 = registerMix(n('stableGymTreadmillAnimated2'), mixAnimation(sprites.stableGym_treadmillAnimated, 6, 0, -7));


export const stableGymCarpet1 = doodad(n('stableGymCarpet1'), sprites.stableGym_carpet1, 0, -8, 0);
export const stableGymCarpet2 = doodad(n('stableGymCarpet2'), sprites.stableGym_carpet2, 0, -8, 0);
export const stableGymCarpet3 = doodad(n('stableGymCarpet3'), sprites.stableGym_carpet3, 0, -8, 0);
export const stableGymTreadmillTowel = doodad(n('stableGymTreadmillTowel'), sprites.stableGym_treadmillTowel, -33, 24, 0, mixOrder(1));
export const stableGymWeight1 = doodad(n('stableGymWeight1'), sprites.stableGym_weight1, 18, 30, 0, mixColliderRect(-26, -2, 54, 20));
export const stableGymWeight2Table = doodad(n('stableGymWeight2Table'), sprites.stableGym_weight2table, 11, 8, 0, mixColliderRect(-19, -1, 38, 46));
export const stableGymWeight2Weight = doodad(n('stableGymWeight2Weight'), sprites.stableGym_weight2weight, 30, 30, 0, mixColliderRect(-38, -8, 82, 16));

export const stablePoolLadder = doodad(n('stablePoolLadder'), sprites.stablePool_ladder, 0, 5, 0, mixOrder(1));

export const stablePoolWatertileLeft = doodad(n('stablePoolWatertileLeft'), sprites.stablePool_watertileLeft, 0, -12, 0, mixOrder(-1));
export const stablePoolWatertileRight = doodad(n('stablePoolWatertileRight'), sprites.stablePool_watertileRight, 0, -12, 0, mixOrder(-1));

export const stablePoolKrug1 = doodad(n('stablePoolKrug1'), sprites.stablePool_krug1, 12, 8, 0, mixOrder(1));
export const stablePoolKrug2 = doodad(n('stablePoolKrug2'), sprites.stablePool_krug1, 12, 8, 1, mixOrder(1));
export const stablePoolPuddle1 = doodad(n('stablePoolPuddle1'), sprites.stablePool_puddle1, 0, -6, 0, mixOrder(1));
export const stablePoolPuddle2 = doodad(n('stablePoolPuddle2'), sprites.stablePool_puddle2, 0, -6, 0, mixOrder(1));
export const stablePoolHooks = doodad(n('stablePoolHooks'), sprites.stablePool_hooks, -2, 35, 0, mixOrder(1));
export const stablePoolNotes1 = doodad(n('stablePoolNotes1'), sprites.stablePool_notes1, -6, 48, 0, mixOrder(1));
export const stablePoolNotes2 = doodad(n('stablePoolNotes2'), sprites.stablePool_notes2, -1, 43, 0, mixOrder(1));
export const stablePoolSignWetFloor = doodad(n('stablePoolSignWetFloor'), sprites.stablePool_signWetFloor, 10, 14, 0, mixColliderRect(-16, 1, 32, 11));
export const stablePoolTowel1 = doodad(n('stablePoolTowel1'), sprites.stablePool_towel1, 9, 4, 0, mixOrder(2));
export const stablePoolTowel1Tall = doodad(n('stablePoolTowel1Tall'), sprites.stablePool_towel1, 9, 12, 0, mixOrder(2));
export const stablePoolTowel2 = doodad(n('stablePoolTowel2'), sprites.stablePool_towel2, 14, -6, 0, mixOrder(2));
export const stablePoolTowel2Tall = doodad(n('stablePoolTowel2Tall'), sprites.stablePool_towel2, 14, 8, 0, mixOrder(2));
export const stablePoolTowel3 = doodad(n('stablePoolTowel3'), sprites.stablePool_towel3, 8, 2, 0, mixOrder(2));

const stablePipesCollider = mixColliderRect(5, 0, 21, 8);
export const stablePipes1 = doodad(n('stablePipes1'), sprites.stablePipes_pipes1, -7, 54, 0, stablePipesCollider, mixOrder(5));
export const stablePipes2 = doodad(n('stablePipes2'), sprites.stablePipes_pipes2, 2, 72, 0, mixColliderRect(-4, 0, 39, 8), mixOrder(5));
export const stablePipes3 = doodad(n('stablePipes3'), sprites.stablePipes_pipes3, -5, 71, 0, stablePipesCollider, mixOrder(5));
export const stablePipes4 = doodad(n('stablePipes4'), sprites.stablePipes_pipes4, -10, 71, 0, stablePipesCollider, mixOrder(5));
export const stablePipes5 = doodad(n('stablePipes5'), sprites.stablePipes_pipes5, -3, 62, 0, mixColliderRect(5, 0, 21, 4), mixOrder(5));
export const stablePipesHorizontal = doodad(n('stablePipesHorizontal'), sprites.stablePipes_pipesHorizontal, 15, 60, 0, mixOrder(5));
export const stablePipesVentilation = doodad(n('stablePipesVentilation'), sprites.stablePipes_pipeVentilation, 18, 60, 0, mixOrder(5));
export const stablePipesVentilationZig = doodad(n('stablePipesVentilationZig'), sprites.stablePipes_pipeVentilationZig, 18, 66, 0, mixOrder(5));
export const stablePipesVentilationCorner1 = doodad(n('stablePipesVentilationCorner1'), sprites.stablePipes_pipeVentilationCorner1, 12, 68, 0, mixOrder(5));
export const stablePipesVentilationCorner2 = doodad(n('stablePipesVentilationCorner2'), sprites.stablePipes_pipeVentilationCorner2, 12, 62, 0, mixOrder(5));

export const stableDrain1 = doodad(n('stableDrain1'), sprites.stablePipes_drain1, 12, -7, 0);
export const stableDrain2 = doodad(n('stableDrain2'), sprites.stablePipes_drain2, 6, -6, 0);

export const stablePoolWatertile = doodad(n('stablePoolWatertile'), sprites.stablePool_watertile, 0, -19, 0, mixOrder(-1));

// export const stablePoolWatertile = doodad(n('stablePoolWatertile'), sprites.stablePool_watertile, 0, -6, 0); master 160213

export const stablePoolWatertileBorder = doodad(n('stablePoolWatertileBorder'), sprites.stablePool_watertileBorder, 1, -6, 0);
export const stablePoolDivingBoard = doodad(n('stablePoolDivingBoard'), sprites.stablePool_divingboard, 0, 2, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixWalkableRect(0, 5, 66, 12));


export const stablePowerArtTable = doodad(n('stablePowerArtTable'), sprites.stablePower_arttable, 0, 24, 0, mixColliderRect(-10, 0, 84, 34));
export const stablePowerArtTableSide = doodad(n('stablePowerArtTableSide'), sprites.stablePower_arttableSide, 14, 27, 0, mixColliderRect(-19, 0, 43, 36));
export const stablePowerGenerator2 = doodad(n('stablePowerGenerator2'), sprites.stablePower2_generator2, 0, 76, 0, mixColliderRect(-12, -34, 108, 48));
export const stablePowerGenerator2b = doodad(n('stablePowerGenerator2b'), sprites.stablePower2_generator2b, 0, 76, 0, mixColliderRect(-12, -34, 108, 48));
export const stablePowerGeneratorGlass = doodad(n('stablePowerGeneratorGlass'), sprites.stablePower2_generatorGlass, -4, 11, 0, mixOrder(2));
export const stablePowerGeneratorGem = registerMix(n('stablePowerGeneratorGem'), mixAnimation(sprites.stablePower_gem, 2, -7, 11), mixOrder(1), mixLight(0xff000080, -7, 0, 100, 100));

export const stablePowerPasteIns = doodad(n('stablePowerPasteIns'), sprites.stablePower2_pasteins, 39, 60, 0, mixColliderRect(-47, -25, 95, 33));
export const stablePowerPasteIn = doodad(n('stablePowerPasteIn'), sprites.stablePower2_pastein, 3, 31, 0, mixColliderRect(-6, -18, 15, 23));
export const stablePowerPasteInSide = doodad(n('stablePowerPasteInSide'), sprites.stablePower2_pasteinSide, 14, 18, 0, mixColliderRect(-17, -6, 34, 9));

export const stablePowerGeneratorMonitor = doodad(n('stablePowerGeneratorMonitor'), sprites.stablePower2_monitor, 74, 111, 0, mixColliders(
	collider(-84, -63, 147, 64),
	collider(59, -31, 10, 20),
	collider(-58, 0, 109, 6),
	collider(-18, 6, 54, 10),
));
export const stablePowerGeneratorMonitorB = doodad(n('stablePowerGeneratorMonitorB'), sprites.stablePower2_monitorb, 74, 111, 0, mixColliders(
	collider(-84, -63, 147, 64),
	collider(59, -31, 10, 20),
	collider(-58, 0, 109, 6),
	collider(-18, 6, 54, 10),
));
export const stablePowerGeneratorMonitorScan = registerMix(n('stablePowerGeneratorMonitorScan'),
	mixAnimation(sprites.stablePower2_monitorScan, 6, 4, 40), mixOrder(2));

export const stablePowerGenerator1 = doodad(n('stablePowerGenerator1'), sprites.stablePower_generator1, 48, 80, 0,
	mixColliders(
		collider(-58, -31, 111, 39),
		collider(-47, 8, 67, 12)
	));

export const stablePowerPipe = doodad(n('stablePowerPipe'), sprites.stablePower_pipe, -9, 56, 0, mixColliderRect(6, -3, 18, 14), mixOrder(1));
export const stablePowerTerminal = doodad(n('stablePowerTerminal'), sprites.stablePower_terminal, 19, 56, 0, mixColliderRect(-24, -19, 54, 24),
	//mixChildrenDraw([
	//	{ drawMix: mixAnimation(sprites.stablePower_terminalScan, 24, 6, 20)},
	//]));
);
export const stablePowerTerminalPipes = doodad(n('stablePowerTerminalPipes'), sprites.stablePower_terminalPipes, 12, 64, 0, mixColliderRect(-17, -19, 39, 30));
export const stablePowerTerminalScan = registerMix(n('stablePowerTerminalScan'),
	mixAnimation(sprites.stablePower_terminalScan, 6, 14, 40), mixOrder(2));
export const stablePowerTerminalPixels = registerMix(n('stablePowerTerminalPixels'),
	mixAnimation(sprites.stablePower_terminalPixels, 6, -6, 40), mixOrder(2));

export const stablePowerMainframe = doodad(n('stablePowerMainframe'), sprites.stablePower_mainframe, 76, 82, 0, mixColliderRect(-88, -16, 174, 21));
export const stablePowerMainframe2 = doodad(n('stablePowerMainframe2'), sprites.stablePower_mainframe2, 11, 75, 0, mixColliderRect(-20, -11, 41, 16));
export const stablePowerMainframeRed = registerMix(n('stablePowerMainframeRed'), mixAnimation(sprites.stablePower_mainframeRed, 6, 0, 41), mixOrder(1));
export const stablePowerMainframeTerminal = registerMix(n('stablePowerMainframeTerminal'), mixAnimation(sprites.stablePower_mainframeTerminal, 6, 24, 20), mixOrder(1));
export const stablePowerMainframe2Red = registerMix(n('stablePowerMainframe2Red'), mixAnimation(sprites.stablePower_mainframe2Red, 2, 8, 53), mixOrder(1));
export const stablePowerMainframe2Red2 = registerMix(n('stablePowerMainframe2Red2'), mixAnimation(sprites.stablePower_mainframe2Red, 1, 8, 53), mixOrder(1));
export const stablePowerMainframe2RedOffline = doodad(n('stablePowerMainframe2RedOffline'), sprites.stablePower_mainframe2RedOffline, 8, 53, 0, mixOrder(1));

export const stableCans1A = doodad(n('stableCans1A'), sprites.shelter$cans_cans1, 17, 61, 2, mixOrder(1));
export const stableCans1B = doodad(n('stableCans1B'), sprites.shelter$cans_cans1Stable1, 17, 61, 0, mixOrder(1));
export const stableCans2A = doodad(n('stableCans2A'), sprites.shelter$cans_cans2, 17, 41, 2, mixOrder(1));
export const stableCans2B = doodad(n('stableCans2B'), sprites.shelter$cans_cans2Stable1, 17, 41, 0, mixOrder(1));
export const stableCans3A = doodad(n('stableCans3A'), sprites.shelter$cans_cans3, 17, 22, 2, mixOrder(1));
export const stableCans3B = doodad(n('stableCans3B'), sprites.shelter$cans_cans3Stable1, 17, 22, 0, mixOrder(1));
export const stableCans4A = doodad(n('stableCans4A'), sprites.shelter$cans_cans4Stable1, 22, 63, 0, mixOrder(1));
export const kuler = doodad(n('kuler'), sprites.kuler, 11, 53, 0, mixColliderRect(-17, -12, 34, 16), mixInteract(-10, -53, 20, 54, 1));
