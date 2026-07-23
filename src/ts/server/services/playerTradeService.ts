import { ActionLimiter, LimiterResult } from './actionLimiter';
import { HOUR, MINUTE, MAX_MONEY_TRANSFER, INV_DEFAULT_STACK, TRADE_RANGE, TRADE_SLOTS } from '../../common/constants';
import { IClient, IClientService } from '../serverInterfaces';
import { saySystem } from '../chat';
import { isHiddenBy } from '../playerUtils';
import { NotificationService } from './notification';
import { InventoryItem, InventoryItemFlags, InventoryObject, ItemPointerSlot, LocaleIndex, NotificationFlags, PlayerTrade, } from '../../common/interfaces/interfaces';
import { isFriend } from './friends';
import { lPlayerIsOffline, lReachedRejectionLimit, lTargetPlayerIsTooFarAway } from '../localization/langMisc';
import { lCannotTrade, lTradePlayerCanceledTrade, lTradePlayerCanceledTradeBad, lYouOfferlTradePlayersBalanceTooLow,
	lYouOfferlTradePlayersBalanceTooLowBad, lSentTradeRequest, lSentTradeRequestBadName, lTradeFailed, lTradeNotification,
	lTradeSuccess, lTradeYouCanceledTrade,
	lTradeYouDoNotEnoughSpaceInInventory, lTradeNotEnoughSpaceInInventory, lTradeNotEnoughSpaceInInventoryBad,
	lTradeYourBalanceIsLow, lSentTradeRejectBadName, lSentTradeReject,
	emptyTradeEasterEggs, lTradeEmpty } from '../localization/langTrade';
import { addOneItemToInventory, cloneInventory, getInventoryItemById, stringifyItems } from '../../common/inventory';
import { attachDebugMethod, hasFlag, isErrorAlike, sample, times, random } from '../../common/utils';
import { calculateTradesHash } from '../../common/hash';
import { encodeIntractableInterface, INTERACTION_CLOSE } from '../../common/encoders/interactableEncoder';
import { useLocale } from '../../common/localization';
import { AudioSprite } from '../../generated/audioFiles';


const DECLINE_WINDOW = HOUR;
const DECLINE_LIMIT = 8;
const REQUEST_LIFETIME = MINUTE;
const TRADE_TIMEOUT = 10 * MINUTE;


// Inv pointer
// selfIndex pointing at trade slot bar
// index is pointing at inventory
// count the amount of items it can transfer


interface PlayerTracker {
	client: IClient;
	invPointers: ItemPointerSlot[];
	price: number;
	hash: number;
	confirmed: boolean;
	confirmedDeal?: string;
	inventoryClone: InventoryObject;
}

interface TradeTracker {
	id: number;
	timeout: NodeJS.Timeout;
	player0: PlayerTracker;
	player1: PlayerTracker;
}

export class PlayerTradeService implements IClientService {
	private readonly declines = new ActionLimiter(DECLINE_WINDOW, DECLINE_LIMIT);
	private tradeTracker = new Map<number, TradeTracker>();
	private tradeTrackerAccountRef = new Map<string, number>();
	private lastId = 1;

	constructor(
		private readonly notifications: NotificationService,
		private readonly onDeclineLimit: (client: IClient) => void
	) {
		attachDebugMethod('PlayerTradeService', this);
	}
	requestTrade(client: IClient, target: IClient) {
		if (target === client) {
			client.reporter.warn('Player trade: Attempting to trade with self');
			return;
		}

		const activeTrade = this.getClientTrade(client);
		if (activeTrade) {
			this.destroyTrade(activeTrade[0].id);
		}

		const refusal = this.getRefusal(client, target);

		if (refusal !== undefined) {
			return saySystem(client, refusal);
		}

		const requestId: number = this.notifications.addNotification(target, {
			id: 0,
			sender: client,
			sound: AudioSprite.EventNotificationPingAdminnotification,
			name: client.pony.name || '',
			entityId: client.pony.id,
			message: target.localization.get(lTradeNotification),
			flags: NotificationFlags.Accept | NotificationFlags.Reject | NotificationFlags.Ignore |
				(client.pony.nameBad ? NotificationFlags.NameBad : 0),
			accept: () => {
				clearTimeout(expiration);
				this.acceptInvitation(client, target);
			},
			reject: () => {
				clearTimeout(expiration);
				this.rejectInvitation(client, target);
			},
		});

		if (!requestId) {
			return saySystem(client, client.localization.get(lCannotTrade));
		}

		const expiration = setTimeout(() => {
			this.notifications.removeNotification(target, requestId);
		}, REQUEST_LIFETIME);

		const message = target.pony.nameBad ?
			client.localization.get(lSentTradeRequestBadName) :
			client.localization.get(lSentTradeRequest).replace(/\$NAME/g, target.pony.name || '');

		saySystem(client, message);
		client.reporter.systemLog(`Player trade: Trade request to sent to [${target.accountId}]`);
	}

	private getRefusal(client: IClient, target: IClient): string | undefined {
		const notAllowed = client.localization.get(lCannotTrade);
		const acceptsRequests = !target.accountSettings.ignoreItmGifts || isFriend(client, target);

		if (!acceptsRequests || isHiddenBy(client, target)) {
			return notAllowed;
		}

		switch (this.declines.canExecute(client, target)) {
			case LimiterResult.Yes:
				break;
			case LimiterResult.LimitReached:
				return client.localization.get(lReachedRejectionLimit);
			default:
				return notAllowed;
		}

		const gap = Math.hypot(target.pony.x - client.pony.x, target.pony.y - client.pony.y);

		if (client.map !== target.map || gap > TRADE_RANGE) {
			return client.localization.get(lTargetPlayerIsTooFarAway);
		}

		return undefined;
	}

	private createPlayerTracker(client: IClient):PlayerTracker {
		return {
			price: 0,
			client,
			confirmed: false,
			hash: -1,
			invPointers: [],
			inventoryClone: client.inventory.get(),
		};
	}

	private pointersToInvItems(inventory: InventoryObject, pointers: ItemPointerSlot[], modify: boolean) {
		const inv = inventory;
		const items: (InventoryItem | null)[] = times(TRADE_SLOTS, () => null);
		for (const pointer of pointers) {
			if (inv.items[pointer.index]) {
				const source = inv.items[pointer.index]!;
				const target = items[pointer.selfIndex];
				if (target) {
					if (target.id !== source.id) {
						throw new Error('Player trade: Invalid pointer. Different items in same slot');
					}
					target.quantity += pointer.count;
				} else {
					const item = getInventoryItemById(source.id)!(pointer.count, source.damage);
					if (source.data) {
						item.data = { ...source.data };
					}
					items[pointer.selfIndex] = item;
				}
				const currentItem = items[pointer.selfIndex];
				if (currentItem) {
					const invItem = getInventoryItemById(currentItem.id);

					if (invItem && hasFlag(invItem.flags, InventoryItemFlags.ForbidSelling)) {
						throw new Error('Player trade: Invalid pointer item flag forbid selling');
					}

					if (invItem && (invItem.maxQuantity || INV_DEFAULT_STACK) < currentItem.quantity) {
						throw new Error('Player trade: Invalid pointer over stack');
					}
				}

				if (modify) {
					inv.items[pointer.index]!.quantity -= pointer.count;
					if (inv.items[pointer.index]!.quantity <= 0) {
						inv.items[pointer.index] = null;
					}
				}
			} else {
				throw new Error('Player trade: Invalid inventory pointer');
			}
		}
		while (items.length < TRADE_SLOTS) {
			items.push(null);
		}
		return items;
	}

	private acceptInvitation(sender: IClient, receiver: IClient) {
		if (sender.offline || receiver.offline) {
			if (!receiver.offline) {
				saySystem(receiver, receiver.localization.get(lPlayerIsOffline));
			}
			return;
		}
		if (sender.map !== receiver.map) {
			return saySystem(receiver, receiver.localization.get(lTargetPlayerIsTooFarAway));
		}
		for (const client of [sender, receiver]) {
			if (this.getClientTrade(client)) {
				this.cancelTrade(client);
			}
		}
		let tradeId = this.lastId++;

		const tradeTracker: TradeTracker = {
			id: tradeId,
			timeout: setTimeout(() => {
				this.destroyTrade(tradeId);
			}, TRADE_TIMEOUT),
			player0: this.createPlayerTracker(sender),
			player1: this.createPlayerTracker(receiver),
		};
		this.tradeTracker.set(tradeId, tradeTracker);
		this.updateInterface(tradeId);
		this.tradeTrackerAccountRef.set(sender.accountId, tradeId);
		this.tradeTrackerAccountRef.set(receiver.accountId, tradeId);
	}

	private updateInterface(id: number) {
		const tradeTrack = this.tradeTracker.get(id);
		if (tradeTrack) {
			const playerTrade0 = this.getPlayerTrade(tradeTrack.player0);
			const playerTrade1 = this.getPlayerTrade(tradeTrack.player1);
			let message = 0;
			let invalid = false;
			const offline = tradeTrack.player0.client.offline || tradeTrack.player1.client.offline;
			if (offline) {
				message = lPlayerIsOffline;
				invalid = true;
			}

			if (!tradeTrack.player0.client.offline) {
				const buffer = encodeIntractableInterface({
					type: 'playerTrade',
					data: {
						receiver: playerTrade1,
						sender: playerTrade0,
						message: message ? tradeTrack.player0.client.localization.get(message) : '',
						name: tradeTrack.player1.client.pony.nameBad ? '' : tradeTrack.player1.client.pony.name || '',
						invalid,
						pointers: tradeTrack.player0.invPointers
					}
				});
				tradeTrack.player0.client.interactableInterface(buffer);
			}
			if (!tradeTrack.player1.client.offline) {
				const buffer = encodeIntractableInterface({
					type: 'playerTrade',
					data: {
						receiver: playerTrade0,
						sender: playerTrade1,
						message: message ? tradeTrack.player1.client.localization.get(message) : '',
						name: tradeTrack.player0.client.pony.nameBad ? '' : tradeTrack.player0.client.pony.name || '',
						invalid,
						pointers: tradeTrack.player1.invPointers
					}
				});
				tradeTrack.player1.client.interactableInterface(buffer);
			}
		}
	}

	private getPlayerTrade(tracker: PlayerTracker): PlayerTrade {
		const inv = tracker.client.offline ? tracker.inventoryClone : tracker.client.inventory.get();

		let items: (InventoryItem | null)[];
		try {
			items = this.pointersToInvItems(inv, tracker.invPointers, false);
		} catch (error) {
			if (isErrorAlike(error)) {
				tracker.client.reporter.systemLog(error.message);
			} else {
				tracker.client.reporter.systemLog('Player trade error: Cannot convert pointer to inv');
			}
			tracker.invPointers = [];
			items = times(TRADE_SLOTS, () => null);
		}
		return {
			confirmed: tracker.confirmed,
			items,
			price: tracker.price,
		};
	}

	destroyTrade(id: number, reason0?: string, reason1?: string) {
		const trade = this.tradeTracker.get(id);
		if (trade) {
			clearTimeout(trade.timeout);
			this.closeInteract(trade.player0.client);
			this.closeInteract(trade.player1.client);
			if (reason0) {
				saySystem(trade.player0.client, reason0);
			}
			if (reason1) {
				saySystem(trade.player1.client, reason1);
			}
			this.tradeTrackerAccountRef.delete(trade.player0.client.accountId);
			this.tradeTrackerAccountRef.delete(trade.player1.client.accountId);
		}
		this.tradeTracker.delete(id);
	}

	destroyTradeByClient(accountId: string) {
		const id = this.tradeTrackerAccountRef.get(accountId);
		if (id !== undefined) {
			this.destroyTrade(id);
		}
	}

	updateTradePointers(client: IClient, pointers: ItemPointerSlot[]) {
		const tradeObj = this.getClientTrade(client);
		if (tradeObj) {
			const [trade, tradeId, playerTracker] = tradeObj;
			const ok = this.validatePointers(client, pointers);
			if (ok) {
				playerTracker.invPointers = pointers;
				// auto invalidate on items change
				trade.player0.confirmed = false;
				trade.player1.confirmed = false;
			}
			this.updateInterface(tradeId);
		} else {
			client.interactableInterface(INTERACTION_CLOSE);
		}
	}

	cancelTrade(client: IClient) {
		const tradeObj = this.getClientTrade(client);
		if (tradeObj) {
			// eslint-disable-next-line @typescript-eslint/no-unused-vars
			const [_, id, self, other] = tradeObj;
			this.destroyTrade(id);
			const l = client.pony.nameBad ? lTradePlayerCanceledTradeBad : lTradePlayerCanceledTrade;
			saySystem(other.client, other.client.localization.get(l).replace('$NAME', self.client.pony.name || ''));
			saySystem(self.client, self.client.localization.get(lTradeYouCanceledTrade));
		} else {
			client.interactableInterface(INTERACTION_CLOSE);
		}
	}

	private getClientTrade(client: IClient): [TradeTracker, number, PlayerTracker, PlayerTracker] | undefined {
		const tradeId = this.tradeTrackerAccountRef.get(client.accountId);
		if (tradeId !== undefined) {
			const trade = this.tradeTracker.get(tradeId);
			if (trade) {
				const requesterPlayerTrader = [trade.player0, trade.player1].find(player => player.client.accountId === client.accountId)!;
				if (requesterPlayerTrader) {
					const receiverPlayerTrader2 = [trade.player0, trade.player1].find(player => player.client.accountId !== client.accountId)!;
					return [trade, tradeId, requesterPlayerTrader, receiverPlayerTrader2];
				} else {
					client.reporter.mod.other('Player trade: Trade tampering detected!');
				}
			}
		}
		return undefined;
	}

	updateTradePrice(client:IClient, price: number) {
		const tradeObj = this.getClientTrade(client);
		if (tradeObj) {
			const [trade, tradeId, playerTracker] = tradeObj;
			if (price < 0) {
				client.reporter.mod.other('Player trade: Attempted to set negative trade price!');
				return;
			}
			if (price > MAX_MONEY_TRANSFER) {
				price = MAX_MONEY_TRANSFER;
			}
			const have = client.money.get();
			if (price > have) {
				client.reporter.mod.other(`Player trade: Attempted to set price that they do not have! ${price} > ${have}`);
				client.money.set(client.money.get()); // correcting
				return;
			}
			playerTracker.price = price;
			// auto invalidate on items change
			trade.player0.confirmed = false;
			trade.player1.confirmed = false;
			this.updateInterface(tradeId);
		}
	}

	clientDisconnected(client: IClient) {
		const tradeObj = this.getClientTrade(client);
		if (tradeObj) {
			const [trade, id, playerTrade] = tradeObj;
			playerTrade.confirmed = false;

			if (trade.player0.client.offline && trade.player1.client.offline) {
				this.destroyTrade(id);
			} else {
				this.updateInterface(id);
			}
		}
	}

	clientConnected(client: IClient) {
		const tradeObj = this.getClientTrade(client);
		if (tradeObj) {
			tradeObj[2].client = client;
			tradeObj[2].inventoryClone = client.inventory.get();
			this.updateInterface(tradeObj[1]);
		}
	}
	clientOnMapChange(client: IClient) {
		const tradeObj = this.getClientTrade(client);
		if (tradeObj) {
			this.destroyTrade(tradeObj[1]);
		}
	}

	confirmTrade(client: IClient, value: boolean, hash?: number) {
		const tradeObj = this.getClientTrade(client);
		if (tradeObj) {
			const [trade, id, playerTrade] = tradeObj;
			playerTrade.hash = hash || -1;
			if (value && hash) {
				const playerData = [trade.player0, trade.player1].map(t => this.getPlayerTrade(t));
				const serverHash = calculateTradesHash(playerData[0], playerData[1]);

				// check player calculate hash with server calculated hash to ensure player is trading data is sync with server
				if (serverHash === hash) {
					playerTrade.confirmed = value;
					playerTrade.confirmedDeal = JSON.stringify(playerData.map(({ items, price }) => ({ items, price })));
					client.reporter.systemLog(`Player trade: Confirmed`);
				} else {
					client.reporter.systemLog('Player trade: Error (mismatch hash)');
				}
			} else {
				playerTrade.confirmed = value;
				client.reporter.systemLog('Player trade: Rejected');
			}

			const bothConfirmed = trade.player0.confirmed && trade.player1.confirmed;
			const sameDeal = trade.player0.confirmedDeal === trade.player1.confirmedDeal;
			if (bothConfirmed && !sameDeal) {
				trade.player0.confirmed = false;
				trade.player1.confirmed = false;
				client.reporter.systemLog('Player trade: Error (deal changed after confirmation)');
			}

			this.updateInterface(id);
			if (bothConfirmed && sameDeal) {
				this.executeTrade(trade);
			}
		} else {
			client.interactableInterface(INTERACTION_CLOSE);
		}
	}
	private closeInteract(client: IClient) {
		if (!client.offline) {
			client.interactableInterface(INTERACTION_CLOSE);
		}
	}

	private failTrade(tradeTracker: TradeTracker, serverMessage: string, player0Msg?: LocaleIndex | string, player2Msg?: LocaleIndex | string) {
		const player0C = tradeTracker.player0.client;
		const player1C = tradeTracker.player1.client;
		player0C.reporter.systemLog(`Player trade: [${player1C.accountId}] failed: ${serverMessage}`);
		player1C.reporter.systemLog(`Player trade: [${player0C.accountId}] failed: ${serverMessage}`);
		this.closeInteract(player0C);
		this.closeInteract(player1C);
		saySystem(player0C, player0Msg ? useLocale(player0Msg, player0C.localization) : useLocale(lTradeFailed, player0C.localization));
		saySystem(player1C, player2Msg ? useLocale(player2Msg, player1C.localization) : useLocale(lTradeFailed, player1C.localization));
		this.destroyTrade(tradeTracker.id);
	}
	private notEnoughSpaceMessage(client: IClient, fullClient: IClient) {
		const message = fullClient.pony.nameBad ? lTradeNotEnoughSpaceInInventoryBad : lTradeNotEnoughSpaceInInventory;
		return useLocale(message, client.localization).replace('$NAME', fullClient.pony.name || '');
	}
	executeTrade(tradeTracker: TradeTracker) {
		const player0C = tradeTracker.player0.client;
		const player1C = tradeTracker.player1.client;

		// self defending
		if (
			player0C.offline || player1C.offline || !tradeTracker.player0.confirmed || !tradeTracker.player1.confirmed
			|| tradeTracker.player1.hash === -1 || tradeTracker.player0.hash === -1 ||
			!this.validatePointers(player0C, tradeTracker.player0.invPointers) ||
			!this.validatePointers(player1C, tradeTracker.player1.invPointers) ||
			tradeTracker.player1.price > MAX_MONEY_TRANSFER || tradeTracker.player0.price > MAX_MONEY_TRANSFER
		) {
			this.failTrade(tradeTracker, 'Invalid data');
			return;
		}

		player0C.reporter.systemLog(`Player trade: Executing user trade with [${player1C.accountId}]`);
		player1C.reporter.systemLog(`Player trade: Executing user trade with [${player0C.accountId}]`);


		let player0NewMoney = player0C.money.get() - tradeTracker.player0.price;
		let player1NewMoney = player1C.money.get() - tradeTracker.player1.price;

		if (player0NewMoney < 0) {
			const loc = tradeTracker.player0.client.pony.nameBad ? lYouOfferlTradePlayersBalanceTooLowBad: lYouOfferlTradePlayersBalanceTooLow;
			const p1msg = useLocale(loc, tradeTracker.player1.client.localization).replace('$NAME', tradeTracker.player0.client.pony.name || '');
			this.failTrade(tradeTracker, 'Not enough caps', lTradeYourBalanceIsLow, p1msg);
			return;
		}
		if (player1NewMoney < 0) {
			const loc = tradeTracker.player1.client.pony.nameBad ? lYouOfferlTradePlayersBalanceTooLowBad : lYouOfferlTradePlayersBalanceTooLow;
			const p1msg = useLocale(loc, tradeTracker.player0.client.localization).replace('$NAME', tradeTracker.player1.client.pony.name || '');
			this.failTrade(tradeTracker, 'Not enough caps', p1msg, lTradeYourBalanceIsLow);
			return;
		}
		player0NewMoney += tradeTracker.player1.price;
		player1NewMoney += tradeTracker.player0.price;

		const player0Inv = cloneInventory(player0C.inventory.get());
		const player1Inv = cloneInventory(player1C.inventory.get());
		let items0: (InventoryItem | null)[] = [];
		let items1: (InventoryItem | null)[] = [];
		try {
			items0 = this.pointersToInvItems(player0Inv, tradeTracker.player0.invPointers, true);
			items1 = this.pointersToInvItems(player1Inv, tradeTracker.player1.invPointers, true);
		} catch (error) {
			this.failTrade(tradeTracker, 'Pointer error');
			return;
		}

		if (tradeTracker.player0.price === 0 && tradeTracker.player1.price === 0 && items0.filter(i => i).length === 0 && items1.filter(i => i).length === 0) {
			const message = random(1, 100) > 75 ? sample(emptyTradeEasterEggs)! : lTradeEmpty;
			this.failTrade(tradeTracker, 'Empty trade',  message, message);
			return;
		}

		const items0str = stringifyItems(items1!);
		const items1str = stringifyItems(items0!);
		for (let i = 0; i < items0.length; i++) {
			if (items0[i]) {
				while (items0[i]!.quantity){
					if (!addOneItemToInventory(items0[i]!, player1Inv, player1C.inventory.size())) {
						this.failTrade(tradeTracker, 'Unable to add item in to player\'s inventory', this.notEnoughSpaceMessage(player0C, player1C), lTradeYouDoNotEnoughSpaceInInventory);
						return;
					}
				}
			}
		}

		for (let i = 0; i < items1.length; i++) {
			if (items1[i]) {
				while (items1[i]!.quantity) {
					if (!addOneItemToInventory(items1[i]!, player0Inv, player0C.inventory.size())) {
						this.failTrade(tradeTracker, 'Unable to add item in to player\'s inventory', lTradeYouDoNotEnoughSpaceInInventory, this.notEnoughSpaceMessage(player1C, player0C));
						return;
					}
				}
			}
		}

		player0C.reporter.systemLog(`Player trade: Traded with ${player1C.accountId} items: ${items0str} and caps: ${tradeTracker.player1.price}`);
		player1C.reporter.systemLog(`Player trade: Traded with ${player0C.accountId} items: ${items1str} and caps: ${tradeTracker.player0.price}`);
		player0C.inventory.save(player0Inv);
		player1C.inventory.save(player1Inv);
		player1C.money.set(player1NewMoney);
		player0C.money.set(player0NewMoney);
		player0C.inventory.sync();
		player1C.inventory.sync();
		saySystem(player0C, player0C.localization.get(lTradeSuccess));
		saySystem(player1C, player1C.localization.get(lTradeSuccess));

		this.destroyTrade(tradeTracker.id);
	}

	private validatePointers(client: IClient, pointers: ItemPointerSlot[]): boolean {
		const inventory = cloneInventory(client.inventory.get());
		if (inventory.items.length < pointers.length) {
			return false;
		}
		const idValidator = new Map<number, string>();
		for (let i = 0; i < pointers.length; i++) {
			const pointer = pointers[i];
			if (pointer.count <= 0) {
				client.reporter.mod.other(`Player trade: Sent invalid item pointer ${pointer}[${i}]`);
				return false;
			}
			if (pointer.selfIndex < 0 || pointer.selfIndex >= TRADE_SLOTS) {
				return false;
			}
			const item = inventory.items[pointer.index];
			if (!item) {
				return false;
			}
			const data = idValidator.get(pointer.selfIndex);
			if (data) {
				if (data !== item.id) {
					client.reporter.systemLog(`Player trade: Sent invalid item pointer! ID difference on selfIndex`);
					return false;
				}
			} else {
				idValidator.set(pointer.selfIndex, item.id);
			}
			item.quantity -= pointer.count;
			if (item.quantity < 0) {
				client.reporter.mod.other(`Player trade: Sent invalid item pointer ${JSON.stringify(pointer, null, 2)}`);
				return false;
			}
			if (item.quantity === 0) {
				inventory.items[pointer.index] = null;
			}
		}
		return true;
	}

	private rejectInvitation(sender: IClient, receiver: IClient) {
		sender.reporter.systemLog(`Player trade: Sent trade request rejected`);
		const message = receiver.pony.nameBad ?
		sender.localization.get(lSentTradeRejectBadName) :
		sender.localization.get(lSentTradeReject).replace(/\$NAME/g, receiver.pony.name || '');

		saySystem(sender, message);

		if (this.declines.count(sender) >= DECLINE_LIMIT) {
			this.onDeclineLimit(sender);
		}
	}
}
