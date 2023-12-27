import * as sprites from '../../../generated/sprites';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixPickable, mixFlags, mixInteract, mixOrder } from '../mixins';
import { saloonTableTaller } from '../quickMix';
import { collectable, n, doodad, registerMix } from '../register';

//drinks
export const sparklecola1 = collectable(n('sparklecola1'), sprites.drinks_sparklecola1, 0, mixPickable(30, 51), mixFlags(EntityFlags.Usable));
export const drinkpink1 = collectable(n('drinkpink1'), sprites.drinks_pink1, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const drapis1 = collectable(n('drapis1'), sprites.drinks_beer1, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));
export const lemonade2 = collectable(n('lemonade2'), sprites.drinks_lemonade, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const mug1 = collectable(n('mug1'), sprites.drinks2_mug1, 0, mixPickable(28, 46), mixFlags(EntityFlags.Usable));
export const mug1Saloon = collectable(n('mug1Saloon'), sprites.drinks2_mug1, 0, mixPickable(28, 46), mixFlags(EntityFlags.Usable));
export const lemonade1held = collectable(n('lemonade1held'), sprites.drinks2_glassLemonade, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable));
export const lemonade1 = doodad(n('lemonade1'), sprites.drinks2_glassLemonade, 2, 7, 0);
export const water2 = doodad(n('water2'), sprites.drinks2_glassWater, 2, 7, 0, mixFlags(EntityFlags.Interactive), mixInteract(-3, -9, 8, 12, 2));
export const water2held = collectable(n('water2held'), sprites.drinks2_glassWater, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable));

export const emptyglass = doodad(n('emptyglass'), sprites.drinks2_glassEmpty, 2, 7, 0);
export const emptyglassHeld = collectable(n('emptyglassHeld'), sprites.drinks2_glassEmpty, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable));

export const water1 = collectable(n('water1'), sprites.drinks_water, 0, mixPickable(30, 51), mixFlags(EntityFlags.Usable));

export const whiskey1 = collectable(n('whiskey1'), sprites.drinks_whiskey1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle1 = collectable(n('bottle1'), sprites.drinks_green1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle2 = collectable(n('bottle2'), sprites.drinks_brown1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const vodka1 = collectable(n('vodka1'), sprites.drinks_vodka1, 0, mixPickable(30, 53), mixFlags(EntityFlags.Usable));
export const evergrain1 = collectable(n('evergrain1'), sprites.drinks_everclear, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));

//Invetory drinks
export const waterInv = collectable(n('water-inv'), sprites.drinks_water, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const sparklecola1Inv = collectable(n('sparklecola1-inv'), sprites.drinks_sparklecola1, 0, mixPickable(30, 51), mixFlags(EntityFlags.Usable));
export const drinkpink1Inv = collectable(n('drinkpink1-inv'), sprites.drinks_pink1, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const drapis1Inv = collectable(n('drapis1-inv'), sprites.drinks_beer1, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));
export const lemonade2Inv = collectable(n('lemonade2-inv'), sprites.drinks_lemonade, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const mug1Inv = collectable(n('mug1-inv'), sprites.drinks2_mug1, 0, mixPickable(28, 44), mixFlags(EntityFlags.Usable));
export const whiskey1Inv = collectable(n('whiskey1-inv'), sprites.drinks_whiskey1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle1Inv = collectable(n('bottle1-inv'), sprites.drinks_green1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle2Inv = collectable(n('bottle2-inv'), sprites.drinks_brown1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const vodka1Inv = collectable(n('vodka1-inv'), sprites.drinks_vodka1, 0, mixPickable(30, 53), mixFlags(EntityFlags.Usable));
export const evergrain1Inv = collectable(n('evergrain1-inv'), sprites.drinks_everclear, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));

export const bowlsparklecola1 = collectable(n('bowlsparklecola1'), sprites.drinksBowls_bowl_sparklecola1, 0, mixPickable(23, 45));
export const bowlwhiskey1 = collectable(n('bowlwhiskey1'), sprites.drinksBowls_bowl_whiskey1, 0, mixPickable(23, 45));
export const bowlbottle1 = collectable(n('bowlbottle1'), sprites.drinksBowls_bowl_green1, 0, mixPickable(23, 45));
export const bowlbottle2 = collectable(n('bowlbottle2'), sprites.drinksBowls_bowl_brown1, 0, mixPickable(23, 45));
export const bowlvodka1 = collectable(n('bowlvodka1'), sprites.drinksBowls_bowl_vodka1, 0, mixPickable(23, 45));
export const bowlempty = collectable(n('bowlempty'), sprites.drinksBowls_bowl, 0, mixPickable(23, 45));
export const bowlpink1 = collectable(n('bowlpink1'), sprites.drinksBowls_bowl_pink1, 0, mixPickable(23, 45));
export const bowldrapis1 = collectable(n('bowldrapis1'), sprites.drinksBowls_bowl_beer1, 0, mixPickable(23, 45));
export const bowlevergrain1 = collectable(n('bowlevergrain1'), sprites.drinksBowls_bowl_everclear, 0, mixPickable(23, 45));
export const bowllemonade2 = collectable(n('bowllemonade2'), sprites.drinksBowls_bowl_lemonade, 0, mixPickable(23, 45));

export const bowlwater1 = collectable(n('bowlwater1'), sprites.drinksBowls_bowl_water, 0, mixPickable(23, 45));

export const bowlmug1 = collectable(n('bowlmug1'), sprites.drinksBowls_bowl_mug, 0, mixPickable(23, 45));
export const bowllemonade1 = collectable(n('bowllemonade1'), sprites.drinksBowls_bowl_glassLemonade, 0, mixPickable(23, 45));


export const sparkleCola1Tall = doodad(n('sparkleCola1Tall'), sprites.drinks_sparklecola1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const sparkleCola1Tall3 = doodad(n('sparkleCola1Tall3'), sprites.drinks_sparklecola1, 2, 40, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const whiskey1Tall = doodad(n('whiskey1Tall'), sprites.drinks_whiskey1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 13, 2), mixOrder(1));
export const bottle1Tall = doodad(n('bottle1Tall'), sprites.drinks_green1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const bottle1Tall3 = doodad(n('bottle1Tall3'), sprites.drinks_green1, 2, 42, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -42, 6, 15, 2), mixOrder(2));
export const bottle2Tall = doodad(n('bottle2Tall'), sprites.drinks_brown1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const vodkaTall = doodad(n('vodkaTall'), sprites.drinks_vodka1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -50, 7, 17, 2), mixOrder(1));
export const drinkpink1Tall = doodad(n('drinkpink1Tall'), sprites.drinks_pink1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const drapis1Tall = doodad(n('drapis1Tall'), sprites.drinks_beer1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const drapis1Tall2 = doodad(n('drapis1Tall2'), sprites.drinks_beer1, 2, 110, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -110, 6, 15, 2), mixOrder(1));
export const lemonade2Tall = doodad(n('lemonade2Tall'), sprites.drinks_lemonade, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 16, 2), mixOrder(1));
export const lemonade2Tall2 = doodad(n('lemonade2Tall2'), sprites.drinks_lemonade, 2, 100, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -100, 6, 15, 2), mixOrder(1));
export const mug1Tall1 = doodad(n('mug1Tall1'), sprites.drinks2_mug1, 2, 45, 0, mixInteract(-4, -46, 14, 13, 2), mixOrder(1));
export const mug1Tall2 = doodad(n('mug1Tall2'), sprites.drinks2_mug1, 2, 22, 0, mixInteract(-4, -23, 14, 13, 2), mixOrder(1));
export const lemonade1Tall1 = doodad(n('lemonade1Tall1'), sprites.drinks2_glassLemonade, 2, 47, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -49, 8, 13, 2), mixOrder(1));
export const evergrain1Tall = doodad(n('evergrain1Tall'), sprites.drinks_everclear, 2, 51, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -51, 8, 16, 2), mixOrder(1));
export const evergrain1Tall2 = doodad(n('evergrain1Tall2'), sprites.drinks_everclear, 2, 85, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -85, 8, 16, 2), mixOrder(1));
export const water1Tall = doodad(n('water1Tall'), sprites.drinks_water, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));

export const sparkleCola1Tall2 = doodad(n('sparkleCola1Tall2'), sprites.drinks_sparklecola1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));
export const whiskey1Tall2 = doodad(n('whiskey1Tall2'), sprites.drinks_whiskey1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 13, 2), mixOrder(1));
export const bottle1Tall2 = doodad(n('bottle1Tall2'), sprites.drinks_green1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));
export const bottle2Tall2 = doodad(n('bottle2Tall2'), sprites.drinks_brown1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));
export const vodkaTall2 = doodad(n('vodkaTall2'), sprites.drinks_vodka1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));

export const bottle1TallB = doodad(n('bottle1TallB'), sprites.drinks_green1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -50 + saloonTableTaller, 17, 15, 2), mixOrder(1));
export const bottle2TallB = doodad(n('bottle2TallB'), sprites.drinks_brown1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -50 + saloonTableTaller, 17, 15, 2), mixOrder(1));
export const whiskey1TallB = doodad(n('whiskey1TallB'), sprites.drinks_whiskey1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -24, 17, 16, 2), mixOrder(1));
export const vodkaTallB = doodad(n('vodkaTallB'), sprites.drinks_vodka1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-8, -50 + saloonTableTaller, 18, 17, 2), mixOrder(1));
export const sparkleCola1TallB = doodad(n('sparkleCola1TallB'), sprites.drinks_sparklecola1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -50 + saloonTableTaller, 17, 15, 2), mixOrder(1));
export const lemonade2TallB = doodad(n('lemonade2TallB'), sprites.drinks_lemonade, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -50 + saloonTableTaller, 17, 16, 2), mixOrder(1));
export const drinkpink1TallB = doodad(n('drinkpink1TallB'), sprites.drinks_pink1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -50 + saloonTableTaller, 17, 15, 2), mixOrder(1));
export const drapis1TallB = doodad(n('drapis1TallB'), sprites.drinks_beer1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -50 + saloonTableTaller, 17, 15, 2), mixOrder(1));
export const mug1TallB = doodad(n('mug1TallB'), sprites.drinks2_mug1, 2, 45 - saloonTableTaller, 0, mixInteract(-5, -47 + saloonTableTaller, 17, 13, 2), mixOrder(1));
export const lemonade1TallB = doodad(n('lemonade1TallB'), sprites.drinks2_glassLemonade, 2, 47 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-8, -49 + saloonTableTaller, 19, 13, 2), mixOrder(1));
export const evergrain1TallB = doodad(n('evergrain1TallB'), sprites.drinks_everclear, 2, 51 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-8, -51 + saloonTableTaller, 19, 16, 2), mixOrder(1));
export const water1TallB = doodad(n('water1TallB'), sprites.drinks_water, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-7, -50 + saloonTableTaller, 17, 15, 2), mixOrder(1));
export const beermug1TallB = doodad(n('beermug1TallB'), sprites.drinks2_beermugEmpty, 0, 47 - saloonTableTaller, 0, mixInteract(-3, -47 + saloonTableTaller, 19, 13));
export const beermug2TallB = doodad(n('beermug2TallB'), sprites.drinks2_beermugHalf, 0, 47 - saloonTableTaller, 0, mixInteract(-3, -47 + saloonTableTaller, 19, 13));
export const beermug3TallB = doodad(n('beermug3TallB'), sprites.drinks2_beermugFull, 0, 47 - saloonTableTaller, 0, mixInteract(-3, -47 + saloonTableTaller, 19, 13));


export const beermug1TallBarrel1 = doodad(n('beermug1TallBarrel1'), sprites.drinks2_beermugEmpty, -11, 65, 0, mixOrder(1));
export const beermug1TallBarrel2 = doodad(n('beermug1TallBarrel2'), sprites.drinks2_beermugEmpty, 0, 59, 0, mixOrder(2));
export const beermug1BarrelInteractible = registerMix(n('beermug1BarrelInteractible'), mixInteract(-15, -13, 30, 24, 2));
export const beermug1 = collectable(n('beermug1'), sprites.drinks2_beermugEmpty, 0, mixPickable(27, 49));
export const beermug2 = collectable(n('beermug2'), sprites.drinks2_beermugHalf, 0, mixPickable(27, 49), mixFlags(EntityFlags.Usable));
export const beermug3 = collectable(n('beermug3'), sprites.drinks2_beermugFull, 0, mixPickable(27, 49), mixFlags(EntityFlags.Usable));
export const beermug1Tall1 = doodad(n('beermug1Tall1'), sprites.drinks2_beermugEmpty, 0, 47, 0, mixInteract(0, -47, 13, 13));
export const beermug2Tall1 = doodad(n('beermug2Tall1'), sprites.drinks2_beermugHalf, 0, 47, 0, mixInteract(0, -47, 13, 13));
export const beermug3Tall1 = doodad(n('beermug3Tall1'), sprites.drinks2_beermugFull, 0, 47, 0, mixInteract(0, -47, 13, 13));
