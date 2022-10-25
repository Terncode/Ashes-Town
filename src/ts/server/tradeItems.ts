import  * as inv from '../common/inventory';

const tradeItems = new Map<string, TradeDescription>();

export interface	TradeDescription	{
		id:	string;	//	inventory	id
		sellPrice:	{
			percentage?:	number;
			min?:	number;
			max?:	number;
		};
		buyPrice: {
			min?:	number;
			max:	number;
		};
}

export const meleeWeaponsTrade: TradeDescription[] = [
	{ id: inv.invKnife.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invKnife2.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invRazor.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invCleaver.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invBoard.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },

	// { id: inv.invPoolcue.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} }, // available in saloon

	{ id: inv.invBat.id,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invBat2.id,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invBat3.id,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invBoard2.id,        sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },

	{ id: inv.invWrench.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invBaton.id,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invKitchenKnife.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invHatchet.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invHatchet2.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invMachete2.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invSickle.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invKnifeSpear.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invSpear.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invPan.id,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invPan2.id,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },

	{ id: inv.invSledgeHammer.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invFireAxe.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invGolfclub.id,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invHockeyStick.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invKatana.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invMachete.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },

	{ id: inv.invElectroProd.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 25, max: 35} },

	{ id: inv.invRipper.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invNukaSign.id,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invSparkleSign.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invStopSign.id,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },

	//{ id: inv.invScythe.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 60, max: 90} },
];
export const rangedWeaponsTrade: TradeDescription[] = [
	{ id: inv.invFlareGun.id,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.invDiyPistol.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.invDiyRevolver.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.invDiySmg.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.inv10mmPistol.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.inv10mmSmg.id,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },
	{ id: inv.inv127mmPistol.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.inv9mmPistol.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },
	{ id: inv.inv9mmSmg.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },
	{ id: inv.inv44magnum.id,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },

	{ id: inv.invLaserPistol.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invPlasmaPistol.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
];
export const explosiveWeapons: TradeDescription[] = [
	{ id: inv.invMolotov.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invDynamite.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invGrenade.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
];
export const miscItems: TradeDescription[] = [
	{ id: inv.invCigar1.id,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCigar2.id,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCigar3.id,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invDuctTape.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invBlowtorch.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invRose.id,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invRope.id,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCrystal.id,        sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCrystalLantern.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	{ id: inv.invPickaxe.id,        sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	// { id: inv.invMedkit.id,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invFlareOff.id,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invFlareOff2.id,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	// { id: inv.invExtinguisher.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invClipboard.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	// { id: inv.invSyringeRed.id,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invSyringeOrange.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invSyringeBlue.id,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invSyringeGreen.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },

	{ id: inv.invChemRed.id,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invChemGreen.id,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invChemYellow.id,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invChemBlue.id,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionRed.id,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionPurple.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invPotionMagenta.id, sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionOrange.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invPotionGreen.id,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },

	{ id: inv.invBandagesClean.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 15, max: 30} },
	{ id: inv.invBandagesDirty.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
];
export const foodItemTrade: TradeDescription[] = [
	{ id: inv.invApple.id,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invAppleGreen.id,    sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invLemon.id,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invLime.id,  	       sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invCarrot.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCookie.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCookie2.id,       sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCandyCane.id,     sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCandyCane2.id,    sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	//{ id: inv.invPizzaSpoiled.id,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invOrange.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invBanana.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invPear.id,          sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invMango.id,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invGrape.id,         sellPrice: { percentage: 0 }, buyPrice: { max: 1} },
	{ id: inv.invGrape2.id,        sellPrice: { percentage: 0 }, buyPrice: { max: 1} },
	{ id: inv.invGrapes.id,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 8} },
	{ id: inv.invGrapes2.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 8} },
	{ id: inv.invMuffin.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invChicken.id,       sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invTeapot.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invCondensedMilk.id, sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	//{ id: inv.invMug.id,           sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invMRE.id,           sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
	{ id: inv.invPizza1.id,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
	{ id: inv.invPizza2.id,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
];
export const vendingMachineTradeItems: TradeDescription[] = [
	{ id: inv.invWater.id, sellPrice: { max: 0 }, buyPrice: { max: 5} },
	{ id: inv.invSparkleCola.id, sellPrice: { max: 0 }, buyPrice: { max: 3} },
	{ id: inv.invLemonade.id, sellPrice: { max: 0 }, buyPrice: { max: 3} },
	{ id: inv.invDrinkPink.id, sellPrice: { max: 0 }, buyPrice: { max: 5} },
	{ id: inv.invDrapis.id, sellPrice: { max: 0 }, buyPrice: { max: 5} },
];

export const alcoholTradeItems: TradeDescription[] = [
	vendingMachineTradeItems[0],
	{ id: inv.invBeer.id,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 8 }},
	{ id: inv.invBeer2.id,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 8 }},
	{ id: inv.invWhiskey.id,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 15 }},
	{ id: inv.invVodka.id,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 15 }},
	{ id: inv.invEvergrain.id,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 25 }},
];

export const drugTradeItems: TradeDescription[] = [
	{ id: inv.invMintAlts.id,  sellPrice: { max: 1 }, buyPrice: { max: 5 } },
];

export const fixPriceTradeItems: TradeDescription[] = [
	{ id: inv.invLantern.id,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 3 } },
];

export const fixPriceTradeItemsXmas: TradeDescription[] = [
	//holiday items multiply prices by 2 or 3
	{ id: inv.invXmasBaseballBat.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} }, //3-8
	{ id: inv.invXmasHockeyStick.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 20, max: 40} }, //10-20
	{ id: inv.invXmasGolfClub.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 20, max: 40} }, //10-20
	{ id: inv.invXmasKnifeSpear.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 20, max: 40} }, //5-10
	{ id: inv.invXmasStopSign.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 60 , max: 90} }, //30-50
	{ id: inv.invXmasCandyCane1.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 60, max: 90} }, //xxx
	{ id: inv.invXmasCandyCane2.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 60, max: 90} }, //xxx
];
export const fixPriceTradeItemsHalloween: TradeDescription[] = [
	{ id: inv.invScythe.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 60, max: 90} },
];

export const lanternTradeItem = fixPriceTradeItems[0];
export const mintAltsTradeItem = drugTradeItems[0];
export const xmasTradeItem = fixPriceTradeItemsXmas[0];
export const halloweenTradeItem = fixPriceTradeItemsHalloween[0];

export const allTrades: TradeDescription[] = [
	...meleeWeaponsTrade,
	...rangedWeaponsTrade,
	...explosiveWeapons,
	...miscItems,
	...foodItemTrade,
	...drugTradeItems,
	...alcoholTradeItems,

	...vendingMachineTradeItems,
	...fixPriceTradeItems,
	//...fixPriceTradeItemsHoliday
];

for (const tradeDescription of allTrades) {
	const existingTrade = tradeItems.get(tradeDescription.id);
	if (existingTrade && existingTrade !== tradeDescription) {
		if (DEVELOPMENT) {
			console.warn(`already existing trade item ${tradeDescription.id}!`);
		}
	} else {
		tradeItems.set(tradeDescription.id, tradeDescription);
	}
}

export function getTradeEntity(type: number): TradeDescription | undefined {
	const invItem = inv.holdableMap.get(type);
	return invItem && tradeItems.get(invItem.id);
}
