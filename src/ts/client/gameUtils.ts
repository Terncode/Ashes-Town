import { Notification } from '../common/interfaces/interfaces';
import { PonyTownGame } from './game';
import { attachDebugMethod, removeById } from '../common/utils';
import { DefinedLocalization } from '../common/localization';

export function addNotification({ notifications }: PonyTownGame, notification: Notification) {
	const open = notifications.length === 0;

	notifications.push(notification);

	setTimeout(() => {
		notification.open = open;
		notification.fresh = false;
	}, 500);
}

export function removeNotification({ notifications }: PonyTownGame, id: number) {
	const notification = removeById(notifications, id);

	if (notification && notification.open && notifications.length) {
		notifications[0].open = true;
	}
}

export function resetGameFields(game: PonyTownGame) {
	game.loaded = false;
	game.placeInQueue = 0;
	game.__playerId = undefined;
	game.__playerName = undefined;
	game.__playerInfo = undefined;
	game.__playerCRC = undefined;
	game.__party = undefined;
	game.whisperTo = undefined;
	game.messageQueue = [];
	game.lastWhisperFrom = undefined;
	game.__playerCharId = undefined;
	game.onPartyUpdate.next();
	game.fallbackPonies.clear();
	game.audioEngine?.stopAll();
	game.clearPingTimeout();
}

export function markGameAsLoaded(game: PonyTownGame) {
	if (!game.loaded) {
		game.loaded = true;
		game.fullyLoaded = false;
		setTimeout(() => game.fullyLoaded = true, 300);
	}
}

export function isSelected(game: PonyTownGame, id: number) {
	return game.__selected && game.__selected!.id === id;
}

export const definedLocalization = new DefinedLocalization();
if (DEVELOPMENT) {
	attachDebugMethod('definedLocalization', definedLocalization);
}
