import { UpdateFlags } from '../../common/interfaces/interfaces';
import { SeededMath } from '../seededMath';
import { EntityUpdateBase, NPC, ServerEntity, ServerMap } from '../serverInterfaces';
import { createTrade, getDaySeed, openClientTrade, removeTrader } from '../trade';
import { TradeDescription, addTrades } from '../tradeItems';
import { World } from '../world';
import  * as inv from '../../common/inventory';
import { npcTrader, npcTrader2, npcTraderBlink, TraderAnimation } from '../../common/entities';
import { lTraderMessage } from '../localization/langMaps';
import { pushUpdateEntityToClient, setEntityAnimation, setEntityName } from '../entityUtils';
import { createRandomDialogue, traderDialogueFull, traderDialogueFullWinter } from '../dialogues';
import { random } from '../../lodash';
import { encryptInfo } from '../characterUtils';
import { rect } from '../../common/rect';
import { onEveryHour } from '../utils/timeSync';
import { Season, Holiday } from '../../common/interfaces/commonInterfaces';

const NPC_NAME = 'Copper Caps';
const NPC_INFO_DEFAULT = 'JApwTBP//wAA/6t+Of//pQD/QjEl/y8oI/8+Pj7/MyQa/7esaP9SOgD/ewCVACAADMQLKABPwABgADKAA4EAwIBIAAIQoAUjgAqGCgzrCgCEKAizAAGAYWhAAEAAAQAARAAEAA==';
const NPC_INFO_SPRING_WINTER = 'IA9wTBP/AAChUgeyfDNCMSWxi0zMr28wXxlfGSAvKCM+Pj4zJBq3rGg4LidSOgB7AJUAIAAMxAmoAJ+AADgAGoAESwCD4EisUwA8UJImMFCrWKAMRQoLvQwDAYXxAAIA';
const NPC_INFO_HALLOWEEN = 'JAlwTBP//wAA/6t+Of//pQD/NTU1/0IxJf8vKCP/Pj4+/1I6AP97AJUAIAAMxAsoAE/AAGAAMoADgQDAgEgAAhPgBSOADIYKDw0KAFQIAVAMLIgACAAAIAAIgACA';

const miscItems: TradeDescription[] = [
	{ id: inv.invCigar1.hash,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCigar2.hash,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCigar3.hash,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invDuctTape.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invBlowtorch.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invRose.hash,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invRope.hash,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCrystal.hash,        sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	// { id: inv.invCrystalLantern.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 3} },
	{ id: inv.invPickaxe.hash,        sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	// { id: inv.invMedkit.hash,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invFlareOff.hash,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invFlareOff2.hash,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	// { id: inv.invExtinguisher.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invClipboard.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invSyringeRed.hash,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invSyringeOrange.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invSyringeBlue.hash,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invSyringeGreen.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },

	{ id: inv.invChemRed.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invChemGreen.hash,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invChemYellow.hash,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invChemBlue.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionRed.hash,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionPurple.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionMagenta.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionOrange.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invPotionGreen.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },

	{ id: inv.invBandagesClean.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 15, max: 30} },
	{ id: inv.invBandagesDirty.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
];
const lanternTradeItem: TradeDescription = {
	id: inv.invLantern.hash,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 3 }
};

const mintAltsTradeItem: TradeDescription = {
	id: inv.invMintAlts.hash,  sellPrice: { max: 1 }, buyPrice: { max: 5 }
};

const fixPriceTradeItemsXmas: TradeDescription[] = [
	//holiday items multiply prices by 2 or 3
	{ id: inv.invXmasBaseballBat.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 10, max: 20} }, //3-8
	{ id: inv.invXmasHockeyStick.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 20, max: 40} }, //10-20
	{ id: inv.invXmasGolfClub.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 20, max: 40} }, //10-20
	{ id: inv.invXmasKnifeSpear.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 20, max: 40} }, //5-10
	{ id: inv.invXmasStopSign.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 60 , max: 90} }, //30-50
	{ id: inv.invXmasCandyCane1.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 60, max: 90} }, //xxx
	{ id: inv.invXmasCandyCane2.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 60, max: 90} }, //xxx
];
const fixPriceTradeItemsHalloween: TradeDescription[] = [
	{ id: inv.invScythe.hash,  sellPrice: { percentage: 0.1 }, buyPrice: {min: 60, max: 90} },
];

addTrades(...miscItems);
addTrades(...fixPriceTradeItemsXmas);
addTrades(...fixPriceTradeItemsHalloween);

export function createNPCCopperCaps(x: number, y: number, map: ServerMap, world: World) {
	const getInfo = (season: Season, holiday: Holiday) => {
		if (holiday === Holiday.Halloween) {
			return NPC_INFO_HALLOWEEN;
		} else if (season === Season.Winter || season === Season.Spring) {
			return NPC_INFO_SPRING_WINTER;
		}
		return NPC_INFO_DEFAULT;
	};

	const traderMethod = createTrade(x, y, map);

	const updateTrades = (holiday: Holiday) => {
		const seededRandomizer = new SeededMath(getDaySeed());
		const trades = traderMethod!.trader.trades;
		const generated: TradeDescription[] = [];
		const availableTrades: TradeDescription[] = miscItems
			.filter(e => !trades.find(t => t.id === e.id))
			.sort(() => seededRandomizer.random() > 0.5 ? 1 : -1) ;
		const maxTrades = 5;
		const len = availableTrades.length > maxTrades ? maxTrades : availableTrades.length;
		for (let i = 0; i < len; i++) {
			generated.push(availableTrades.pop()!);
		}

		let holidayTrades: TradeDescription[] = [];
		if (holiday === Holiday.Christmas || holiday === Holiday.NewYears) {
			const maxWinterTrades = 3;
			const gen = [...fixPriceTradeItemsXmas]
				.filter(e => !trades.find(t => t.id === e.id))
				.sort(() => seededRandomizer.random() > 0.5 ? 1 : -1);

			const len = gen.length > maxWinterTrades ? maxWinterTrades : gen.length;
			for (let i = 0; i < len; i++) {
				holidayTrades.push(gen.pop()!);
			}
		} else if (holiday === Holiday.Halloween) {
			const gen = [...fixPriceTradeItemsHalloween];
			holidayTrades.push(gen.pop()!);
		}

		const newTrades = [...generated, lanternTradeItem, mintAltsTradeItem, ...holidayTrades];
		traderMethod.updateTrades(newTrades, lTraderMessage, seededRandomizer);
	};

	updateTrades(world.holiday);

	const mockNPC = npcTrader(x, y) as NPC;
	mockNPC.options = { npc: true, npcInteract: true, npcInteractBounds: rect(-29, -40, 60, 80)};
	setEntityName(mockNPC, NPC_NAME);
	mockNPC.encryptedInfoSafe = encryptInfo(getInfo(world.season, world.holiday));

	const getDialogs = (season: Season) => {
		if (season === Season.Winter) {
			return createRandomDialogue({...traderDialogueFullWinter, entity: mockNPC});
		}
		return createRandomDialogue({...traderDialogueFull, entity: mockNPC});
	};

	let dialogues = getDialogs(world.season);

	const eyes = npcTraderBlink(x, y) as ServerEntity;
	eyes.doNotDeload = true;
	let blinkDelay = 5;
	let blink = false;
	mockNPC.serverUpdate = delta => {
		blinkDelay -= delta;
		dialogues.update(delta);
		// TODO: move blinking code to client side
		if (blinkDelay < 0) {
			if (blink) {
				setEntityAnimation(eyes, TraderAnimation.Blink);
				blinkDelay = random(4, 6, true);
			} else {
				setEntityAnimation(eyes, TraderAnimation.Stand);
				blinkDelay = 1;
			}
			blink = !blink;
		}
	};
	mockNPC.interact = (_, client) => openClientTrade(client, traderMethod.trader);
	mockNPC.doNotDeload = true;
	const hoofLayering = npcTrader2(x - 0.78125, y + 0.875) as ServerEntity;

	const timer = onEveryHour(() => updateTrades(world.holiday));

	mockNPC.destroy = () => {
		removeTrader(traderMethod.trader);
		timer.destroy();
		setTimeout(() => {
			world.removeEntityFromSomeMap(eyes);
		});
	};

	mockNPC.onWorldStateChange = (_, __, season, holiday) => {
		updateTrades(holiday);
		dialogues = getDialogs(season);
		mockNPC.encryptedInfoSafe = encryptInfo(getInfo(world.season, world.holiday));
		const region = mockNPC.region;
		if (region) {
			const update: EntityUpdateBase ={
				entity: mockNPC,
				flags: UpdateFlags.State | UpdateFlags.Info
			};
			for (let i = 0; i < region.subClients.length; i++) {
				pushUpdateEntityToClient(region.subClients[i], update);
			}
		}
	};

	hoofLayering.doNotDeload = true;
	eyes.doNotDeload = true;
	return {
		npc: mockNPC,
		entities: [hoofLayering, eyes]
	};
}
