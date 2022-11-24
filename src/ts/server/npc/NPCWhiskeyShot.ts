import { EntityState, MessageType, Point } from '../../common/interfaces';
import { ServerMap } from '../serverInterfaces';
import { createTrade, openClientTrade, removeTrader } from '../trade';
import { addTrades, TradeDescription, vendingMachineTradeItems } from '../tradeItems';
import { createNpc } from './npcUtils/npcUtils';
import  * as inv from '../../common/inventory';
import { lBartenderMessage } from '../localization/langMaps';
import { setEntityAnimation, updateEntityState, updateEntityVelocity } from '../entityUtils';
import { createRandomDialogue, Dialogue, DialogueDesc } from '../dialogues';
import { random } from 'lodash';

const NPC_NAME = 'Whiskey Shot';
const NPC_INFO = 'IBjUroJcOSrm2cSij0UiIiKUNzdzJyd8KyuGNDR6LS3f2cXPx63KwqjDup+ckW07OztORj+DNxvXrSRMTExhXlJHQDpCOzXGrk93pKQAUhAIAyAAV6ACf/AAOAAcIAG3RIHQbwhMUmV8EAwEEJCr4QaAtjXPD/GAEMUARoREJLn4YSLo1CEFG1+IAc+Xj+A=';

const bartenderDialogue: Dialogue[] = [
	{ message: 'Welcome to the Chipped Hoof!', type: MessageType.NPC },
	{ message: 'What can I get for you?', type: MessageType.NPC },
];

const bartenderDialogueFull: DialogueDesc = {
	dialogs: bartenderDialogue,
	minTime: 12,
	maxTime: 16,
};

export const alcoholTradeItems: TradeDescription[] = [
	vendingMachineTradeItems[0],
	{ id: inv.invBeer.hash,       sellPrice: { percentage: 0.3 }, buyPrice: { max: 8  }},
	{ id: inv.invBeer2.hash,      sellPrice: { percentage: 0.3 }, buyPrice: { max: 8  }},
	{ id: inv.invWhiskey.hash,    sellPrice: { percentage: 0.3 }, buyPrice: { max: 15 }},
	{ id: inv.invVodka.hash,      sellPrice: { percentage: 0.3 }, buyPrice: { max: 15 }},
	{ id: inv.invEvergrain.hash,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 25 }},
];
addTrades(...alcoholTradeItems);

export function createNPCWhiskeyShot(waypoints: Point[], map: ServerMap) {
	const { x, y } = waypoints[0];
	const traderMethods = createTrade(x, y, map);
	traderMethods.updateTrades(alcoholTradeItems, lBartenderMessage);
	const npc = createNpc(x, y, NPC_NAME, NPC_INFO, {
		interact: {
			fn: client => openClientTrade(client, traderMethods.trader),
			interactType: 'down',
		}
	});

	npc.wayPoints = waypoints;

	const npcSpeed = 2;
	let waypoint = 0;
	let sleepUntil = 0;
	const dialogue = createRandomDialogue({
		...bartenderDialogueFull,
		entity: npc,
	});

	npc.serverUpdate = (delta, now) => {
		dialogue.update(delta);
		if (sleepUntil > now)
			return;

		let { x, y } = waypoints[waypoint];


		const reachedX = Math.abs(npc.x - x) < 0.2;
		const reachedY = Math.abs(npc.y - y) < 0.2;


		if (reachedX && reachedY) {
			const rand = Math.random();
			updateEntityVelocity(npc, 0, 0, now);

			if (rand < 0.9) {
				//updateEntityState(entity, EntityState.PonyLying);
				sleepUntil = now + 2;
			} else {
				waypoint = (waypoint + 1) % waypoints.length;
				updateEntityState(npc, EntityState.PonySitting);
				sleepUntil = now + random(4, 6, true);
			}
		} else {
			const vx = reachedX ? 0 : (x < npc.x ? -npcSpeed : npcSpeed);
			const vy = reachedY ? 0 : (y < npc.y ? -npcSpeed : npcSpeed);

			if (npc.vx !== vx || npc.vy !== vy) {
				updateEntityVelocity(npc, vx, vy, now);
				setEntityAnimation(npc, EntityState.PonyWalking, vx === 0 ? undefined : vx > 0);
			}
		}
		traderMethods.trader.x = npc.x;
		traderMethods.trader.y = npc.y;
	};

	npc.destroy = () => {
		removeTrader(traderMethods.trader);
	};

	return npc;
}
