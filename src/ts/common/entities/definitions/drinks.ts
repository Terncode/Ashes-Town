import * as sprites from '../../../generated/sprites';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixPickable, mixFlags, mixInteract, mixOrder } from '../mixins';
import { collectable, n, doodad, registerMix } from '../register';

const interactArea = mixInteract(-6, -18, 14, 22, 2);
const interactAreaMugs = mixInteract(-6, -14, 14, 18, 2);
//! Invetory drinks
export const waterInv = collectable(n('water-inv'),
	sprites.drinksNew1$held_water, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));
export const sparklecola1Inv = collectable(n('sparklecola1-inv'),
	sprites.drinksNew1$held_sparklecola, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const drinkpink1Inv = collectable(n('drinkpink1-inv'),
	sprites.drinksNew1$held_sugarbombs, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const drapis1Inv = collectable(n('drapis1-inv'),
	sprites.drinksNew1$held_drapis, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));
export const lemonade2Inv = collectable(n('lemonade2-inv'),
	sprites.drinksNew1$held_lemonade, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const mug1Inv = collectable(n('mug1-inv'),
	sprites.drinksNew1$held_mug, 0, mixPickable(26, 46), mixFlags(EntityFlags.Usable));
export const whiskey1Inv = collectable(n('whiskey1-inv'),
	sprites.drinksNew1$held_whiskey, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));
export const bottle1Inv = collectable(n('bottle1-inv'),
	sprites.drinksNew1$held_beer, 0, mixPickable(29, 46), mixFlags(EntityFlags.Usable));
export const bottle2Inv = collectable(n('bottle2-inv'),
	sprites.drinksNew1$held_beer, 1, mixPickable(29, 46), mixFlags(EntityFlags.Usable));
export const vodka1Inv = collectable(n('vodka1-inv'),
	sprites.drinksNew1$held_vodka, 0, mixPickable(29, 48), mixFlags(EntityFlags.Usable));
export const evergrain1Inv = collectable(n('evergrain1-inv'),
	sprites.drinksNew1$held_evergrain, 0, mixPickable(29, 48), mixFlags(EntityFlags.Usable));
//! FREE held drinks
export const drinkWaterBottleFreeHeld = collectable(n('drinkWaterBottleFreeHeld'),
	sprites.drinksNew1$held_water, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));
export const drinkSparkleColaFreeHeld = collectable(n('drinkSparkleColaFreeHeld'),
	sprites.drinksNew1$held_sparklecola, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const drinkSugarBombsFreeHeld = collectable(n('drinkSugarBombsFreeHeld'),
	sprites.drinksNew1$held_sugarbombs, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const drinkDrapisFreeHeld = collectable(n('drinkDrapisFreeHeld'),
	sprites.drinksNew1$held_drapis, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));
export const drinkLemonadeBottleFreeHeld = collectable(n('drinkLemonadeBottleFreeHeld'),
	sprites.drinksNew1$held_lemonade, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const drinkMugFreeHeld = collectable(n('drinkMugFreeHeld'),
	sprites.drinksNew1$held_mug, 0, mixPickable(26, 46), mixFlags(EntityFlags.Usable));
export const drinkWhiskeyFreeHeld = collectable(n('drinkWhiskeyFreeHeld'),
	sprites.drinksNew1$held_whiskey, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));
export const drinkBeerGreenFreeHeld = collectable(n('drinkBeerGreenFreeHeld'),
	sprites.drinksNew1$held_beer, 0, mixPickable(29, 46), mixFlags(EntityFlags.Usable));
export const drinkBeerBrownFreeHeld = collectable(n('drinkBeerBrownFreeHeld'),
	sprites.drinksNew1$held_beer, 1, mixPickable(29, 46), mixFlags(EntityFlags.Usable));
export const drinkVodkaFreeHeld = collectable(n('drinkVodkaFreeHeld'),
	sprites.drinksNew1$held_vodka, 0, mixPickable(29, 48), mixFlags(EntityFlags.Usable));
export const drinkEvergrainFreeHeld = collectable(n('drinkEvergrainFreeHeld'),
	sprites.drinksNew1$held_evergrain, 0, mixPickable(29, 48), mixFlags(EntityFlags.Usable));

export const drinkGlassEmptyFreeHeld = collectable(n('drinkGlassEmptyFreeHeld'),
	sprites.drinksNew1$held_glass, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const drinkGlassWaterFreeHeld = collectable(n('drinkGlassWaterFreeHeld'),
	sprites.drinksNew1$held_glassFilled, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const drinkGlassLemonadeFreeHeld = collectable(n('drinkGlassLemonadeFreeHeld'),
	sprites.drinksNew1$held_glassFilled, 1, mixPickable(30, 49), mixFlags(EntityFlags.Usable));

//x more = right        y more = down
export const drinkPlateEmpty = collectable(n('drinkPlateEmpty'),
	sprites.food$emptyPlates_plateEmptyHeld, 1, mixPickable(22, 47));
export const drinkPlateSparkleCola = collectable(n('drinkPlateSparkleCola'),
	sprites.drinksNew1$plate_sparklecola, 0, mixPickable(22, 47));
export const drinkPlateWhiskey = collectable(n('drinkPlateWhiskey'),
	sprites.drinksNew1$plate_whiskey, 0, mixPickable(22, 47));
export const drinkPlateBeerGreen = collectable(n('drinkPlateBeerGreen'),
	sprites.drinksNew1$plate_beer, 0, mixPickable(22, 47));
export const drinkPlateBeerBrown = collectable(n('drinkPlateBeerBrown'),
	sprites.drinksNew1$plate_beer, 1, mixPickable(22, 47));
export const drinkPlateVodka = collectable(n('drinkPlateVodka'),
	sprites.drinksNew1$plate_vodka, 0, mixPickable(22, 47));
export const drinkPlateSugarBombs = collectable(n('drinkPlateSugarBombs'),
	sprites.drinksNew1$plate_sugarbombs, 0, mixPickable(22, 47));
export const drinkPlateDrapis = collectable(n('drinkPlateDrapis'),
	sprites.drinksNew1$plate_drapis, 0, mixPickable(22, 47));
export const drinkPlateEvergrain = collectable(n('drinkPlateEvergrain'),
	sprites.drinksNew1$plate_evergrain, 0, mixPickable(22, 47));
export const drinkPlateLemonadeBottle = collectable(n('drinkPlateLemonadeBottle'),
	sprites.drinksNew1$plate_lemonade, 0, mixPickable(22, 47));
export const drinkPlateWaterBottle = collectable(n('drinkPlateWaterBottle'),
	sprites.drinksNew1$plate_water, 0, mixPickable(22, 47));
export const drinkPlateMug = collectable(n('drinkPlateMug'),
	sprites.drinksNew1$plate_mug, 0, mixPickable(22, 47));
export const drinkPlateGlassLemonade = collectable(n('drinkPlateGlassLemonade'),
	sprites.drinksNew1$plate_glassFilled, 1, mixPickable(22, 47));
export const drinkPlateGlassWater = collectable(n('drinkPlateGlassWater'),
	sprites.drinksNew1$plate_glassFilled, 0, mixPickable(22, 47));
export const drinkPlateGlassEmpty = collectable(n('drinkPlateGlassEmpty'),
	sprites.drinksNew1$plate_glass, 0, mixPickable(22, 47));

export const beermug1BarrelInteractible = registerMix(n('beermug1BarrelInteractible'),
	mixInteract(-15, -13, 30, 24, 2));
export const beermug1 = collectable(n('beermug1'),
	sprites.drinksNew1$oldUnchanged_beermugEmpty, 0, mixPickable(27, 49), interactAreaMugs);
export const beermug2 = collectable(n('beermug2'),
	sprites.drinksNew1$oldUnchanged_beermugHalf, 0, mixPickable(27, 49),
	mixFlags(EntityFlags.Usable), interactAreaMugs);
export const beermug3 = collectable(n('beermug3'),
	sprites.drinksNew1$oldUnchanged_beermugFull, 0, mixPickable(27, 49),
	mixFlags(EntityFlags.Usable), interactAreaMugs);


// ! new
export const drinkWorldSparkleCola = doodad(n('drinkWorldSparkleCola'),
	sprites.drinksNew1_sparklecola, 3, 17, 0, mixOrder(1), interactArea);
export const drinkWorldSugarBombs = doodad(n('drinkWorldSugarBombs'),
	sprites.drinksNew1_sugarbombs, 3, 17, 0, mixOrder(1), interactArea);
export const drinkWorldDrapis = doodad(n('drinkWorldDrapis'),
	sprites.drinksNew1_drapis, 3, 17, 0, mixOrder(1), interactArea);
export const drinkWorldLemonadeBottle = doodad(n('drinkWorldLemonadeBottle'),
	sprites.drinksNew1_lemonade, 3, 17, 0, mixOrder(1), interactArea);
export const drinkWorldMug = doodad(n('drinkWorldMug'),
	sprites.drinksNew1_mug, 4, 10, 0, mixOrder(1), interactAreaMugs);
export const drinkWorldWaterBottle = doodad(n('drinkWorldWaterBottle'),
	sprites.drinksNew1_water, 3, 16, 0, mixOrder(1), interactArea);
export const drinkWorldWhiskey = doodad(n('drinkWorldWhiskey'),
	sprites.drinksNew1_whiskey, 3, 14, 0, mixOrder(1), interactArea);
export const drinkWorldBeerGreen = doodad(n('drinkWorldBeerGreen'),
	sprites.drinksNew1_beer, 3, 14, 0, mixOrder(1), interactArea);
export const drinkWorldBeerBrown = doodad(n('drinkWorldBeerBrown'),
	sprites.drinksNew1_beer, 3, 14, 1, mixOrder(1), interactArea);
export const drinkWorldVodka = doodad(n('drinkWorldVodka'),
	sprites.drinksNew1_vodka, 3, 16, 0, mixOrder(1), interactArea);
export const drinkWorldEvergrain = doodad(n('drinkWorldEvergrain'),
	sprites.drinksNew1_evergrain, 3, 16, 0, mixOrder(1), interactArea);

export const drinkWorldGlassLemonade = doodad(n('drinkWorldGlassLemonade'),
	sprites.drinksNew1_glassFilled, 3, 11, 1, mixOrder(1), interactArea);
export const drinkWorldGlassWater = doodad(n('drinkWorldGlassWater'),
	sprites.drinksNew1_glassFilled, 3, 11, 0, mixFlags(EntityFlags.Interactive), mixOrder(1), interactArea);
export const drinkWorldGlassEmpty = doodad(n('drinkWorldGlassEmpty'),
	sprites.drinksNew1_glass, 3, 11, 0, mixOrder(1), interactArea);

//inv sprites centering
//saloon map
