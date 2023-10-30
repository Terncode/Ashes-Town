import * as sprites from '../../../generated/sprites';
import { EntityFlags, ColorShadow, InteractAction } from '../../interfaces/interfaces';
import { mixPickable, mixFlags, mixAnimation, mixColliderRect, mixInteract, mixInteractAction, mixOrder } from '../mixins';
import { collectable, n, doodad, collectableInteractive, registerMix } from '../register';

const applePickable = mixPickable(29, 47);
export const apple = collectable(n('apple'), sprites.foodFruit_appleleaf, 0, applePickable, mixFlags(EntityFlags.Usable));
export const apple2 = collectable(n('apple-2'), sprites.foodFruit_apple, 0, applePickable, mixFlags(EntityFlags.Usable));
export const appleGreen = collectable(n('apple-green'), sprites.foodFruit_appleleaf, 1, applePickable, mixFlags(EntityFlags.Usable));
export const appleGreen2 = collectable(n('apple-green-2'), sprites.foodFruit_apple, 1, applePickable, mixFlags(EntityFlags.Usable));

const orangePickable = mixPickable(30, 47);
export const orange = collectable(n('orange'), sprites.foodFruit_orangeleaf, 0, orangePickable, mixFlags(EntityFlags.Usable));
export const orange2 = collectable(n('orange-2'), sprites.foodFruit_orange, 0, orangePickable, mixFlags(EntityFlags.Usable));

export const pear = collectable(n('pear'), sprites.foodFruit_pear, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));

export const banana = collectable(n('banana'), sprites.foodFruit_banana, 0, mixPickable(31, 45), mixFlags(EntityFlags.Usable));

const lemonPickable = mixPickable(31, 45);
export const lemon = collectable(n('lemon'), sprites.foodFruit_lemon, 0, lemonPickable, mixFlags(EntityFlags.Usable));
export const lime = collectable(n('lime'), sprites.foodFruit_lemon, 1, lemonPickable, mixFlags(EntityFlags.Usable));

const carrotPalette = 1;
export const carrot1 = doodad(n('carrot-1'), sprites.carrot_1, 4, 9, carrotPalette, collectableInteractive);
export const carrot1b = doodad(n('carrot-1b'), sprites.carrot_1b, 4, 9, carrotPalette, collectableInteractive);
export const carrot2 = doodad(n('carrot-2'), sprites.carrot_2, 4, 9, carrotPalette);
export const carrot2b = doodad(n('carrot-2b'), sprites.carrot_2b, 4, 9, carrotPalette);
export const carrot3 = doodad(n('carrot-3'), sprites.carrot_3, 4, 9, carrotPalette);
export const carrot4 = doodad(n('carrot-4'), sprites.carrot_4, 4, 9, carrotPalette);
export const carrotHeld = doodad(n('carrot-held'), sprites.carrot_hold, 8, 4, carrotPalette, mixPickable(32, 45), mixFlags(EntityFlags.Usable));

const grapesPickable = mixPickable(31, 56);

export const grapePurple = collectable(n('grape-purple'), sprites.grapes_one, 0, mixPickable(29, 43), mixFlags(EntityFlags.Usable));
export const grapeGreen = collectable(n('grape-green'), sprites.grapes_one, 1, mixPickable(29, 43), mixFlags(EntityFlags.Usable));

function grapes(name: string, sprite: ColorShadow, palette: number) {
	return doodad(name, sprite, 5, 15, palette, collectableInteractive, grapesPickable, mixFlags(EntityFlags.Usable));
}

export const grapesPurple = [
	grapes(n('grapes-purple-1'), sprites.grapes_1, 0),
	grapes(n('grapes-purple-2'), sprites.grapes_2, 0),
	grapes(n('grapes-purple-3'), sprites.grapes_3, 0),
	grapes(n('grapes-purple-4'), sprites.grapes_4, 0),
	grapes(n('grapes-purple-5'), sprites.grapes_5, 0),
	grapes(n('grapes-purple-6'), sprites.grapes_6, 0),
	grapes(n('grapes-purple-7'), sprites.grapes_7, 0),
];

export const grapesGreen = [
	grapes(n('grapes-green-1'), sprites.grapes_1, 1),
	grapes(n('grapes-green-2'), sprites.grapes_2, 1),
	grapes(n('grapes-green-3'), sprites.grapes_3, 1),
	grapes(n('grapes-green-4'), sprites.grapes_4, 1),
	grapes(n('grapes-green-5'), sprites.grapes_5, 1),
	grapes(n('grapes-green-6'), sprites.grapes_6, 1),
	grapes(n('grapes-green-7'), sprites.grapes_7, 1),
];

export const mango = collectable(n('mango'), sprites.foodFruit_mango, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));

export const candyCane1 = collectable(n('candy-cane-1'), sprites.candy_candyCane1, 0, mixPickable(30, 46), mixFlags(EntityFlags.Usable)); // horizontal
export const candyCane2 = collectable(n('candy-cane-2'), sprites.candy_candyCane2, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable)); // vertical
export const cookie = collectable(n('cookie'), sprites.candy_cookie, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const candy = collectable(n('candy'), sprites.mintal, 0, mixPickable(30, 51));
export const candy1 = collectable(n('candy1'), sprites.mintal1, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const candy2 = collectable(n('candy2'), sprites.mintal2, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const cookiePony = collectable(n('cookie-pony'), sprites.candy_cookiePony, 0, mixPickable(30, 45), mixFlags(EntityFlags.Usable));
export const peach = collectable(n('peach'), sprites.testing3_peach, 1, applePickable);


export const bowl1 = doodad(n('bowl1'), sprites.food_bowl1, 10, 18, 0);
export const bowl2 = doodad(n('bowl2'), sprites.food_bowl2, 10, 18, 0);
export const bowl2Tall = doodad(n('bowl2Tall'), sprites.food_bowl2, 10, 31, 0, mixOrder(1));
export const bowl3 = doodad(n('bowl3'), sprites.food_bowl3, 10, 18, 0);
export const bowl4 = doodad(n('bowl4'), sprites.food_bowl4, 12, 18, 0);

export const chickenplate1 = doodad(n('chickenplate1'), sprites.food2_chicken1, 10, 7, 0);

export const chicken1held = collectable(n('chicken1held'), sprites.food2_chicken1held, 0, mixPickable(26, 45), mixFlags(EntityFlags.Usable));
export const chicken1held2 = collectable(n('chicken1held2'), sprites.food2_chicken1held2, 0, mixPickable(26, 45), mixFlags(EntityFlags.Usable));
export const chicken1held3 = collectable(n('chicken1held3'), sprites.food2_chicken1held3, 0, mixPickable(26, 45), mixFlags(EntityFlags.Usable));
export const chicken1eaten = collectable(n('chicken1eaten'), sprites.food2_chicken1eaten, 0, mixPickable(29, 44));

export const potato = collectable(n('potato'), sprites.food3_potato, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const radish = collectable(n('radish'), sprites.food3_radish, 0, mixPickable(32, 48), mixFlags(EntityFlags.Usable));
export const pumpkinSlice = collectable(n('pumpkinSlice'), sprites.food3_pumpkin, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));

export const soup1 = doodad(n('soup1'), sprites.food_soup1, 9, 0, 0);
export const soup1Tall = doodad(n('soup1Tall'), sprites.food_soup1, 9, 32, 0);
export const soup1Tall2 = doodad(n('soup1Tall2'), sprites.food_soup1, 9, 47, 0);
export const pie1 = doodad(n('pie1'), sprites.food_pie1, 8, 2, 0);
export const cookies1 = doodad(n('cookies1'), sprites.food_cookies, 9, 1, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie1),
	mixInteract(-8, 0, 18, 14));
export const cookies1Tall = doodad(n('cookies1Tall'), sprites.food_cookies, 9, 12, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie1),
	mixInteract(-8, -11, 18, 14));
export const cookies1Tall2 = doodad(n('cookies1Tall2'), sprites.food_cookies, 9, 35, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie1),
	mixInteract(-8, -34, 18, 14));

export const muffin1 = collectable(n('muffin1'), sprites.food_muffin1, 0, mixPickable(29, 47), mixFlags(EntityFlags.Usable));
export const muffin1tall = doodad(n('muffin1-tall'), sprites.food_muffin1, 3, 64, 0);
export const salad1 = doodad(n('salad1'), sprites.food_salad1, 9, 0, 0);

export const sgushenka = collectable(n('sgushenka'), sprites.food3_sgushenkaHeld, 0, mixPickable(31, 50));
export const sgushenkaPlaced = doodad(n('sgushenkaPlaced'), sprites.food3_sgushenka, 3, 9, 0);
export const mre1 = collectable(n('mre1'), sprites.food3_mreheld, 0, mixPickable(32, 51), mixFlags(EntityFlags.Usable));

export const stick1empty = collectable(n('stick1empty'), sprites.meat_stick1empty, 0, mixPickable(24, 45));
export const stick2empty = collectable(n('stick2empty'), sprites.meat_stick2empty, 0, mixPickable(26, 45));
export const stick1meat1 = collectable(n('stick1meat1'), sprites.meat_stick1meat1, 0, mixPickable(24, 45), mixFlags(EntityFlags.Usable));
export const stick2meat1 = collectable(n('stick2meat1'), sprites.meat_stick2meat1, 0, mixPickable(25, 45), mixFlags(EntityFlags.Usable));
export const stick1meat2 = collectable(n('stick1meat2'), sprites.meat_stick1meat1, 1, mixPickable(24, 45), mixFlags(EntityFlags.Usable));
export const stick2meat2 = collectable(n('stick2meat2'), sprites.meat_stick2meat1, 1, mixPickable(25, 45), mixFlags(EntityFlags.Usable));

export const pizzaHeld0 = collectable(n('pizzaHeld0'), sprites.pizza_pizza, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const pizzaHeld1 = collectable(n('pizzaHeld1'), sprites.pizza_pizzaMeat, 0, mixPickable(31, 52), mixFlags(EntityFlags.Usable));
export const pizzaHeld2 = collectable(n('pizzaHeld2'), sprites.pizza_pizzaPineapple, 0, mixPickable(31, 52), mixFlags(EntityFlags.Usable));
export const pizzaHeld3 = collectable(n('pizzaHeld3'), sprites.pizza_pizzaSpoiled, 0, mixPickable(31, 52), mixFlags(EntityFlags.Usable));

export const pizzaBoxMeat = doodad(n('pizzaBoxMeat'), sprites.pizza_pizzaBoxMeat, 17, 15, 0,
	mixColliderRect(-15, -11, 31, 23, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-15, -11, 31, 16, 2));

export const pizzaBoxPineapple = doodad(n('pizzaBoxPineapple'), sprites.pizza_pizzaBoxPineapple, 17, 15, 0,
	mixColliderRect(-15, -11, 31, 23, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-15, -11, 31, 16, 2));

export const pizzaBoxSpoiled = doodad(n('pizzaBoxSpoiled'), sprites.pizza_pizzaBoxSpoiled, 17, 15, 0,
	mixColliderRect(-15, -11, 31, 23, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-15, -11, 31, 16, 2),
	mixInteractAction(InteractAction.GiveSpoiledPizza));

export const pizzaSpoiledLying = registerMix(n('pizzaSpoiledLying'), mixAnimation(sprites.pizza_pizzaSpoiledLying, 12, 13	, 10),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-14, 4, 24, 12, 1),
	mixInteractAction(InteractAction.GiveSpoiledPizza));

export const gingerbreadhouse = doodad(n('gingerbreadhouse'), sprites.food2_gingerbreadhouse, 14, 19, 0, mixColliderRect(-14, -4, 28, 18, false));
export const croissant1 = doodad(n('croissant1'), sprites.food2_croissant1, 10, 5, 0);
export const croissant1Tall = doodad(n('croissant1Tall'), sprites.food2_croissant1, 10, 20, 0);
export const croissant2 = doodad(n('croissant2'), sprites.food2_croissant2, 10, 5, 0);
export const croissant1held = collectable(n('croissant1held'), sprites.food2_croissant1held, 0, mixPickable(29, 46));
export const croissant2held = collectable(n('croissant2held'), sprites.food2_croissant2held, 0, mixPickable(29, 46));
