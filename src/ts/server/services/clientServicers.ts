import { UNHIDE_TIMEOUT } from '../../common/constants';
import { reportInviteLimitAccount, reportFriendLimitAccount } from '../api/admin-accounts';
import { SupporterInvite } from '../db';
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

interface Services {
    notifications: NotificationService,
    party: PartyService,
    items: ItemsService,
    money: MoneyTransferService,
    playerTrade: PlayerTradeService,
    supporterInvites: SupporterInvitesService,
    friends: FriendsService,
    hiding: HidingService,
    freeze: FreezeService;
	temporaryEntities: TemporaryEntities;
 }

export interface ServerServices extends Required<IClientService> {
    services: Services,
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
	const temporaryEntities = new TemporaryEntities();

	const services: Services = {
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
	const clientOnMapChange:  IClientService[] = [];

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

	return {
		services,
		clientConnected: client => {
			for (let i = 0; i < clientConnected.length; i++) {
				clientConnected[i].clientConnected!(client);
			}
		},
		clientDisconnected: client => {
			for (let i = 0; i < clientDisconnected.length; i++) {
				clientDisconnected[i].clientDisconnected!(client);
			}
		},
		clientOnMapChange: client => {
			for (let i = 0; i < clientOnMapChange.length; i++) {
				clientOnMapChange[i].clientOnMapChange!(client);
			}
		},
	};
}
