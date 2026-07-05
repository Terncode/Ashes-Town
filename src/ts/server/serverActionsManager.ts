import { SocketClient, ClientExtensions } from 'ag-sockets';
import * as fs from 'fs';
import { noop, random } from 'lodash';
import { HOUR,  SEASON, HOLIDAY, MINUTE } from '../common/constants';

import {
	updateAccountSafe, timeoutAccount, reportSwearingAccount, reportSpammingAccount,
} from './api/admin-accounts';
import { ServerActions } from './serverActions';
import { IClient, AccountService, GetSettings, SocketStats, TokenData } from './serverInterfaces';
import { createReportSwears, createReportForbidden, createReportSuspicious } from './reporting';
import { createSpamChecker } from './spamChecker';
import { CounterService } from './services/counter';
import { pollHidingDataSave, hidingDataPath } from './services/hiding';
import { World } from './world';
import { chat } from './logger';
import { createSay, LogChat } from './chat';
import { createRunCommand, createCommands, getSpamCommandNames } from './commands/commands';
import { createIgnorePlayer, findClientByEntityId, createClientAndPony } from './playerUtils';
import { createUpdateSettings } from './api/account';
import { findAccountSafe, updateAccount, Account, findFriendIds, findHideIds } from './db';
import { createMove } from './move';
import { liveSettings } from './liveSettings';
import { createIsSuspiciousMessage } from '../common/security';
import { updateCharacterState } from './characterUtils';
import { config } from './config';
import { parseSeason, parseHoliday } from '../common/utils';
import { ClientActionsTemplate } from '../common/clientActionsTemplate';
import { ServerConfig } from '../common/adminInterfaces';
import { IAccount } from '../common/interfaces/dbInterfaces';
import { createServices } from './services/clientServices';
import { Settings } from '../common/interfaces/settingsInterfaces';

async function refreshSettings(account: IAccount) {
	const a = await Account.findOne({ _id: account._id }, 'settings').exec();

	if (a) {
		account.settings = a.settings;
	}
}

export function createServerActionsFactory(
	server: ServerConfig, settings: Settings, getSettings: GetSettings, socketStats: SocketStats
) {
	let world: World;
	const ignorePlayer = createIgnorePlayer(updateAccount);
	const serviceObj = createServices(() => world, ignorePlayer);
	world = new World(server, serviceObj, getSettings, liveSettings, socketStats);

	const spamCounter = new CounterService<string>(2 * HOUR);
	const rapidCounter = new CounterService<number>(1 * MINUTE);
	const swearsCounter = new CounterService<string>(2 * HOUR);
	const forbiddenCounter = new CounterService<string>(4 * HOUR);
	const suspiciousCounter = new CounterService<string>(4 * HOUR);
	const teleportCounter = new CounterService<void>(1 * HOUR);
	const logChatMessage: LogChat = (client, text, type, ignored, target) => chat(server, client, text, type, ignored, target);

	world.season = parseSeason(server.season) || parseSeason(config.season) || SEASON;
	world.holiday = parseHoliday(server.holiday) || parseHoliday(config.holiday) || HOLIDAY;

	try {
		const hidingData = fs.readFileSync(hidingDataPath(server.id), 'utf8');
		if (hidingData) {
			serviceObj.services.hiding.deserialize(hidingData);
		}
	} catch { }

	pollHidingDataSave(serviceObj.services.hiding, server.id);

	serviceObj.services.hiding.changes.subscribe(({ by, who }) => world.notifyHidden(by, who));
	serviceObj.services.hiding.unhidesAll.subscribe(by => world.kickByAccount(by));

	serviceObj.services.hiding.start();
	spamCounter.start();
	swearsCounter.start();
	forbiddenCounter.start();
	suspiciousCounter.start();
	teleportCounter.start();

	const commands = createCommands(world);
	const spamCommands = getSpamCommandNames(commands);
	const runCommand = createRunCommand({ world, notifications: serviceObj.services.notifications, random, liveSettings, party: serviceObj.services.party }, commands);
	const updateSettings = createUpdateSettings(findAccountSafe);
	const accountService: AccountService = {
		update: updateAccountSafe,
		updateSettings: (account, settings) => updateSettings(account, settings).then(noop),
		refreshSettings,
		updateAccount,
		updateCharacterState: (characterId, state) => updateCharacterState(characterId, server.id, state),
	};
	const reportSwears = createReportSwears(swearsCounter, reportSwearingAccount, timeoutAccount);
	const reportForbidden = createReportForbidden(forbiddenCounter, timeoutAccount, server.id);
	const reportSuspicious = createReportSuspicious(suspiciousCounter, server.id);
	const checkSpam = createSpamChecker(spamCounter, rapidCounter, reportSpammingAccount, timeoutAccount);
	const isSuspiciousMessage = createIsSuspiciousMessage(settings);
	const say = createSay(
		world, runCommand, logChatMessage, checkSpam, reportSwears, reportForbidden, reportSuspicious, spamCommands,
		Math.random, isSuspiciousMessage);
	const move = createMove(teleportCounter);

	async function createServerActions(client: ClientActionsTemplate & SocketClient & ClientExtensions & IClient) {
		const { account } = client.tokenData as TokenData;
		const [friendIds, hideIds] = await Promise.all([findFriendIds(account._id), findHideIds(account._id)]);
		createClientAndPony(client, friendIds, hideIds, server, world);

		return new ServerActions(
			client, world, serviceObj, getSettings, server, say, move,
			accountService, ignorePlayer, findClientByEntityId, world.weaponService
		);
	}

	return { world, hiding: serviceObj.services.hiding, createServerActions };
}
