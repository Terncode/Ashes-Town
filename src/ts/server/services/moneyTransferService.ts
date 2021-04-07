import { ActionLimiter, LimiterResult } from './actionLimiter';
import { HOUR, TRADE_RANGE, MINUTE, MAX_MONEY_TRANSFER } from '../../common/constants';
import { IClient } from '../serverInterfaces';
import { saySystem } from '../chat';
import { isHiddenBy } from '../playerUtils';
import { NotificationService } from './notification';
import { NotificationFlags } from '../../common/interfaces';
import { isFriend } from './friends';
import { getCapsCounter } from '../serverUtils';

const DECLINE_WINDOW = HOUR;
const DECLINE_LIMIT = 8;
const REQUEST_LIFETIME = MINUTE;

export class MoneyTransferService {
	private readonly declines = new ActionLimiter(DECLINE_WINDOW, DECLINE_LIMIT);
	private readonly expirations = new Map<number, NodeJS.Timeout>();
	private currencyName = 'caps';

	constructor(
		private readonly notifications: NotificationService,
		private readonly onDeclineLimit: (client: IClient) => void
	) {}

	moneyTransferMoney(client: IClient, target: IClient, amount: number) {
		if (target === client) {
			client.reporter.warn(`Attempting to transfer ${this.currencyName} to self`);
			return;
		}

		const refusal = this.getRefusal(client, target, amount);

		if (refusal !== undefined) {
			return saySystem(client, refusal);
		}

		if (client.cancelTransfer) {
			client.cancelTransfer();
			client.cancelTransfer = undefined;
		}

		const requestId = this.notifications.addNotification(target, {
			id: 0,
			sender: client,
			name: client.pony.name || '',
			entityId: client.pony.id,
			message: `<div class="text-item"><b>Transferring ${this.currencyName}</b></div><b>#NAME#</b> is transferring you ${amount} ${this.currencyName}`,
			flags: NotificationFlags.Accept | NotificationFlags.Reject | NotificationFlags.Ignore |
				(client.pony.nameBad ? NotificationFlags.NameBad : 0),
			accept: notificationId => this.acceptTransfer(notificationId, client, target, amount),
			reject: notificationId => this.rejectTransfer(notificationId, client, target),
		});

		this.expirations.set(requestId, setTimeout(() => {
			this.notifications.removeNotification(target, requestId);
			this.expirations.delete(requestId);
			client.cancelTransfer = undefined;
		}, REQUEST_LIFETIME));

		client.cancelTransfer = () => {
			this.notifications.removeNotification(target, requestId);
			this.clearExpiration(requestId);
		};

		const recipient = target.pony.nameBad ? '' : ` to ${target.pony.name}`;
		saySystem(client, `Sent transfer request${recipient}`);
		client.reporter.systemLog(`Transfer ${amount} ${this.currencyName} request to [${target.accountId}]`);
	}

	private getRefusal(client: IClient, target: IClient, amount: number): string | undefined {
		const notAllowed = `Cannot transfer ${this.currencyName}`;
		const acceptsRequests = !target.accountSettings.ignoreItemGifts || isFriend(client, target);

		if (!acceptsRequests || isHiddenBy(client, target)) {
			return notAllowed;
		}

		if (!this.hasEnoughCaps(client, amount)) {
			return `You don't enough ${this.currencyName}`;
		}

		switch (this.declines.canExecute(client, target)) {
			case LimiterResult.Yes:
				break;
			case LimiterResult.LimitReached:
				return 'Reached rejection limit';
			default:
				return notAllowed;
		}

		const gap = Math.hypot(target.pony.x - client.pony.x, target.pony.y - client.pony.y);

		if (client.map !== target.map || gap > TRADE_RANGE) {
			return 'Target player is too far away';
		}

		return client.offline ? 'Player is offline' : undefined;
	}

	private acceptTransfer(id: number, sender: IClient, receiver: IClient, amount: number) {
		this.clearExpiration(id);
		sender.cancelTransfer = undefined;

		if (sender.offline && !receiver.offline) {
			saySystem(receiver, `Transfer failed. Player is offline`);
		}
		if (!sender.offline && receiver.offline) {
			saySystem(sender, `Transfer failed. Player is offline`);
		}

		if (sender.offline || receiver.offline) {
			return;
		}

		if (this.hasEnoughCaps(sender, amount)) {
			const senderMoney = sender.money.get();
			const receiverMoney = receiver.money.get();
			const newSenderMoney = senderMoney - amount;
			const newReceiverMoney = receiverMoney + amount;
			sender.money.set(newSenderMoney);
			receiver.money.set(newReceiverMoney);

			saySystem(sender, `Transferred ${amount} ${this.currencyName}`);
			saySystem(receiver, `Transferred ${amount} ${this.currencyName}`);

			sender.reporter.systemLog(`Transfer accepted by [${receiver.accountId}](${amount}). Caps ${senderMoney} -> ${newSenderMoney}`);
			receiver.reporter.systemLog(`Received ${amount} ${this.currencyName} from [${sender.accountId}]. ${receiverMoney} -> ${newReceiverMoney}`);
		}
		else {
			receiver.reporter.systemLog(`Cancelled transfer ${amount} ${this.currencyName} from [${sender.accountId}] due to decreased amount of ${this.currencyName}`);
			saySystem(sender, `Transferred failed. You do not have enough ${this.currencyName}!`);
			saySystem(receiver, `Transferred failed. Sender dose not have enough ${this.currencyName}!`);
		}
	}

	private rejectTransfer(id: number, sender: IClient, receiver: IClient) {
		this.clearExpiration(id);
		sender.cancelTransfer = undefined;
		sender.reporter.systemLog(`Transfer request ${this.currencyName} transfer`);
		let message = '';
		if (!receiver.pony.nameBad) {
			message += `${receiver.pony.name} rejected ${this.currencyName} transfer`;
		} else {
			message += `Transfer ${this.currencyName} request rejected`;
		}
		saySystem(sender, message);

		if (this.declines.count(sender) >= DECLINE_LIMIT) {
			this.onDeclineLimit(sender);
		}
	}

	private clearExpiration(requestId: number) {
		const timer = this.expirations.get(requestId);

		if (timer === undefined) {
			DEVELOPMENT && console.error(`Request ${requestId} has no expiration`);
			return;
		}

		this.expirations.delete(requestId);
		clearTimeout(timer);
	}

	private hasEnoughCaps(client: IClient, amount: number): boolean {
		if (amount > MAX_MONEY_TRANSFER) {
			client.reporter.danger(`Tried to transfer more ${this.currencyName} that is allowed!`);
			return false;
		}
		if (amount <= 0) {
			client.reporter.danger(`Tried to transfer less ${this.currencyName} that is allowed!`);
			return false;
		}
		const moneyCount = getCapsCounter(client.account);
		return amount <= moneyCount;
	}
}
