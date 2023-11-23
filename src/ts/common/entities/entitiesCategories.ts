import { Entity } from '../interfaces/interfaces';
import { DefinedLocalization } from '../localization';
import * as definitions from './definitions/index';

export interface ColorVariants {
	variants: RandomVariants[];
}
export interface RandomVariants {
	randoms: Entity['type'][];
}

export interface Placable {
	name: string;
	types: number[];
}

export const medicalCabinetItems = [
	definitions.syringered,
	definitions.syringeorange,
	definitions.syringeblue,
	definitions.syringegreen,
	definitions.potionred,
	definitions.potionorange,
	definitions.potionmagenta,
	definitions.potionpurple,
	definitions.potiongreen,
	definitions.clipboardheld,
];


export const edibles = [
	{ type: definitions.apple.type, text: 'Apple (red)', textMobile: 'Apple (red)' },
	{ type: definitions.appleGreen.type, text: 'Apple (green)', textMobile: 'Apple (green)' },
	{ type: definitions.orange.type, text: 'Orange', textMobile: 'Orange' },
	{ type: definitions.pear.type, text: 'Pear', textMobile: 'Pear' },
	{ type: definitions.mango.type, text: 'Mango', textMobile: 'Mango' },
	{ type: definitions.banana.type, text: 'Banana', textMobile: 'Banana' },
	{ type: definitions.lemon.type, text: 'Lemon', textMobile: 'Lemon' },
	{ type: definitions.lime.type, text: 'Lime', textMobile: 'Lime' },
	{ type: definitions.carrotHeld.type, text: 'Carrot', textMobile: 'Carrot' },
	{ type: definitions.grapesGreen[0].type, text: 'Grape (green)', textMobile: 'Grape (green)' },
	{ type: definitions.grapesPurple[0].type, text: 'Grape (purple)', textMobile: 'Grape (purple)' },
	{ type: definitions.cookie.type, text: 'Cookie (1)', textMobile: 'Cookie (1)' },
	{ type: definitions.cookiePony.type, text: 'Cookie (2)', textMobile: 'Cookie (2)' },
	{ type: definitions.candyCane1.type, text: 'Candy cane (1)', textMobile: 'Candy cane (1)' },
	{ type: definitions.candyCane2.type, text: 'Candy cane (2)', textMobile: 'Candy cane (2)' },
	{ type: definitions.muffin1.type, text: 'Muffin', textMobile: 'Muffin' },
	{ type: definitions.pizzaHeld1.type, text: 'Pizza (1)', textMobile: 'Pizza (1)' },
	{ type: definitions.pizzaHeld2.type, text: 'Pizza (2)', textMobile: 'Pizza (2)' },
	{ type: definitions.sparklecola1.type, text: 'Sparkle-Cola', textMobile: 'Sparkle-Cola' },
	{ type: definitions.drinkpink1.type, text: '"Sugar Bomb"', textMobile: '"Sugar Bomb"' },
	{ type: definitions.drapis1.type, text: '"Drapis"', textMobile: '"Drapis"' },
	{ type: definitions.lemonade2.type, text: 'Bottled lemonade', textMobile: 'Bottled lemonade' },
	{ type: definitions.sgushenka.type, text: 'Condensed milk', textMobile: 'Condensed milk' },
	{ type: definitions.mre1.type, text: 'MRE', textMobile: 'MRE' },
	{ type: definitions.chicken1held.type, text: 'Chicken', textMobile: 'Chicken' },
	{ type: definitions.potato.type, text: 'Potato', textMobile: 'Potato' },
	{ type: definitions.radish.type, text: 'Radish', textMobile: 'Radish' },
	{ type: definitions.pumpkinSlice.type, text: 'Pumpkin', textMobile: 'Pumpkin' },
];

// tree helpers

export const stashEntities = [
	definitions.rose, definitions.cookie, definitions.cookiePony, definitions.letter, definitions.rope,
];

export const placeableMapEntities: { type: number; name: string; }[] = [
	{ type: definitions.campfireOn.type, name: 'Campfire (lit)' },
	{ type: definitions.campfireOff.type, name: 'Campfire (unlit)' },
];

export const fruits = [
	//definitions.apple,
	//definitions.apple2,
	//definitions.appleGreen,
	//definitions.appleGreen2,
	definitions.orange,
	//definitions.pear,
	definitions.banana,
	//definitions.lemon,
	//definitions.lime,
	//definitions.carrotHeld,
	//definitions.mango,
	definitions.grapesGreen[0],
	definitions.grapesPurple[0],
];

interface Tools {
	type: number;
	text: number;
	textMobile: number;
}

export const tools: Tools[] = [];

if (SERVER) {
	tools.push({
		type: definitions.placeEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Hammer: place object\nUse [mouse wheel] to switch objects\nUse [spacebar] to switch type\nHold [shift] to clone objects\nHold [ctrl] to move objects',
			ru: 'Молоток: установка предметов\nИспользуйте [колесо мыши] чтобы сменить предмет\nИспользуйте [пробел] чтобы изменить вид предмета\nУдерживайте [ctrl] чтобы двигать предметы',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Hammer: place object',
			ru: 'Молоток: установка предметов',
		}),
	},
	{
		type: definitions.colorEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Screwdriver: change object type\nHold [shift] to switch to previous type',
			ru: 'Отвёртка: сменить вид предмета\nУдерживайте [shift] чтобы выбрать предыдущий вид',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Screwdriver: change object',
			ru: 'Отвёртка: сменить вид предмета',
		}),
	},
	{
		type: definitions.moveEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Crowbar: move object',
			ru: 'Лом: переместить предмет',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Crowbar: move object',
			ru: 'Лом: переместить предмет',
		}),
	},
	{
		type: definitions.cloneEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Wand: clone object\nPress [spacebar] when cloning to switch type',
			ru: 'Волшебная палочка: клонирование объектов\nНажмите [пробел] во время клонирования чтобы изменить вид предмета',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Wand: clone object',
			ru: 'Волшебная палочка: клонирование объектов',
		}),
	},
	{
		type: definitions.removeEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Broom: remove object\nHold [shift] to clone objects\nHold [ctrl] to move objects',
			ru: 'Метла: удалить предмет\nУдерживайте [shift] чтобы клонировать объект\nУдерживайте [ctrl] чтобы двигать предмет',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Broom: remove object',
			ru: 'Метла: удалить предмет',
		}),
	},
	{
		type: definitions.changeTileTool.type,
		text: DefinedLocalization.define({
			default: 'Shovel: change floor\nUse [mouse wheel] to switch floor type\nUse [shift] to pick floor type',
			ru: 'Лопата: изменение пола\nИспользуйте [колесо мыши] чтобы изменить тип пола\nИспользуйте [shift+клик] чтобы скопировать тип пола',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Shovel: change floor',
			ru: 'Лопата: изменение пола',
		}),
	},
	{
		type: definitions.changeWallsTool.type,
		text: DefinedLocalization.define({
			default: 'Saw: place & remove walls\nuse [mouse wheel] to switch wall type\nDrag selection to place or remove wall section',
			ru: 'Пила: установка и удаление стен\nИспользуйте [колесо мыши] чтобы сменить тип стены\nПеремещайте выделение чтобы установить или удалить часть стены',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Saw: place & remove walls',
			ru: 'Пила: установка и удаление стен',
		}),
	});
}

export const candies1Types = [
	definitions.candyCane1,
	definitions.candyCane2,
	definitions.cookie,
	definitions.cookiePony].map(e => e.type);

export const candies2Types = [
	definitions.cookie,
	definitions.cookiePony
].map(e => e.type);
export const bookHeldTypes = [
	definitions.bookHeldPurple,
	definitions.bookHeldBlue,
	definitions.bookHeldGreen,
	definitions.bookHeldBrown,
	definitions.bookHeldRed].map(e => e.type);

export const misc = [
	{ type: definitions.flare1.type, text: 'Melee: Flare (1)', textMobile: 'Flare (1)' },
	{ type: definitions.flare2.type, text: 'Melee: Flare (2)', textMobile: 'Flare (2)' },
	{ type: definitions.cigar1.type, text: 'Misc: Cigar (fresh)', textMobile: 'Cigar (fresh)' },
	{ type: definitions.cigar2.type, text: 'Misc: Cigar (burning)', textMobile: 'Cigar (burning)' },
	{ type: definitions.cigar3.type, text: 'Misc: Cigar (smoked)', textMobile: 'Cigar (smoked)' },
	{ type: definitions.chemlightBlue.type, text: 'Misc: Chem Light Blue', textMobile: 'Chem Light Blue' },
	{ type: definitions.chemlightGreen.type, text: 'Misc: Chem Light Green', textMobile: 'Chem Light Green' },
	{ type: definitions.chemlightRed.type, text: 'Misc: Chem Light Red', textMobile: 'Chem Light Red' },
	{ type: definitions.chemlightYellow.type, text: 'Misc: Chem Light Yellow', textMobile: 'Chem Light Yellow' },
	//{ type: heldMedkit.type, text: 'Misc: Medkit', textMobile: 'Medkit' },
];

export const placeableHouseEntities: Placable[] = [
	{ name: 'Cushion (🪛)', types: [definitions.cushion1.type] },
	{ name: 'Barrel (🪛)', types: [definitions.barrel.type] },
	{ name: 'Box (🪛)', types: [definitions.box.type] },
	{ name: 'Bed (1) (🪛)', types: [definitions.bedLeft.type] },
	{ name: 'Bed (2) (🪛)', types: [definitions.bed2Left.type] },
	{ name: 'Bed (2, double) (🪛)', types: [definitions.bedDoubleLeft.type] },
	{ name: 'Kitchen oven (🪛)', types: [definitions.oven.type] },
	{ name: 'Kitchen oven power table', types: [definitions.ovenside.type] },
	{ name: 'Kitchen cabinets (🪛)', types: [definitions.kitchensink1.type] },
	{ name: 'Pan (🪛)', types: [definitions.pan1.type] },
	{ name: 'Terminal (wall)', types: [definitions.terminal.type] },
	{ name: 'Microwave', types: [definitions.microwave.type] },
	{ name: 'Cookie table', types: [definitions.cookieTable2.type] },
	{ name: 'Table (small) (🪛)', types: [definitions.table1.type] },
	{ name: 'Table (big) (🪛)', types: [definitions.table2.type] },
	{ name: 'Metallic locker (🪛)', types: [definitions.locker1metal.type] },
	{ name: 'Metallic cabinets', types: [definitions.cabinetoffice1tall.type] },
	{ name: 'Metallic bench (🪛)', types: [definitions.benchMetal.type] },
	{ name: 'Wooden cabinet (🪛)', types: [definitions.cabinet1.type] },
	{ name: 'Bar stool (🪛)', types: [definitions.stool1.type] },
	{ name: 'Big TV', types: [definitions.tvBig.type] },
	{ name: 'Small TV (🪛)', types: [definitions.tvSmall.type] },
	{ name: 'Terminal (🪛)', types: [definitions.terminal1left.type] },
	{ name: 'Power generator', types: [definitions.powergenerator1.type] },
	{ name: 'Weapons holder (🪛)', types: [definitions.wallsweapons1.type] },
	{ name: 'Long table', types: [definitions.table3.type] },
	{ name: 'Lantern', types: [definitions.lanternOn.type] },
	{ name: 'Pumpkin', types: [definitions.pumpkin.type] },
	{ name: `Jack-o'-lantern (🪛)`, types: [definitions.jackoOn.type] },
	{ name: `Skull Lantern (🪛)`, types: [definitions.jackoLanternOn.type] },
	{ name: 'Campfire (🪛)', types: [definitions.campfireOn.type] },
	{ name: 'Large crate (🪛)', types: [definitions.crate1A.type] },
	{ name: 'Small crate (🪛)', types: [definitions.crate2A.type] },
	{ name: 'Sign (🪛)', types: [definitions.sign.type] },
	{ name: 'Basket', types: [definitions.basket.type] },
	{ name: 'Clover (🪛)', types: [definitions.clover1.type] },
	{ name: 'Clover patch (🪛)', types: [definitions.cloverPatch7.type] },
	{ name: 'Large bush (🪛)', types: [definitions.largeLeafedBush1.type] },
	{ name: 'Small bush (🪛)', types: [definitions.largeLeafedBush3.type] },
	{ name: 'Tree (🪛)', types: [definitions.tree1.type] },
	{ name: 'Stump (🪛)', types: [definitions.tree5Stump1.type] },
	{ name: 'Square cage (🪛)', types: [definitions.cage1.type] },
	{ name: 'Round cage (🪛)', types: [definitions.cage2new.type] },
	{ name: 'Picture (🪛)', types: [definitions.picture1.type] },
	{ name: 'Painting (stable)', types: [definitions.painting1.type] },
	{ name: 'Window (🪛)', types: [definitions.window1.type] },
	{ name: 'Bookshelf', types: [definitions.bookshelf.type] },
	{ name: 'Boards (🪛)', types: [definitions.boards.type] },
	{ name: 'Decal (🪛)', types: [definitions.kill.type] },
	{ name: 'Skull (🪛)', types: [definitions.skull1.type] },
	{ name: 'Skeleton (🪛)', types: [definitions.skeleton1.type] },
	{ name: 'Small fan (green, static)', types: [definitions.tablefan1.type] },
	{ name: 'Small fan (gray, animated)', types: [definitions.tablefan2.type] },
	{ name: 'Fan', types: [definitions.mediumfan.type] },
	{ name: 'Teapot', types: [definitions.teapot1.type] },
	{ name: 'Mug', types: [definitions.mug1.type] },
	{ name: 'MRE', types: [definitions.mre1.type] },
	{ name: 'Condensed Milk', types: [definitions.sgushenkaPlaced.type] },
	{ name: 'Pizza box (🪛)', types: [definitions.pizzaBoxMeat.type] },
	{ name: 'Flowerpot', types: [definitions.flowerpot1.type] },
	{ name: 'CCTV (🪛)', types: [definitions.cctv1.type] },
	{ name: 'Sleeping bag (🪛)', types: [definitions.bedrollopen.type] },
	{ name: 'Jukebox (🪛)', types: [definitions.jukeboxOff.type] },
	{ name: 'Toaster', types: [definitions.toaster.type] },
	{ name: 'Bowl (🪛)', types: [definitions.bowl1.type] },
	{ name: 'Plate with food (🪛)', types: [definitions.salad1.type] },
	{ name: 'Muffin', types: [definitions.muffin1.type] },
	{ name: 'Drinks (🪛)', types: [definitions.sparklecola1.type] },
	{ name: 'Bottle (🪛)', types: [definitions.bottle1.type] },
	{ name: 'Toilet (🪛)', types: [definitions.toilet1.type] },
	{ name: 'Bath (🪛)', types: [definitions.bath.type] },
	{ name: 'Sink (🪛)', types: [definitions.sink1.type] },
	{ name: 'Poster (🪛)', types: [definitions.posterSafeTall.type] },
	{ name: 'Fridge (🪛)', types: [definitions.fridgeMediumCleanFront.type] },
	{ name: 'Water dispenser', types: [definitions.kuler.type] },
	{ name: 'Door (🪛)', types: [definitions.housedoor1.type] },
	{ name: 'Nightstand (🪛)', types: [definitions.nightstand1.type] },
	{ name: 'Radio (portable)', types: [definitions.radio1.type] },
	{ name: 'Radio (set, 🪛)', types: [definitions.radiosetFull.type] },
	{ name: 'Radio (big)', types: [definitions.radio2.type]},
	{ name: 'Ammo crate (🪛)', types: [definitions.ammobox1green.type] },
	{ name: 'Ammo box (🪛)', types: [definitions.ammobox2.type] },
	{ name: 'Safe (🪛)', types: [definitions.safe1.type] },
	{ name: 'Trash bin', types: [definitions.trashbin2a.type] },
	{ name: 'Concrete roadblock', types: [definitions.roadblock1.type] },
	{ name: 'Hedgehog', types: [definitions.hedgehog.type] },
	{ name: 'Clock', types: [definitions.clock1.type] },
	{ name: 'Floor lamp', types: [definitions.floorlamp.type] },
	{ name: 'Floor hanger', types: [definitions.floorhanger.type] },
	{ name: 'Sofa (1)', types: [definitions.sofa1.type] },
	{ name: 'Sofa (2)', types: [definitions.sofa2.type] },
	{ name: 'Sofa (3)', types: [definitions.sofa3.type] },
	{ name: 'MRE box', types: [definitions.mrebox.type] },
	{ name: 'Cardboard box', types: [definitions.cardboardbox.type] },
	{ name: 'Shutters (🪛)', types: [definitions.shutters1.type] },
	{ name: 'Target (🪛)', types: [definitions.target1.type] },
	{ name: 'Medkit (🪛)', types: [definitions.medkitWall1.type] },
	{ name: 'Workbench (🪛)', types: [definitions.workbench.type] },
].sort((a, b) => a.name > b.name ? -1 : 1);

export const melee = [
	{ type: definitions.baseballbat.type, text: 'Melee: Baseballbat V1', textMobile: 'Baseballbat V1' },
	{ type: definitions.baseballbat1.type, text: 'Melee: Baseball Bat v2', textMobile: 'Baseball Bat v2' },
	{ type: definitions.baseballbat2.type, text: 'Melee: Baseball Bat v3', textMobile: 'Baseball Bat v3' },
	{ type: definitions.baton.type, text: 'Melee: Baton', textMobile: ' Baton' },
	//{ type: definitions.type, text: 'Melee: Bottle', textMobile: 'Bottle' },
	{ type: definitions.combatKnife.type, text: 'Melee: Combat Knife', textMobile: 'Combat Knife' },
	{ type: definitions.combatKnifeBlood.type, text: 'Melee: Combat Knife Blood', textMobile: 'Combat Knife Blood' },
	{ type: definitions.katana.type, text: 'Melee: Katana', textMobile: 'Katana' },
	{ type: definitions.knife.type, text: 'Melee: Knife', textMobile: 'Knife' },
	{ type: definitions.spear.type, text: 'Melee: Spear', textMobile: 'Spear' },
	{ type: definitions.knifeSpear.type, text: 'Melee: Knife-Spear', textMobile: 'Knife-Spear' },
	{ type: definitions.nukaSign.type, text: 'Melee: Nuka-Cola Sign', textMobile: 'Nuka Sign' },
	{ type: definitions.sparkleSign.type, text: 'Melee: Sparkle-Cola Sign', textMobile: 'Sparkle Sign' },
	{ type: definitions.stopsign.type, text: 'Melee: Stop Sign', textMobile: 'Stop Sign' },
	{ type: definitions.razor.type, text: 'Melee: Razor', textMobile: 'Razor' },
	{ type: definitions.board1.type, text: 'Melee: Board v1', textMobile: 'Board v1' },
	{ type: definitions.board2.type, text: 'Melee: Board v2', textMobile: 'Board v2' },
	{ type: definitions.machetev1.type, text: 'Melee: Machete v1', textMobile: 'Machete v1' },
	{ type: definitions.machetev2.type, text: 'Melee: Machete v2', textMobile: 'Machete v2' },
	{ type: definitions.cleaver.type, text: 'Melee: Cleaver', textMobile: 'Cleaver' },
	{ type: definitions.hatchet1.type, text: 'Melee: Hatchet v1', textMobile: 'Hatchet v1' },
	{ type: definitions.hatchet2.type, text: 'Melee: Hatchet v2', textMobile: 'Hatchet v2' },
	{ type: definitions.golfclub.type, text: 'Melee: Golf Club', textMobile: 'Golf Club' },
	{ type: definitions.hockeystick.type, text: 'Melee: Hockey Stick', textMobile: 'Hockey Stick' },
	{ type: definitions.pan.type, text: 'Melee: Pan v1', textMobile: 'Pan v1' },
	{ type: definitions.pan2.type, text: 'Melee: Pan v2', textMobile: 'Pan v2' },
	{ type: definitions.fireaxe.type, text: 'Melee: Fireaxe', textMobile: 'Fireaxe' },
	{ type: definitions.sledgehammer.type, text: 'Melee: Sledgehammer', textMobile: 'Sledgehammer' },
	{ type: definitions.wrench.type, text: 'Melee: Wrench', textMobile: 'Wrench' },
	{ type: definitions.ripper.type, text: 'Melee: Ripper', textMobile: 'Ripper' },
];

export const placeableFireEntities: Placable[] = [
	{ name: 'Campfire (lit)', types: [definitions.campfireOn.type] },
	{ name: 'Campfire (unlit)', types: [definitions.campfireOff.type] },
];

export const colorableEntities: ColorVariants[] = [
	{
		variants: [
			{ randoms: [definitions.jackoOn.type]},
			{ randoms: [definitions.jackoOff.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.jackoLanternOn.type]},
			{ randoms: [definitions.jackoLanternOff.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.tvSmall.type]},
			{ randoms: [definitions.tvSmallBack.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.window1.type]},
			{ randoms: [definitions.window3a.type]},
			{ randoms: [definitions.window4a.type]},
			{ randoms: [definitions.window5a.type]},
			{ randoms: [definitions.window6a.type]},
			{ randoms: [definitions.window7a.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.ammobox1green.type]},
			{ randoms: [definitions.ammobox1brown.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.box.type]},
			{ randoms: [definitions.boxLanterns.type]},
			{ randoms: [definitions.boxFruits.type]},
			{ randoms: [definitions.boxGuns.type]},
			{ randoms: [definitions.boxMelee.type]},
			{ randoms: [definitions.boxExplosives.type]},
			{ randoms: [definitions.boxMisc.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.posterSafeTall.type]},
			{ randoms: [definitions.posterPeaceTall.type]},
			{ randoms: [definitions.posterPinkieTall.type]},
			{ randoms: [definitions.posterTwilightTall.type]},
			{ randoms: [definitions.posterVictoryTall.type]},
			{ randoms: [definitions.posterVictory2Tall.type]},
			{ randoms: [definitions.posterHardworkTall.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.crate2A.type]},
			{ randoms: [definitions.crate2B.type]},
			{ randoms: [definitions.crate3A.type]},
			{ randoms: [definitions.crate3B.type]},
			{ randoms: [definitions.boxPassword.type]},
			{ randoms: [definitions.crateEnclave.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.crate1A.type]},
			{ randoms: [definitions.crate1B.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.picture1.type]},
			{ randoms: [definitions.picture2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.tree5Stump1.type]},
			{ randoms: [definitions.treeStump1.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.pan1.type]},
			{ randoms: [definitions.pan2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.stool1.type]},
			{ randoms: [definitions.stool2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.bottle1.type]},
			{ randoms: [definitions.bottle2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.tree1.type]},
			{ randoms: [definitions.tree2.type]},
			{ randoms: [definitions.tree3.type]},
			{ randoms: [definitions.pine1.type]},
			{ randoms: [definitions.pine2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.safe1.type]},
			{ randoms: [definitions.safe2.type]},
			{ randoms: [definitions.safe3.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.benchMetal.type]},
			{ randoms: [definitions.benchMetal2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.wallsweapons1.type]},
			{ randoms: [definitions.wallsweapons2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.bedrollopen.type]},
			{ randoms: [definitions.bedroll.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.jukeboxOff.type]},
			{ randoms: [definitions.jukeboxOn.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.cushion1.type]},
			{ randoms: [definitions.cushion2.type]},
			{ randoms: [definitions.cushion3.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.barrel.type]},
			{ randoms: [definitions.barrel1red.type]},
			{ randoms: [definitions.barrel1blue.type]},
			{ randoms: [definitions.barrel1yellow.type]},
			{ randoms: [definitions.barrel1khaki.type]}
		]
	},
	{
		variants: [
			{ randoms: [definitions.fridgeMediumCleanFront.type]},
			{ randoms: [definitions.fridgeMediumOldFront.type]},
			{ randoms: [definitions.fridgeHugeCleanFront.type]},
			{ randoms: [definitions.fridgeHugeOldFront.type]},
			{ randoms: [definitions.fridgeMediumCleanBack.type]},
			{ randoms: [definitions.fridgeMediumOldBack.type]},
			{ randoms: [definitions.fridgeHugeCleanBack.type]},
			{ randoms: [definitions.fridgeHugeOldBack.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.kitchensink1.type]},
			{ randoms: [definitions.kitchencabinet1.type]},
			{ randoms: [definitions.kitchencabinet2.type]},
			{ randoms: [definitions.kitchencabinet3.type]},
			{ randoms: [definitions.kitchenSinkLeft.type]},
			{ randoms: [definitions.kitchenSinkRight.type]},
			{ randoms: [definitions.kitchenSinkBack.type]},
			{ randoms: [definitions.kitchenCabinetLeft.type]},
			{ randoms: [definitions.kitchenCabinetRight.type]},
			{ randoms: [definitions.kitchenCabinetBack.type]},
			{ randoms: [definitions.kitchenCornerRight.type]},
			{ randoms: [definitions.kitchenCornerLeft.type]},
			{ randoms: [definitions.kitchenCornerBackRight.type]},
			{ randoms: [definitions.kitchenCornerBackLeft.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.sink1.type]},
			{ randoms: [definitions.sinkOld.type]},
			{ randoms: [definitions.sink1ruined.type]},
			{ randoms: [definitions.sinkSide.type]},
			{ randoms: [definitions.sinkOldSide.type]},
			{ randoms: [definitions.sinkRuinedSide.type]},
			{ randoms: [definitions.sinkSide2.type]},
			{ randoms: [definitions.sinkOldSide2.type]},
			{ randoms: [definitions.sinkRuinedSide2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.toilet1.type]},
			{ randoms: [definitions.toiletOld.type]},
			{ randoms: [definitions.toilet1ruined.type]},
			{ randoms: [definitions.toiletSide.type]},
			{ randoms: [definitions.toiletOldSide.type]},
			{ randoms: [definitions.toiletRuinedSide.type]},
			{ randoms: [definitions.toiletSide2.type]},
			{ randoms: [definitions.toiletOldSide2.type]},
			{ randoms: [definitions.toiletRuinedSide2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.bath.type]},
			{ randoms: [definitions.bathOld.type]},
			{ randoms: [definitions.bathRuined.type]},
			{ randoms: [definitions.bathSide.type]},
			{ randoms: [definitions.bathOldSide.type]},
			{ randoms: [definitions.bathRuinedSide.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.cctv1.type]},
			{ randoms: [definitions.cctv2.type]},
			{ randoms: [definitions.cctvMoving.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.skull1.type]},
			{ randoms: [definitions.skull2.type]},
			{ randoms: [definitions.skull3.type]},
			{ randoms: [definitions.skull4.type]},
			{ randoms: [definitions.skull5.type]},
			{ randoms: [definitions.skull6.type]},
			{ randoms: [definitions.skullStick1.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.skeleton1.type]},
			{ randoms: [definitions.skeleton2.type]},
			{ randoms: [definitions.deadPony.type]},
			{ randoms: [definitions.cruxi1.type]},
			{ randoms: [definitions.cruxi2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.housedoor1.type]},
			{ randoms: [definitions.housedoor2.type]},
			{ randoms: [definitions.housedoor3.type]},
			{ randoms: [definitions.housedoor4.type]},
			{ randoms: [definitions.housedoor5.type]},
			{ randoms: [definitions.housedoor6.type]},
			{ randoms: [definitions.housedoor7.type]},
			{ randoms: [definitions.housedoorV.type]},
			{ randoms: [definitions.housedoor1Saloon.type]},
			{ randoms: [definitions.housedoor2Saloon.type]},
			{ randoms: [definitions.housedoor3Saloon.type]},
			{ randoms: [definitions.housedoor4Saloon.type]},
			{ randoms: [definitions.housedoor5Saloon.type]},
			{ randoms: [definitions.housedoorVSaloon.type]},
			{ randoms: [definitions.housedoor1Woodboards1.type]},
			{ randoms: [definitions.housedoor2Woodboards1.type]},
			{ randoms: [definitions.housedoor3Woodboards1.type]},
			{ randoms: [definitions.housedoor4Woodboards1.type]},
			{ randoms: [definitions.housedoor5Woodboards1.type]},
			{ randoms: [definitions.housedoorVWoodboards1.type]},
			{ randoms: [definitions.housedoor1Woodboards2.type]},
			{ randoms: [definitions.housedoor2Woodboards2.type]},
			{ randoms: [definitions.housedoor3Woodboards2.type]},
			{ randoms: [definitions.housedoor4Woodboards2.type]},
			{ randoms: [definitions.housedoor5Woodboards2.type]},
			{ randoms: [definitions.housedoorVWoodboards2.type]},
			{ randoms: [definitions.housedoor1metal.type]},
			{ randoms: [definitions.housedoor2metal.type]},
			{ randoms: [definitions.housedoor3metal.type]},
			{ randoms: [definitions.housedoor4metal.type]},
			{ randoms: [definitions.housedoor5metal.type]},
			{ randoms: [definitions.housedoorVmetal.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.ammobox2.type]},
			{ randoms: [definitions.ammobox3.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.locker1metal.type]},
			{ randoms: [definitions.locker2metal.type]},
			{ randoms: [definitions.locker1metalside.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.terminal1down.type]},
			{ randoms: [definitions.terminal1left.type]},
			{ randoms: [definitions.terminal1up.type]},
			{ randoms: [definitions.terminal1right.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.table1.type]},
			{ randoms: [definitions.table1metal.type]},
			{ randoms: [definitions.table1long.type]},
			{ randoms: [definitions.table1wide.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.table2.type]},
			{ randoms: [definitions.table2metal.type]},
			{ randoms: [definitions.table2long.type]},
			{ randoms: [definitions.table2wide.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.boards.type]},
			{ randoms: [definitions.boards1B.type]},
			{ randoms: [definitions.boards2A.type]},
			{ randoms: [definitions.boards2B.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.cabinet1.type]},
			{ randoms: [definitions.cabinet2.type]},
			{ randoms: [definitions.cabinet3.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.bedLeft.type]},
			{ randoms: [definitions.bedRight.type]},
			{ randoms: [definitions.bedUp.type]},
			{ randoms: [definitions.bedDown.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.bed2Left.type]},
			{ randoms: [definitions.bed2Right.type]},
			{ randoms: [definitions.bed2Up.type]},
			{ randoms: [definitions.bed2Down.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.bedDoubleLeft.type]},
			{ randoms: [definitions.bedDoubleRight.type]},
			{ randoms: [definitions.bedDoubleDown.type]},
			{ randoms: [definitions.bedDoubleUp.type]}, //do not reorder with double down
		]
	},
	{
		variants: [
			{ randoms: [definitions.cage1.type]},
			{ randoms: [definitions.cage1top.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.cage2new.type]},
			{ randoms: [definitions.cage2newtop.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.bowl1.type]},
			{ randoms: [definitions.bowl2.type]},
			{ randoms: [definitions.bowl3.type]},
			{ randoms: [definitions.bowl4.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.sign.type]},
			{ randoms: [definitions.signQuest.type]},
			{ randoms: [definitions.signDonate.type]},
			{ randoms: [definitions.signQuestion.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.clover1.type]},
			{ randoms: [definitions.clover2.type]},
			{ randoms: [definitions.clover3.type]},
			{ randoms: [definitions.clover4.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.cloverPatch7.type]},
			{ randoms: [definitions.cloverPatch6.type]},
			{ randoms: [definitions.cloverPatch5.type]},
			{ randoms: [definitions.cloverPatch4.type]},
			{ randoms: [definitions.cloverPatch3.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.largeLeafedBush1.type]},
			{ randoms: [definitions.largeLeafedBush2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.largeLeafedBush3.type]},
			{ randoms: [definitions.largeLeafedBush4.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.kill.type]},
			{ randoms: [definitions.sos.type]},
			{ randoms: [definitions.tinyface.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.pizzaBoxMeat.type]},
			{ randoms: [definitions.pizzaBoxPineapple.type]},
			{ randoms: [definitions.pizzaBoxSpoiled.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.sparklecola1.type]},
			{ randoms: [definitions.drapis1.type]},
			{ randoms: [definitions.drinkpink1.type]},
			{ randoms: [definitions.lemonade2.type]},
			{ randoms: [definitions.lemonade1.type]},
			{ randoms: [definitions.water2.type]},
			{ randoms: [definitions.emptyglass.type]},
			{ randoms: [definitions.water1.type]},
			{ randoms: [definitions.whiskey1.type]},
			{ randoms: [definitions.evergrain1.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.nightstand1.type]},
			{ randoms: [definitions.nightstand2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.salad1.type]},
			{ randoms: [definitions.chickenplate1.type]},
			{ randoms: [definitions.soup1.type]},
			{ randoms: [definitions.cookies1.type]},
			{ randoms: [definitions.pie1.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.campfireOn.type]},
			{ randoms: [definitions.campfireOff.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.shutters1.type]},
			{ randoms: [definitions.shutters2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.target1.type]},
			{ randoms: [definitions.target2.type]},
			{ randoms: [definitions.target3.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.medkitWall1.type]},
			{ randoms: [definitions.medkitWall2.type]},
			{ randoms: [definitions.medkitGround1.type]},
			{ randoms: [definitions.medkitGround2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.radiosetFull.type]},
			{ randoms: [definitions.radiosetMic.type]},
			{ randoms: [definitions.radiosetNoClicker.type]},
			{ randoms: [definitions.radiosetNoSpeaker.type]},
			{ randoms: [definitions.radiosetRadio.type]},
			{ randoms: [definitions.radiosetMicOnly.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.oven.type]},
			{ randoms: [definitions.ovenRotated1.type]},
			{ randoms: [definitions.ovenRotated2.type]},
		]
	},
	{
		variants: [
			{ randoms: [definitions.workbench.type]},
			{ randoms: [definitions.workbenchStable.type]},
		]
	},
];

export const moveOnlyEntities: Entity['type'][] = [
	definitions.boat.type
];
