import { UNHIDE_TIMEOUT } from '../../common/constants';
import { reportInviteLimitAccount, reportFriendLimitAccount } from '../api/admin-accounts';
import { SupporterInvite } from '../db';
import { InventoriesService } from './inventoriesService';
import { log } from '../logger';
import { reportInviteLimit } from '../reporting';
import { IClient, IClientService } from '../serverInterfaces';
import { World, findClientByAccountId } from '../world';
import { FreezeService } from './freezeService';
import { FriendsService } from './friends';
import { HidingService } from './hiding';
import { ItemsService } from './itemsService';
import { MoneyTransferService } from './moneyTransferService';
import { NotificationService } from './notification';
import { PartyService } from './party';
import { PlayerTradeService } from './playerTradeService';
import { SupporterInvitesService } from './supporterInvites';
import { TemporaryEntities } from './temporaryEntities';

interface SererServices {
    inventory: InventoriesService;
	notifications: NotificationService;
    party: PartyService;
    items: ItemsService;
    money: MoneyTransferService;
    playerTrade: PlayerTradeService;
    supporterInvites: SupporterInvitesService;
    friends: FriendsService;
    hiding: HidingService;
    freeze: FreezeService;
	temporaryEntities: TemporaryEntities;
 }

export interface ServerServices {
    services: SererServices,
	clientDisconnected(client: IClient): Promise<void>;
    clientConnected(client: IClient): Promise<void>;
	clientOnMapChange(client: IClient): Promise<void>;
}

export function createServices(world: () => World, ignorePlayer: (client: IClient, target: IClient, ignored: boolean) => void): ServerServices {
	const reportInviteLimitFunc = reportInviteLimit(reportInviteLimitAccount, `Party invite limit`);
	const reportFriendLimitFunc = reportInviteLimit(reportFriendLimitAccount, `Friend request limit`);
	const moneyTransferLimitFunc = reportInviteLimit(reportFriendLimitAccount, `Caps request limit`);
	const tradeLimitFunc = reportInviteLimit(reportFriendLimitAccount, `Trade request limit`);

	const notifications = new NotificationService();
	const party = new PartyService(notifications, reportInviteLimitFunc);
	const items = new ItemsService(notifications, reportInviteLimitFunc);
	const money = new MoneyTransferService(notifications, moneyTransferLimitFunc);
	const playerTrade = new PlayerTradeService(notifications, tradeLimitFunc);
	const supporterInvites = new SupporterInvitesService(SupporterInvite, notifications, log);
	const friends = new FriendsService(notifications, reportFriendLimitFunc);
	const hiding = new HidingService(UNHIDE_TIMEOUT, notifications, accountId => findClientByAccountId(world(), accountId), log);
	const freeze = new FreezeService(notifications, hiding, ignorePlayer, world);
	const inventory = new InventoriesService(world);
	const temporaryEntities = new TemporaryEntities();

	const services: SererServices = {
		inventory,
		notifications,
		party,
		items,
		money,
		playerTrade,
		supporterInvites,
		friends,
		hiding,
		freeze,
		temporaryEntities,
	};

	const clientConnected: IClientService[] = [];
	const clientDisconnected: IClientService[] = [];
	const clientOnMapChange: IClientService[] = [];

	for (const service of Object.values(services) as IClientService[]) {
		if (service.clientConnected) {
			clientConnected.push(service);
		}
		if (service.clientDisconnected) {
			clientDisconnected.push(service);
		}
		if (service.clientOnMapChange) {
			clientOnMapChange.push(service);
		}
	}

	const promiseResolver = () => {
		let pr: Promise<void>[] = [];
		return {
			next: (any: void | Promise<void>) => {
				if (any instanceof Promise) {
					if (!pr)
						pr = [any];
					else
						pr.push(any);
				}
				return pr;
			},
			resolve: () => pr ? Promise.all(pr).then(() => Promise.resolve()): Promise.resolve(),
		};
	};

	return {
		services,
		clientConnected: client => {
			const r = promiseResolver();
			for (let i = 0; i < clientConnected.length; i++) {
				r.next(clientConnected[i].clientConnected!(client));
			}
			return r.resolve();
		},
		clientDisconnected: client => {
			const r = promiseResolver();
			for (let i = 0; i < clientDisconnected.length; i++) {
				r.next(clientDisconnected[i].clientDisconnected!(client));
			}
			return r.resolve();
		},
		clientOnMapChange: client => {
			const r = promiseResolver();
			for (let i = 0; i < clientOnMapChange.length; i++) {
				r.next(clientOnMapChange[i].clientOnMapChange!(client));
			}
			return r.resolve();
		},
	};
}
