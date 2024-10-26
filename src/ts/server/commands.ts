import { range, compact, escapeRegExp, random, sample } from 'lodash';
import {
	MessageType, ChatType, Expression, Eye, Muzzle, Action, toAnnouncementMessageType, NotificationFlags, CreateInventoryItem
} from '../common/interfaces/interfaces';
import { hasRole } from '../common/accountUtils';
import { intercom, utilitypoleMega, firefly, bat, spritebot, radio1,
	cloud, getEntityType, getEntityTypeName } from '../common/entities';
import { emojis } from '../common/emoji';
import { IClient, ServerMap, MapUsage, ServerNotification } from './serverInterfaces';
import { World, goToMap } from './world';
import { NotificationService } from './services/notification';
import { UserError, isUserError } from './userError';
import { parseExpression, expression } from '../common/expressionUtils';
import { filterBadWords } from '../common/swears';
import { randomString } from '../common/stringUtils';
import {
	getCounter, holdItem, playerBlush, exprLock,
	setEntityExpression, execAction, teleportTo, shootConfetti, setDrunk, drinkBeverage,
	drunkAnimation, getDrunkenness, togglePlayerLove, togglePlayerCry, togglePlayerSleep, applyDrunkExpression,
	isValidMapForEditing, generateLimitMessage, getMapObjectLimit, mapEditableObjectLimit, getMapWallLimit, mapEditableWallLimit,
	togglePlayerDrunk, eatHeldItem, isDrink, isEatable, killPlayer, clearEffects, createHealthHandler
} from './playerUtils';
import { isCommand, processCommand, clamp, flatten, includes, randomPoint, parseSeason, parseHoliday, isErrorAlike, delay, createFSSafeName, findClosestWord } from '../common/utils';
import { createNotifyUpdate, createShutdownServer } from './api/internal';
import { logger } from './logger';
import { pathTo } from './paths';
import { sayTo, sayToEveryone, sayToOthers, sayToAll, saySystem } from './chat';
import { resetTiles } from './serverRegion';
import {
	findEntities, loadMapFromFile, saveMapToFile, saveEntitiesToFile, getSizeOfMap,
	saveMapToFileBinaryAlt, saveRegionCollider, saveMap, loadMap, isPrivateMap, getWallsCount, setMapLimits, saveMapInStore, loadMapFromStore, clearMap, saveMapEditorCache, loadMapCache
} from './serverMap';
import { tileWidth, tileHeight, MAX_DRUNK, MAX_GHOSTING, MAX_HEALTH, SupporterTier, } from '../common/constants';
import { PartyService } from './services/party';
import { swapCharacter } from './characterUtils';
import { writeFileAsync } from 'fs';
import { Account } from './db';
import { defaultHouseSave, emptyHouseSave, removeToolbox, restoreToolbox } from './maps/houseMap';
// import { removeCampfire } from './mapUtils';
import { WeatherController } from './controllers/weatherController';
import { isDrunk } from '../common/entities/entityUtils';
import { updateEntityOptions } from './entityUtils';
import { inventoryStoreHoldableItem } from './inventoryServerUtils';
import { inventoryItems, sortInventory } from '../common/inventory';
import { InventoriesService } from './services/inventoriesService';
import { hasToyUnlocked, toys, toysCount} from '../common/toys';
import { getCollectedToysCount } from './toysServer';
import { getRegionGlobal } from '../common/region';
import { Weather, Season } from '../common/interfaces/commonInterfaces';
import { ServerLiveSettings, GameServerSettings } from '../common/interfaces/settingsInterfaces';
import { lAvailableWeather, lCampfireNone, lCampfireRemoved, lCantConsumeThis, lCleared, lHoldingPlush, lHoldingToy, lLoaded, lOnlyOnPartyIsland, lOnlyPartyLeaderCanDoThis, lOnlyPartyLeaderCanSaveHouse, lOnlySup2, lReset, lSaved, lToolboxRemoved, lToolboxRestored, lToyDoesntExist, lToyLocked } from '../common/localization/langUnsorted';
import { AudioSprite } from '../generated/audioFiles';

export interface CommandContext {
	world: World;
	notifications: NotificationService;
	liveSettings: ServerLiveSettings;
	party: PartyService;
	random: (min: number, max: number, floating?: boolean) => number;
}

export type CommandHandler = (
	context: CommandContext, client: IClient, message: string, type: ChatType, target: IClient | undefined,
	settings: GameServerSettings
) => any;

export interface Command {
	names: string[];
	help: string;
	role: string;
	spam?: boolean;
	handler: CommandHandler;
}

function hasRoleNull(client: IClient, role: string) {
	if (!role || hasRole(client.account, role))
		return true;
	const supporterLevel = client.supporter ?? -0xF;

	return (role === 'sup1' && (supporterLevel >= 1 || client.mod)) ||
		(role === 'sup2' && (supporterLevel >= 2 || client.mod)) ||
		(role === 'sup3' && (supporterLevel >= 3 || client.mod));
}

function command(names: string[], help: string, role: string, handler: CommandHandler, spam = false): Command {
	return { names, help, role, handler, spam };
}

function emote(names: string[], expr: Expression, timeout?: number, cancellable?: boolean) {
	return command(names, '', '', ({ }, client) => {
		if (exprLock(client) && isDrunk(getDrunkenness(client))) {
			saySystem(client, 'Unable to use this command while drunk');
			return;
		}
		setEntityExpression(client.pony, expr, timeout, cancellable);
	});
}

function action(names: string[], action: Action) {
	return command(names, '', '', ({ world }, client, _, __, ___, settings) => {
		if (exprLock(client) && isDrunk(getDrunkenness(client))) {
			saySystem(client, 'Unable to use this action while drunk');
			return;
		}
		execAction(client, action, settings, world);
	});
}

function adminModChat(names: string[], help: string, role: string, type: MessageType) {
	return command(names, help, role, ({ }, client, message, _, __, settings) => {
		sayToEveryone(client, message, filterBadWords(message), type, settings);
	});
}

function parseWeather(value: string): Weather | undefined {
	switch (value.toLowerCase()) {
		case 'none': return Weather.None;
		case 'rain': return Weather.Rain;
		case 'radstorm': return Weather.RadStorm;
		case 'fog': return Weather.Fog;
		case 'autumnwind': return Weather.AutumnWind;
		case 'snow': return Weather.Snow;
		case 'blizzard': return Weather.Blizzard;
		default: return undefined;
	}
}

function getSpawnTarget(map: ServerMap, message: string) {
	if (message === 'spawn') {
		return randomPoint(map.spawnArea);
	}

	const spawn = map.spawns.get(message);

	if (spawn) {
		return randomPoint(spawn);
	}
	const trimmed = message.trim();
	const match = /^(\d+.?\d*) (\d+.?\d*)$/.exec(trimmed);

	if (!match) {
		const word = findClosestWord(trimmed, ['spawn', ...(Array.from(map.spawns).map(e => e[0]))]);
		if (word) {
			throw new UserError(`Location "${trimmed}" not found. Did you mean "${word}"`);
		}

		throw new UserError('invalid parameters');
	}

	const [, tx, ty] = match;
	const x = clamp(+tx, 0, map.width - 0.5 / tileWidth);
	const y = clamp(+ty, 0, map.height - 0.5 / tileHeight);
	return { x, y };
}

function execWithFileName(client: IClient, message: string, action: (fileName: string) => Promise<any>) {
	const fileName = message.replace(/[^a-zA-Z0-9_-]/g, '');

	if (!fileName) {
		throw new UserError('invalid file name');
	}

	action(fileName)
		.catch(e => (logger.error(e), e.message))
		.then(error => saySystem(client, error || 'saved'));
}

function shouldNotBeCalled() {
	throw new Error('Should not be called');
}


// function isMapForEditing(map: ServerMap, client: IClient) {
// 	if (map.id === 'house' || map.id === 'house2') {
// 		null;
// 	} else {
// 		saySystem(client, 'Can only be done outside the house');
// 		return false;
// 	}

// 	return true;
// }

// function hasCampfire(map: ServerMap, type: number) {
// 	for (const region of map.regions) {
// 		for (const entity of region.entities) {
// 			if (entity.type === type) {
// 				return entity;
// 			}
// 		}
// 	}

// 	return undefined;
// }

let interval: any;

export function createCommands(world: World): Command[] {
	const commands = compact([
		// chat
		command(['help', 'h', '?'], '/help - show help', '', ({ }, client) => {
			const help = commands
				.filter(c => c.help && hasRoleNull(client, c.role))
				.map(c => c.help)
				.join('\n');

			saySystem(client, help);
		}),
		command(['roll', 'rand', 'random'], '/roll [[min-]max] - randomize a number', '',
			({ random }, client, args, type, target, settings) => {
				const ROLL_MAX = 1000000;
				const [, min, max] = /^(?:(\d+)-)?(\d+)$/.exec(args) || ['', '', ''];
				const minValue = clamp((min ? parseInt(min, 10) : 1) | 0, 0, ROLL_MAX);
				const maxValue = clamp((max ? parseInt(max, 10) : 100) | 0, minValue, ROLL_MAX);
				const result = args === '🍎' ? args : random(minValue, maxValue);
				const message = `🎲 rolled ${result} of ${minValue !== 1 ? `${minValue}-` : ''}${maxValue}`;
				sayToOthers(client, message, toAnnouncementMessageType(type), target, settings);
			}, true),
		command(['s', 'say'], '/s - say', '', shouldNotBeCalled),
		command(['c', 'ooc'], '/c - out of character text', '', shouldNotBeCalled),
		command(['p', 'party'], '/p - party chat', '', shouldNotBeCalled),
		command(['t', 'think'], '/t - thinking balloon', '', shouldNotBeCalled),
		command(['w', 'whisper'], '/w <name> - whisper to player', '', shouldNotBeCalled),
		command(['r', 'reply'], '/r - reply to whisper', '', shouldNotBeCalled),
		command(['shrug'], '/shrug - ¯\\_(ツ)_/¯', '', shouldNotBeCalled),
		command(['e'], '/e - set permanent expression', '', ({ }, client, message) => {
			if (exprLock(client) && isDrunk(getDrunkenness(client))) {
				saySystem(client, 'Unable to use this command while drunk');
				return;
			}
			client.pony.exprPermanent = parseExpression(message, true);
			setEntityExpression(client.pony, undefined, 0);
		}),

		// actions
		command(['turn'], '/turn - turn head', '', ({ world }, client, _, __, ___, settings) => {
			execAction(client, Action.TurnHead, settings, world);
		}),
		command(['boop', ')'], '/boop or /) - a boop', '', ({ }, client, message, _, __, settings) => {
			const expression = parseExpression(message, true);

			if (expression) {
				setEntityExpression(client.pony, expression, 800);
			}

			execAction(client, Action.Boop, settings, world);
		}),
		command(['drop'], '/drop - drop held item', '', ({ }, client, _, __, ___, settings) => {
			execAction(client, Action.Drop, settings, world);
		}),
		command(['remove', 'rrr', 'rm'], '/remove - remove held item', '', ({ }, client, _, __, ___, settings) => {
			execAction(client, Action.Remove, settings, world);
		}),
		command(['droptoy'], '/droptoy - drop held toy', '', ({ }, client, _, __, ___, settings) => {
			execAction(client, Action.DropToy, settings, world);
		}),
		// command(['open'], '/open - open gift', '', ({ }, client) => {
		// 	openGift(client);
		// }),
		command(['pop'], '/pop - pop confetti', '', ({ }, client) => {
			shootConfetti(client);
		}),

		// counters
		// command(['gifts'], '/gifts - show gift score', '', ({ }, client, _, type, target, settings) => {
		// 	sayToOthers(client, `collected ${getCounter(client, 'gifts')} 🎁`, toAnnouncementMessageType(type), target, settings);
		// }, true),
		// command(['confetti'], '/confetti - show confetti score', '', ({ }, client, _, type, target, settings) => {
		// 	sayToOthers(client, `collected ${getCounter(client, 'confetti')} 🎉`, toAnnouncementMessageType(type), target, settings);
		// }, true),
		// command(['mintals', 'mintal'], '/mintals - show Mint-als score', '', ({ }, client, _, type, target, settings) => {
		// 	sayToOthers(client, `collected ${getCounter(client, 'mintals')} 🍬`, toAnnouncementMessageType(type), target, settings);
		// }, true),
		// command(['eggs'], '/eggs - show egg score', '', ({ }, client, _, type, target, settings) => {
		// 	sayToOthers(client, `collected ${getCounter(client, 'eggs')} 🥚`, toAnnouncementMessageType(type), target, settings);
		// }, true),
		command(['caps', 'cap'], '/caps - show cap score', '', ({ }, client, _, type, target, settings) => {
			sayToOthers(client, `collected ${getCounter(client, 'caps')} 🍀`, toAnnouncementMessageType(type), target, settings);
		}, true),
		command(['toys'], '/toys - show number of collected toys', '', ({ }, client, _, type, target, settings) => {
			const { collected, total } = getCollectedToysCount(client);
			sayToOthers(client, `collected ${collected}/${total} toys`, toAnnouncementMessageType(type), target, settings);
		}),

		// other
		command(['unstuck'], '/unstuck - respawn at spawn point', '', async ({ world }, client) => {
			if (client.frozen)
				return saySystem(client, 'This command won\'t help you in this situation');

			if (isPrivateMap(client.map)) {
				goToMap(world, client, 'main');
			} else {
				world.resetToSpawn(client);
				world.kick(client, '/unstuck');
			}

		}),
		command(['leave'], '/leave - leave the game', '', ({ world }, client) => {
			if (client.frozen)
				return saySystem(client, 'You may not leave the game right now!');

			world.kick(client, '/leave');
		}),

		// pony states
		command(['sit'], '/sit - sit down or stand up', '', shouldNotBeCalled),
		command(['lie', 'lay'], '/lie - lie down or sit up', '', shouldNotBeCalled),
		command(['fly'], '/fly - fly up or fly down', '', shouldNotBeCalled),
		command(['open-wings', 'openwings', 'extend-wings', 'extendwings' ], '/open-wings - opens wings', '', shouldNotBeCalled),
		command(['stand'], '/stand - stand up', '', shouldNotBeCalled),

		// emotes
		command(['blush'], '', '', ({ }, client, message) => {
			if (exprLock(client) && isDrunk(getDrunkenness(client))) {
				saySystem(client, 'Unable to use this command while drunk');
				return;
			}
			playerBlush(client.pony, message);
		}),
		command(['love', '<3'], '', '', ({ }, client, message) => togglePlayerLove(client, message)),
		command(['bubbles'], '', '', ({ }, client, message) => togglePlayerDrunk(client, message)),
		command(['sleep', 'zzz'], '', '', ({ }, client, message) => togglePlayerSleep(client, message)),
		command(['cry'], '', '', ({ }, client, message) => togglePlayerCry(client, message)),

		// expressions
		emote(['smile', 'happy'], expression(Eye.Neutral, Eye.Neutral, Muzzle.Smile)),
		emote(['frown'], expression(Eye.Neutral, Eye.Neutral, Muzzle.Frown)),
		emote(['angry'], expression(Eye.Angry, Eye.Angry, Muzzle.Frown)),
		emote(['sad'], expression(Eye.Sad, Eye.Sad, Muzzle.Frown)),
		emote(['thinking'], expression(Eye.Neutral, Eye.Frown2, Muzzle.Concerned)),

		// actions
		action(['yawn'], Action.Yawn),
		action(['laugh', 'lol', 'haha', 'хаха', 'jaja'], Action.Laugh),
		action(['sneeze', 'achoo'], Action.Sneeze),
		action(['excite', 'tada'], Action.Excite),
		action(['nod', 'yes', 'da'], Action.Nod),
		action(['magic'], Action.Magic),
		action(['kiss'], Action.Kiss),

		// house
		command(['savehouse'], '/savehouse - saves current house setup', '', async ({ }, client) => {
			if (!isValidMapForEditing(client.map, client, true, false))
				return;

			if (client.party && client.party.leader !== client) {
				return saySystem(client, client.localization.get(lOnlyPartyLeaderCanSaveHouse));
			}

			setMapLimits(client.map, client);
			const limit = client.map.editableObjectLimits;
			if (client.map.editableEntitiesCount > limit) {
				saySystem(client, 'Saving failed! Your house has too many objects');
				return;
			}
			const wallLimit = client.map.editableWallLimits;
			const wallCount = getWallsCount(client.map);
			if (wallLimit && wallCount !== undefined && wallCount > wallLimit) {
				saySystem(client, 'Saving failed! Your house has too many walls');
				return;
			}

			client.lastMapLoadOrSave = Date.now();

			const savedMap = JSON.stringify(saveMap(client.map,
				{ saveTiles: true, saveEntities: true, saveWalls: true, saveOnlyEditableEntities: true }));

			DEVELOPMENT && console.log(savedMap);

			client.account.savedMap = savedMap;
			await Account.updateOne({ _id: client.accountId }, { savedMap }).exec();

			saySystem(client, client.localization.get(lSaved));
			client.reporter.systemLog(`Saved house`);
		}),
		command(['loadhouse'], '/loadhouse - loads saved house setup', '', ({ world }, client) => {
			if (!isValidMapForEditing(client.map, client, true, true))
				return;

			if (!client.account.savedMap)
				return saySystem(client, 'No saved map state');

			client.lastMapLoadOrSave = Date.now();

			setMapLimits(client.map, client);
			loadMap(world, client.map, JSON.parse(client.account.savedMap),
				{ loadEntities: true, loadWalls: true, loadEntitiesAsEditable: true });

			saySystem(client, client.localization.get(lLoaded));
			client.reporter.systemLog(`Loaded house`);
		}),
		command(['resethouse'], '/resethouse - resets house setup to original state', '', ({ }, client) => {
			if (!isValidMapForEditing(client.map, client, true, true))
				return;

			client.lastMapLoadOrSave = Date.now();

			setMapLimits(client.map, client);
			if (defaultHouseSave) {
				loadMap(world, client.map, defaultHouseSave,
					{ loadEntities: true, loadWalls: true, loadEntitiesAsEditable: true });
			}

			saySystem(client, client.localization.get(lReset));
			client.reporter.systemLog(`Reset house`);
		}),
		command(['clearhouse', 'cleanhouse'], '/clearhouse - makes house empty', '', ({ }, client) => {
			if (!isValidMapForEditing(client.map, client, true, true))
				return;

			client.lastMapLoadOrSave = Date.now();

			setMapLimits(client.map, client);
			if (emptyHouseSave) {
				loadMap(world, client.map, emptyHouseSave,
					{ loadEntities: true, loadWalls: true, loadEntitiesAsEditable: true });
			}

			saySystem(client, client.localization.get(lCleared));
			client.reporter.systemLog(`Clear house`);
		}),
		command(['lockhouse'], '/lockhouse - prevents other people from changing the house', '', ({ }, client) => {
			if (!isValidMapForEditing(client.map, client, false, true))
				return;

			client.map.editingLocked = true;

			saySystem(client, 'House locked');
			client.reporter.systemLog(`House locked`);
		}),
		command(['unlockhouse'], '/unlockhouse - enables editing by other people', '', ({ }, client) => {
			if (!isValidMapForEditing(client.map, client, false, true))
				return;

			client.map.editingLocked = false;

			saySystem(client, 'House unlocked');
			client.reporter.systemLog(`House unlocked`);
		}),
		command(['removetoolbox'], '/removetoolbox - removes toolbox from the house', '', ({ world }, client) => {
			if (!isValidMapForEditing(client.map, client, true, true))
				return;

			client.lastMapLoadOrSave = Date.now();

			removeToolbox(world, client.map);

			saySystem(client, client.localization.get(lToolboxRemoved));
			client.reporter.systemLog(`Toolbox removed`);
		}),
		command(['restoretoolbox'], '/restoretoolbox - restores toolbox to the house', '', ({ }, client) => {
			if (!isValidMapForEditing(client.map, client, true, true))
				return;

			client.lastMapLoadOrSave = Date.now();

			restoreToolbox(world, client.map);

			saySystem(client, client.localization.get(lToolboxRestored));
			client.reporter.systemLog(`Toolbox restored`);
		}),
		command(['objectlimit', 'objectlimits'], '/objectlimit - shows object limits for the current map', '' , (_, client) => {
			const objectLimit = client.map.editableObjectLimits;

			if (!objectLimit) {
				return saySystem(client, 'This map does not have object limits');
			} else {
				if (client.party && client.party.leader !== client) {
					return saySystem(client, `Object count ${client.map.editableEntitiesCount}/${objectLimit}`);
				}
				const limits = getMapObjectLimit(client.map.id);
				const limitText = limits ? generateLimitMessage(client, limits) : '';
				const mapLimit = mapEditableObjectLimit(client.map, client) || 0;
				return saySystem(client, `Object count ${client.map.editableEntitiesCount}/${mapLimit}\n${limitText}`);
			}
		}),

		command(['walllimits'], '/walllimits - shows wall limits for the current map', '' , (_, client) => {
			const wallLimit = client.map.editableWallLimits;
			if (!wallLimit) {
				return saySystem(client, 'This map does not have wall limits');
			} else {
				const count = getWallsCount(client.map) || 0;
				if (client.party && client.party.leader !== client) {
					return saySystem(client, `Wall count ${count}/${wallLimit}`);
				}
				const limits = getMapWallLimit(client.map.id);
				const limitText = limits ? generateLimitMessage(client, limits) : '';
				const mapLimit = mapEditableWallLimit(client.map, client) || 0;
				return saySystem(client, `Wall count ${count}/${mapLimit}\n${limitText}`);
			}
		}),
		command(['rc', 'removecampfire'], '/removecampfire - removes campfire from the map', '', ({ world }, client) => {
			const entities = world.serverServices.services.temporaryEntities.removeAllFireEntity(client);
			if (entities) {
				saySystem(client, client.localization.get(lCampfireRemoved));
				client.reporter.systemLog(`Removed ${entities} campfires`);
			} else {
				saySystem(client, client.localization.get(lCampfireNone));
				client.reporter.systemLog(`No campfire to remove`);
			}
		}),

		// supporters
		command(['swap'], '/swap <name> - swap character', '', async ({ world }, client, message) => {
			if (!message) {
				return saySystem(client, `You need to provide name of the character`);
			}

			const regex = new RegExp(`^${escapeRegExp(message)}$`, 'i');
			const query = { account: client.account._id, name: { $regex: regex } };
			await swapCharacter(client, world, query);
		}),
		command(['s1'], '', 'sup1', shouldNotBeCalled),
		command(['s2'], '', 'sup2', shouldNotBeCalled),
		command(['s3'], '', 'sup3', shouldNotBeCalled),
		command(['ss'], '/ss - supporter text', 'sup1', shouldNotBeCalled),

		// mod
		adminModChat(['m'], '/m - mod text', 'mod', MessageType.Mod),
		command(['emotetest'], '/emotetest - print all emotes', 'mod', (_context, client) => {
			let text = '';

			for (let i = 0; i < emojis.length;) {
				if (text) {
					text += '\n';
				}

				for (let j = 0; i < emojis.length && j < 20; j++ , i++) {
					text += emojis[i].symbol;
				}
			}

			sayTo(client, client.pony, text, MessageType.Chat);
		}),
		command(['goto'], '/goto <id> [<instance>]', 'mod', ({ world }, client, message) => {
			if (client.frozen) {
				return saySystem(client, 'Command disabled');
			}

			const [id = '', instance] = message.split(' ');
			if (id === '') {
				saySystem(client, 'Usage of command "/goto" is deprecated.\nUse "/goto main" instead');
				return;
			}
			const map = world.maps.find(map => map.id === id && map.instance === instance);

			if (map) {
				const { x, y } = randomPoint(map.spawnArea);
				world.switchToMap(client, map, x, y);
			} else {
				const name = findClosestWord(id, world.maps.map(e => e.id));
				if (name) {
					saySystem(client, `Map "${id}" not exist. Did you mean "${name}"`);
				} else {
					saySystem(client, `Map "${id}" not exist`);
				}
			}
		}),
		//command(['tp'], '/tp <location> | <x> <y> - teleport to location', ('op') || ('mod'), (_context, client, message) => {
		//	if (client.frozen) {
		//		return saySystem(client, 'This command has been blocked by extraterrestrial force');
		//	}
		//	const { x, y } = getSpawnTarget(client.map, message);
		//	teleportTo(client, x, y);
		//}),
		command(['tp'], '/tp <location> | <x> <y> - teleport to location', 'op', (_context, client, message) => {
			if (client.frozen) {
				return saySystem(client, 'This command has been blocked by extraterrestrial force');
			}
			const { x, y } = getSpawnTarget(client.map, message);
			teleportTo(client, x, y);
		}),
		command(['tp'], '/tp <location> | <x> <y> - teleport to location', 'mod', (_context, client, message) => {
			if (client.frozen) {
				return saySystem(client, 'This command has been blocked by extraterrestrial force');
			}
			const { x, y } = getSpawnTarget(client.map, message);
			teleportTo(client, x, y);
		}),

		//command(['afk'], 'AFK', '', ({ }, client, message) => {
		//	playerSleep(client.pony, message), holdItem(client.pony, getEntityType('apple'));
		//}),

		//command(['afk'], '', '', ({ }, { pony }, message) => playerAFK(pony, message)),

		// command(['give'], '/give <name> - hold item', '', ({ }, client, message) => {
		// switch (message) {
		// 	//food
		// 	case 'apple': saySystem(client, 'Apple (red)'); holdItem(client.pony, getEntityType('apple')); break;
		// 	case 'apple2': saySystem(client, 'Apple (green)'); holdItem(client.pony, getEntityType('apple-green')); break;
		// 	case 'orange': saySystem(client, 'Orange'); holdItem(client.pony, getEntityType('orange')); break;
		// 	case 'pear':
		// 	case 'makeba':
		// 		saySystem(client, 'Pear'); holdItem(client.pony, getEntityType('pear')); break;
		// 	case 'banana': saySystem(client, 'Banana'); holdItem(client.pony, getEntityType('banana')); break;
		// 	case 'mango': saySystem(client, 'Mango'); holdItem(client.pony, getEntityType('mango')); break;
		// 	case 'lemon':
		// 	case 'ellie':
		// 	case 'ketsu':
		// 		saySystem(client, 'Lemon'); holdItem(client.pony, getEntityType('lemon')); break;
		// 	case 'lime': saySystem(client, 'Lime'); holdItem(client.pony, getEntityType('lime')); break;
		// 	case 'muffin': saySystem(client, 'Muffin'); holdItem(client.pony, getEntityType('muffin1')); break;
		// 	case 'candycane': saySystem(client, 'Candycane'); holdItem(client.pony, getEntityType('candy-cane-1')); break;
		// 	case 'candycane2': saySystem(client, 'Candycane (2)'); holdItem(client.pony, getEntityType('candy-cane-2')); break;
		// 	case 'pizza': saySystem(client, 'Pizza'); holdItem(client.pony, getEntityType('pizzaHeld0')); break;
		// 	case 'pizza2': saySystem(client, 'Pizza (2)'); holdItem(client.pony, getEntityType('pizzaHeld1')); break;
		// 	case 'pizza3': saySystem(client, 'Pizza (3)'); holdItem(client.pony, getEntityType('pizzaHeld2')); break;
		// 	case 'pizzaspoiled': saySystem(client, 'Pizza (spoiled)'); holdItem(client.pony, getEntityType('pizzaHeld3')); break;
		// 	case 'teapot': saySystem(client, 'Teapot'); holdItem(client.pony, getEntityType('teapot1held')); break;
		// 	case 'mug': saySystem(client, 'Mug'); holdItem(client.pony, getEntityType('mug1')); break;
		// 	case 'mre': saySystem(client, 'MRE'); holdItem(client.pony, getEntityType('mre1')); break;
		// 	case 'condensedmilk':
		// 	case 'sgushenka':
		// 		saySystem(client, 'Condensed milk'); holdItem(client.pony, getEntityType('sgushenka')); break;
		// 	case 'chicken':
		// 	case 'nightly':
		// 	case 'nightlyh':
		// 		saySystem(client, 'Chicken'); holdItem(client.pony, getEntityType('chicken1held')); break;
		// 	case 'carrot': saySystem(client, 'Carrot'); holdItem(client.pony, getEntityType('carrot-held')); break;
		// 	case 'grape': saySystem(client, 'Grape (green)'); holdItem(client.pony, getEntityType('grape-green')); break;
		// 	//case 'grapebranch': saySystem(client, 'Grape branch (green)'); holdItem(client.pony, getEntityType('grapes-green-1')); break;
		// 	case 'grape2': saySystem(client, 'Grape (purple)'); holdItem(client.pony, getEntityType('grape-purple')); break;
		// 	//case 'grapebranch2': saySystem(client, 'Grape branch (purple)'); holdItem(client.pony, getEntityType('grapes-purple-1')); break;
		// 	case 'cookie': saySystem(client, 'Cookie (1)'); holdItem(client.pony, getEntityType('cookie')); break;
		// 	case 'cookie2': saySystem(client, 'Cookie (2)'); holdItem(client.pony, getEntityType('cookie-pony')); break;

		// 	//melee weapons
		// 	case 'baseballbat3':
		// 	case 'bat3':
		// 		saySystem(client, 'Baseball bat (old)'); holdItem(client.pony, getEntityType('baseballbat')); break;
		// 	case 'baseballbat2':
		// 	case 'bat2':
		// 		saySystem(client, 'Baseball bat (2)'); holdItem(client.pony, getEntityType('baseballbat1')); break;
		// 	case 'baseballbat1':
		// 	case 'bat':
		// 	case 'bat1':
		// 		saySystem(client, 'Baseball bat'); holdItem(client.pony, getEntityType('baseballbat2')); break;
		// 	case 'baton': saySystem(client, 'Baton'); holdItem(client.pony, getEntityType('baton')); break;
		// 	case 'bottle': saySystem(client, 'Bottle'); holdItem(client.pony, getEntityType('wep-bottle')); break;
		// 	case 'knife': saySystem(client, 'Combat knife (1)'); holdItem(client.pony, getEntityType('combat-knife')); break;
		// 	case 'knife2': saySystem(client, 'Combat knife (2)'); holdItem(client.pony, getEntityType('combat-knife-blood')); break;
		// 	case 'crowbar': saySystem(client, 'Crowbar'); holdItem(client.pony, getEntityType('crowbar')); break;
		// 	case 'katana': saySystem(client, 'Katana'); holdItem(client.pony, getEntityType('katana')); break;
		// 	case 'kitchenknife':
		// 	case 'knife3':
		// 		saySystem(client, 'Kitchen knife'); holdItem(client.pony, getEntityType('knife')); break;
		// 	case 'nukasign': saySystem(client, 'Nuka sign'); holdItem(client.pony, getEntityType('nukaSign')); break;
		// 	case 'sparklesign': saySystem(client, 'Sparkle sign'); holdItem(client.pony, getEntityType('sparkleSign')); break;
		// 	case 'stopsign': saySystem(client, 'Stop sign'); holdItem(client.pony, getEntityType('stopsign')); break;
		// 	case 'knifespear': saySystem(client, 'Knife-spear'); holdItem(client.pony, getEntityType('knife-spear')); break;
		// 	case 'spear': saySystem(client, 'Spear'); holdItem(client.pony, getEntityType('spear')); break;
		// 	case 'razor': saySystem(client, 'Razor'); holdItem(client.pony, getEntityType('razor')); break;
		// 	case 'machete': saySystem(client, 'Machete (1)'); holdItem(client.pony, getEntityType('machetev1')); break;
		// 	case 'machete2': saySystem(client, 'Machete (2)'); holdItem(client.pony, getEntityType('machetev2')); break;
		// 	case 'cleaver': saySystem(client, 'Cleaver'); holdItem(client.pony, getEntityType('cleaver')); break;
		// 	case 'fireaxe':
		// 	case 'ramenoodles':
		// 		saySystem(client, 'Fireaxe'); holdItem(client.pony, getEntityType('fireaxe')); break;
		// 	case 'board': saySystem(client, 'Board (1)'); holdItem(client.pony, getEntityType('board1')); break;
		// 	case 'board2': saySystem(client, 'Board (2)'); holdItem(client.pony, getEntityType('board2')); break;
		// 	case 'golfclub': saySystem(client, 'Golfclub'); holdItem(client.pony, getEntityType('golfclub')); break;
		// 	case 'hatchet': saySystem(client, 'Hatchet (1)'); holdItem(client.pony, getEntityType('hatchet1')); break;
		// 	case 'hatchet2': saySystem(client, 'Hatchet (2)'); holdItem(client.pony, getEntityType('hatchet2')); break;
		// 	case 'hockeystick': saySystem(client, 'Hockeystick'); holdItem(client.pony, getEntityType('hockeystick')); break;
		// 	case 'pan': saySystem(client, 'Pan (1)'); holdItem(client.pony, getEntityType('pan')); break;
		// 	case 'pan2': saySystem(client, 'Pan (2)'); holdItem(client.pony, getEntityType('pan2')); break;
		// 	case 'sledgehammer': saySystem(client, 'Sledgehammer'); holdItem(client.pony, getEntityType('sledgehammer')); break;
		// 	case 'ripper': saySystem(client, 'Ripper'); holdItem(client.pony, getEntityType('ripper')); break;
		// 	case 'wrench': saySystem(client, 'Wrench'); holdItem(client.pony, getEntityType('wrench')); break;
		// 	case 'poolcue': saySystem(client, 'Pool cue'); holdItem(client.pony, getEntityType('poolcueheld')); break;

		// 	//ranged weapons
		// 	case '9mm': saySystem(client, '9mm pistol'); holdItem(client.pony, getEntityType('pistol9mm')); break;
		// 	case '9mmsmg': saySystem(client, '9mm SMG'); holdItem(client.pony, getEntityType('smg9mm')); break;
		// 	case '10mm':
		// 	case 'zeleny':
		// 	case '3elehbly':
		// 	case '3elehbln':
		// 		saySystem(client, '10mm pistol'); holdItem(client.pony, getEntityType('pistol10mm')); break;
		// 	case '10mmsmg': saySystem(client, '10mm SMG'); holdItem(client.pony, getEntityType('smg10mm')); break;
		// 	case 'magnum': saySystem(client, '.44 Magnum'); holdItem(client.pony, getEntityType('magnum44')); break;
		// 	case '127': saySystem(client, '12.7mm pistol'); holdItem(client.pony, getEntityType('mmpistol127')); break;
		// 	case 'scrapsmg':
		// 		saySystem(client, 'Scrap SMG'); holdItem(client.pony, getEntityType('diyscrap')); break;
		// 	case 'scrappistol':
		// 	case 'scrapgun':
		// 		saySystem(client, 'Scrap pistol'); holdItem(client.pony, getEntityType('diypistol')); break;
		// 	case 'scraprevolver':
		// 	case 'scrapgun2':
		// 		saySystem(client, 'Scrap revolver'); holdItem(client.pony, getEntityType('diyrevolver')); break;
		// 	case 'laser': saySystem(client, 'Laser raygun'); holdItem(client.pony, getEntityType('laserpistol')); break;
		// 	case 'plasma': saySystem(client, 'Plasma blaster'); holdItem(client.pony, getEntityType('plasmapistol')); break;
		// 	case 'flaregun': saySystem(client, 'Flaregun'); holdItem(client.pony, getEntityType('flaregun')); break;

		// 	//explosives
		// 	case 'dynamite': saySystem(client, 'Dynamite'); holdItem(client.pony, getEntityType('dynamite')); break;
		// 	case 'grenade': saySystem(client, 'Grenade'); holdItem(client.pony, getEntityType('grenade2')); break;
		// 	case 'molotov': saySystem(client, 'Molotov'); holdItem(client.pony, getEntityType('molotov')); break;

		// 	//misc
		// 	case 'flare': saySystem(client, 'Flare(1)'); holdItem(client.pony, getEntityType('flare1')); break;
		// 	case 'flare2': saySystem(client, 'Flare (2)'); holdItem(client.pony, getEntityType('flare2')); break;
		// 	case 'medkit': saySystem(client, 'Medkit'); holdItem(client.pony, getEntityType('heldMedkit')); break;
		// 	case 'chemblue': saySystem(client, 'Chemlight (Blue)'); holdItem(client.pony, getEntityType('chemlightBlue')); break;
		// 	case 'chemgreen': saySystem(client, 'Chemlight (Green)'); holdItem(client.pony, getEntityType('chemlightGreen')); break;
		// 	case 'chemred': saySystem(client, 'Chemlight (Red)'); holdItem(client.pony, getEntityType('chemlightRed')); break;
		// 	case 'chemyellow': saySystem(client, 'Chemlight (Yellow)'); holdItem(client.pony, getEntityType('chemlightYellow')); break;
		// 	case 'cigar1':
		// 	case 'cigar':
		// 	case 'cigarette':
		// 	case 'cigarette1':
		// 		saySystem(client, 'Cigar (fresh)'); holdItem(client.pony, getEntityType('cigar1')); break;
		// 	case 'cigar2':
		// 	case 'cigarette2':
		// 	case 'smoke':
		// 		saySystem(client, 'Cigar (burning)'); holdItem(client.pony, getEntityType('cigar2')); break;
		// 	case 'cigar3':
		// 	case 'cigarette3':
		// 		saySystem(client, 'Cigar (smoked)'); holdItem(client.pony, getEntityType('cigar3')); break;
		// 	case 'extinguisher': saySystem(client, 'Extinguisher'); holdItem(client.pony, getEntityType('extinguisher1held')); break;
		// 	case 'blowtorch': saySystem(client, 'Blowtorch'); holdItem(client.pony, getEntityType('blowtorch')); break;
		// 	case 'tape':
		// 	case 'ducttape':
		// 	case 'tern':
		// 	case 'terncode':
		// 		saySystem(client, 'Duct tape'); holdItem(client.pony, getEntityType('ducttape')); break;

		// 	//medical
		// 	case 'clipboard': saySystem(client, 'Clipboard'); holdItem(client.pony, getEntityType('clipboard-held')); break;
		// 	case 'potionred': saySystem(client, 'Potion (red)'); holdItem(client.pony, getEntityType('potion-red')); break;
		// 	case 'potiongreen': saySystem(client, 'Potion (green)'); holdItem(client.pony, getEntityType('potion-green')); break;
		// 	case 'potionpurple': saySystem(client, 'Potion (purple)'); holdItem(client.pony, getEntityType('potion-purple')); break;
		// 	case 'potionmagenta': saySystem(client, 'Potion (magenta)'); holdItem(client.pony, getEntityType('potion-magenta')); break;
		// 	case 'potionorange': saySystem(client, 'Potion (orange)'); holdItem(client.pony, getEntityType('potion-orange')); break;
		// 	case 'syringered': saySystem(client, 'Syringe (red)'); holdItem(client.pony, getEntityType('syringe-red')); break;
		// 	case 'syringeblue': saySystem(client, 'Syringe (blue)'); holdItem(client.pony, getEntityType('syringe-blue')); break;
		// 	case 'syringegreen': saySystem(client, 'Syringe (green)'); holdItem(client.pony, getEntityType('syringe-green')); break;
		// 	case 'syringeorange': saySystem(client, 'Syringe (orange)'); holdItem(client.pony, getEntityType('syringe-orange')); break;

		// 	//original
		// 	case 'lantern': saySystem(client, 'Lantern'); holdItem(client.pony, getEntityType('lantern-on')); break;
		// 	case 'crystal': saySystem(client, 'Crystal'); holdItem(client.pony, getEntityType('crystal-held')); break;
		// 	case 'crystallantern': saySystem(client, 'Crystal lantern'); holdItem(client.pony, getEntityType('crystal-lantern')); break;
		// 	case 'pickaxe': saySystem(client, 'Pickaxe'); holdItem(client.pony, getEntityType('pickaxe')); break;
		// 	case 'rose': saySystem(client, 'Rose'); holdItem(client.pony, getEntityType('rose')); break;
		// 	case 'letter': saySystem(client, 'Letter'); holdItem(client.pony, getEntityType('letter')); break;
		// 	case 'rope': saySystem(client, 'Rope'); holdItem(client.pony, getEntityType('rope')); break;

		// 	case 'batpony':
		// 	case 'eee':
		// 		saySystem(client, 'Eee!'); holdItem(client.pony, getEntityType('mango')); break;

		// 	default: throw new UserError('invalid parameter');
		// 	}
		// }),

		command(['giveadmin'], '/giveadmin <name> - hold item', 'admin', ({ }, client, message) => {
			switch (message) {
				case 'banhammer': saySystem(client, 'Banhammer'); holdItem(client.pony, getEntityType('banhammer')); break;
				case 'nvg': saySystem(client, 'Nightvision'); holdItem(client.pony, getEntityType('nightvisionAdmin')); break;
				case 'sprtbot': saySystem(client, 'Beep-boop'); holdItem(client.pony, getEntityType('spritebotAdmin')); break;
				case 'puppy': saySystem(client, 'Smiles!'); holdItem(client.pony, getEntityType('pinkAdmin')); break;
				case 'stinger': saySystem(client, 'SimpleV1'); holdItem(client.pony, getEntityType('batAdmin')); break;
				default: throw new UserError('invalid parameter');
			}
		}),

		// admin

		adminModChat(['a'], '/a - admin text', 'admin', MessageType.Admin),
		command(['announce'], '/announce - global announcement', 'admin', ({ world, notifications }, client, message, _, __, settings) => {
			if (!message)
				return saySystem(client, 'Please provide a message!');
			findEntities(client.map, e => e.type === spritebot.type || e.type === intercom.type || e.type === utilitypoleMega.type || e.type === firefly.type || e.type === bat.type || e.type === radio1.type)
				.forEach(e => sayToAll(e, message, filterBadWords(message), MessageType.Admin, settings));

			const templateObject: ServerNotification = {
				id: 0,
				sender: client,
				name: '',
				entityId: client.pony.id,
				message,
				flags: NotificationFlags.Ok,
				sound: AudioSprite.EventNotificationPingAdminnotification
			};

			for (let i = 0; i < world.activeClients.clients.length; i++) {
				const reciver = world.activeClients.clients[i];
				const id = notifications.addNotification(reciver, {
					...templateObject,
					accept : () => {
						notifications.removeNotification(reciver, id);
					},
				});
			}

		}),

		//objectlimits
		command(['time', 'tiem'], '/time <hour> - change server time', DEVELOPMENT ? '' : 'admin', ({ world }, _client, message) => {
			if (!/^\d+$/.test(message)) {
				throw new UserError('invalid parameter');
			}

			world.setTime(parseInt(message, 10) % 24);
		}),
		command(['togglerestore'], '/togglerestore - toggle terrain restoration', 'admin', ({ world: { options } }, client) => {
			options.restoreTerrain = !options.restoreTerrain;
			saySystem(client, `restoration is ${options.restoreTerrain ? 'on' : 'off'}`);
		}),
		command(['resettiles'], '/resettiles - reset tiles to original state', 'admin', ({ }, client) => {
			for (const region of client.map.__regions) {
				resetTiles(client.map, region);
			}
		}),
		command(['season'], '/season <season> [<holiday>]', 'admin', ({ world }, _client, message) => {
			const [s = '', h = ''] = message.split(' ');
			const season = parseSeason(s);
			const holiday = parseHoliday(h);

			if (season === undefined) {
				throw new UserError('invalid season');
			} else {
				world.setSeason(season, holiday === undefined ? world.holiday : holiday);
				const weatherControler = world.controllers.find( c => c instanceof WeatherController) as WeatherController;
				if (weatherControler) weatherControler.setRandomWeather();
			}
		}),
		command(['gw', 'gweather', 'globalweather'], '/globalweather <none | rain | radstorm | autumnwind | fog | snow | blizzard> - set global weather', 'admin', ({ world }, _, message) => {
			const weather = parseWeather(message);
			if (world.season !== Season.Autumn && weather === Weather.AutumnWind) {
				throw new UserError('This weather cannot only be set in autumn');
			}
			// if (world.season !== Season.Winter && weather === Weather.Snow) {
			// 	throw new UserError('This weather cannot only be set in Winter');
			// }

			if (weather === undefined) {
				throw new UserError('invalid weather');
			} else {
				world.setWeather(weather);
				const weatherControler = world.controllers.find( c => c instanceof WeatherController) as WeatherController;
				if (weatherControler) weatherControler.resetTimers();
			}
		}),

		command(['weather'], '/weather <none | rain | radstorm | autumnwind | fog> - set island weather', '', ({ }, client, message) => {
			if (!client.mod && (client.supporter ?? -0xF) <= SupporterTier.SupporterTier1) {
				saySystem(client, client.localization.get(lOnlySup2));
				return;
			}
			const weather = parseWeather(message);

			if (client.party) {
				if (!client.mod && client.party.leader !== client) {
					throw new UserError(`${client.localization.get(lOnlyPartyLeaderCanDoThis)}`);
				}
			}
			if (client.map.usage !== MapUsage.Party) {
				throw new UserError(client.localization.get(lOnlyOnPartyIsland));
			}

			if (weather === undefined) {
				throw new UserError(`${client.localization.get(lAvailableWeather)}: none | rain | radstorm | autumnwind | fog | snow | blizzard`);
			} else {
				if (client.party) {
					const partyId = client.party.id;
					const partyMaps = world.maps.filter(m => m.instance === partyId);
					for (const partyMap of partyMaps) {
						partyMap.state.weather = weather;
						for (const partymembers of client.party.members) {
							if (partymembers.client.map === partyMap) partymembers.client.mapUpdate(partyMap.state);
						}
					}
				} else {
					const clientPartyMaps = world.maps.filter(m => m.instance === client.accountId);
					for (const clientPartyMap of clientPartyMaps) {
						clientPartyMap.state.weather = weather;
					}
					client.mapUpdate(client.map.state);
				}
			}
		}, true),
		command(['consume'], '/consume - consume held item', '', ({ }, client) => {
			const hold = client.pony.options!.hold || 0;
			if (!hold) return saySystem(client, 'You aren\'t holding anything');

			if (isDrink(hold)) {
				drinkBeverage(client);
				return;
			}
			if (isEatable(hold)) {
				eatHeldItem(client);
				return;
			}
			return saySystem(client, client.localization.get(lCantConsumeThis));
		}),
		command(['drink'], '/drink - drink held item', '', ({ }, client) => {
			drinkBeverage(client);
		}),
		command(['eat'], '/eat - eat held item', '', ({}, client) => {
			eatHeldItem(client);
		}),

		// superadmin
		command(['update'], '/update - prepare server for update', 'superadmin', ({ world, liveSettings }) => {
			createNotifyUpdate(world, liveSettings)();
		}),
		command(['shutdown'], '/shutdown - shutdown server for update', 'superadmin', ({ world, liveSettings }) => {
			createShutdownServer(world, liveSettings)(true);
		}),

		// debug
		DEVELOPMENT && command(['map'], '/map - show map info', '', ({ world }, client) => {
			const map = client.map;
			const { memory, entities } = getSizeOfMap(map);
			const message = `[${map.id}:${map.instance || '-'}] ${world.maps.indexOf(map)}/${world.maps.length} ` +
				`${(memory / 1024).toFixed(2)} kb ${entities} entities`;
			saySystem(client, message);
		}),
		(DEVELOPMENT || MAPDEV) && command(['loadtiles', 'alet'], '/loadtiles <file name> - load map tiles from file', 'admin', ({ world }, client, message) => {
			execWithFileName(client, message, fileName =>
				loadMapFromFile(world, client.map, pathTo('store', `${fileName}.json`), { loadOnlyTiles: true }));
		}),
		(DEVELOPMENT || MAPDEV) && command(['savetiles', 'aset'], '/savetiles <file name> - save map tiles to file', 'admin', (_, client, message) => {
			execWithFileName(client, message, async fileName => {
				await saveMapToFile(client.map, pathTo('store', `${fileName}.json`), { saveTiles: true });
				// await saveMapToFileBinary(client.map, pathTo('store', `${fileName}.bin`));
			});
		}),

		//saves json map file to server maps instead of store
		(BETA || DEVELOPMENT) && command(['qq'], '/qq <file name> - save map to file', 'superadmin', (_, client, message) => {
			execWithFileName(client, message, async fileName => {
				await saveMapToFile(client.map, pathTo('src/maps/', `${fileName}.json`), { saveTiles: true });
			});
		}),
		(BETA || DEVELOPMENT) && command(['ww'], '/ww <file name> - load map from file', 'admin', ({ world }, client, message) => {
			execWithFileName(client, message, fileName =>
				loadMapFromFile(world, client.map, pathTo('src/maps/', `${fileName}.json`), { loadOnlyTiles: true }));
		}),

		DEVELOPMENT && command(['savemapbin'], '/savemapbin <file name> - save map to file', 'admin', (_, client, message) => {
			execWithFileName(client, message, fileName => saveMapToFileBinaryAlt(client.map, pathTo('store', `${fileName}.json`)));
		}),
		DEVELOPMENT && command(['saveentities'], '/saveentities <file name> - save entities to file', 'admin', (_, client, message) => {
			execWithFileName(client, message, fileName => saveEntitiesToFile(client.map, pathTo('store', `${fileName}.txt`)));
		}),
		command(['savehides'], '/savehides - save hides to file', 'superadmin', async ({ world }, client) => {
			const json = world.serverServices.services.hiding.serialize();
			await writeFileAsync(pathTo('store', 'hides.json'), json, 'utf8');
			saySystem(client, 'saved');
		}),
		DEVELOPMENT && command(['throwerror'], '/throwerror <message> - throw test error', 'superadmin', (_, _client, message) => {
			throw new Error(message || 'test');
		}),
		command(['unfreezeall'], '/unfreezeall - unfreezes all frozen clients', 'op', (context, client) => {
			const result = context.world.serverServices.services.freeze.unfreezeAll(client);
			if (result) {
				saySystem(client, `Unfroze ${result}!`);
			} else {
				saySystem(client, `nothing to unfreeze!`);
			}
		}),
		(BETA || DEVELOPMENT || MAPDEV) && command(['admin.savemap', 'exa'], '/admin.savemap - saves maps that you are currently on', 'admin', async  (_, client, message) => {
			const everything = message.includes('--everything');
			const mapName = message.replace(/--everything/, '').trim();
			const mapLocation = await saveMapInStore(client.map, everything, client.accountId, createFSSafeName(mapName));
			saySystem(client, `Saved as "${mapLocation}"`);
		}),
		(BETA || DEVELOPMENT || MAPDEV) && command(['admin.loadmap', 'exd'], '/exd or /admin.loadmap <id.atmap> - loads saved map', 'admin', async  ({ world }, client, message) => {
			const file = createFSSafeName(message);
			if (!file) {
				return 	saySystem(client, `Invalid map name`);
			}
			try {
				const loaded = await loadMapFromStore(world, client.map, file, true);
				if (loaded) {
					if (loaded.failed) {
						saySystem(client, `Loaded map "${loaded.mapName}" successful: ${loaded.loaded} failed: ${loaded.failed}`);
					} else {
						saySystem(client, `Loaded map "${loaded.mapName}"`);
					}
				} else {
					saySystem(client, `Map not found`);
				}
			} catch (err) {
				if (isErrorAlike(err)) {
					saySystem(client, `Error occured while trying to read: ${err.message}`);
				} else {
					console.log(err);
					saySystem(client, `An error occured during read`);
				}
				return;
			}
		}),
		(BETA || DEVELOPMENT || MAPDEV) && command(['admin.clearmap'], '/admin.clearmap - clears map', 'admin', async  ( { world }, client, message) => {
			const everything = message.includes('--everything');
			clearMap(world, client.map, everything);
			clearEditorCache(world);
		}),

		(BETA || DEVELOPMENT || MAPDEV) && command(['admin.savecache'], '/admin.savecache - only saves placed entities', 'admin', async  ( { world }, client, message) => {
			const mapLocation = await saveMapEditorCache(world, client.map, client.accountId, createFSSafeName(message));
			saySystem(client, `Saved as "${mapLocation}"`);
		}),
		(BETA || DEVELOPMENT || MAPDEV) && command(['admin.loadcache'], '/admin.loadcache - loads caches items placed entities', 'admin', async  ( { world }, client, message) => {
			const clear = message.includes('--clear');
			const file = createFSSafeName(message.replace(/--clear/, ''));
			if (!file) {
				return 	saySystem(client, `Invalid map name`);
			}
			if (clear) {
				clearEditorCache(world);
			}
			try {
				const loaded = await loadMapCache(world, client.map, file, client.accountId);
				if (loaded) {
					if (loaded.failed) {
						saySystem(client, `Loaded editor cache "${loaded.mapName}" successful: ${loaded.loaded} failed: ${loaded.failed}`);
					} else {
						saySystem(client, `Loaded editor cache "${loaded.mapName}"`);
					}
				} else {
					saySystem(client, `Map not found`);
				}
			} catch (err) {
				if (isErrorAlike(err)) {
					saySystem(client, `Error occured while trying to read: ${err.message}`);
				} else {
					console.log(err);
					saySystem(client, `An error occured during read`);
				}
			}
		}),
		(BETA || DEVELOPMENT || MAPDEV) && command(['admin.cleareditorcache'], '/admin.cleareditorcache - clears all editors cache', 'admin', async  ( { world }, client) => {
			const i = clearEditorCache(world);
			saySystem(client, `Editor cache cleard ${i} entities`);
		}),
		// (EXPERIMENTAL || DEVELOPMENT) && command(['experimental.loadmap', 'exd'], '/exd or /experimental.loadmap <id.json> OR /exd - loads saved map', 'admin', async  ( { world }, client, message) => {
		// 	if (!message) {
		// 		return saySystem(client, 'Please provide file');
		// 	}
		// 	try {
		// 		const file = await readFileAsync(pathTo('store', message), 'utf8');
		// 		const data: any = JSON.parse(file) as SerializedMap;
		// 		const map = client.map;
		// 		if (data.id !== map.id)
		// 			throw new Error(`This map save is for map "${data.id}"`);

		// 		deserializeMap(world, client.map, data);
		// 	} catch (error) {
		// 		if (isErrorAlike(error)) {
		// 			saySystem(client, error.message);
		// 		}
		// 	}
		// }),
		// (EXPERIMENTAL || DEVELOPMENT) && command(['experimental.clearmap'], '/experimental.clearmap - clears map', 'superadmin', async  ( { world }, client) => {
		// 	clearMap(world, client.map, serializeMapIgnore);
		// }),
		(DEVELOPMENT || MAPDEV) && command(['test'], '', 'superadmin', ({ }, client) => {
			client.map.__regions.forEach(region => {
				console.log(region.x, region.y, region.colliders.length);
			});
		}),
		DEVELOPMENT && command(['spamchat'], '/spamchat - spam chat messages', 'superadmin',
			({ world, random }, client, _, __, ___, settings) => {
				if (interval) {
					clearInterval(interval);
					interval = undefined;
				} else {
					interval = setInterval(() => {
						if (includes(world.activeClients.clients, client)) {
							const message = range(random(1, 10)).map(() => randomString(random(1, 10))).join(' ');
							sayToEveryone(client, message, message, MessageType.Chat, settings);
						} else {
							clearInterval(interval);
						}
					}, 100);
				}
			}),
		(BETA || MAPDEV) && command(['noclouds'], '/noclouds - remove clouds', 'superadmin', ({ world }, client) => {
			findEntities(client.map, e => e.type === cloud.type).forEach(e => world.removeEntity(e, client.map));
		}),
		(BETA || MAPDEV) && command(['msg'], '/msg - say random stuff', 'superadmin', ({ }, client, _, __, ___, settings) => {
			findEntities(client.map, e => !!e.options && e.name === 'debug 2')
				.forEach(e => sayToAll(e, 'Hello there!', 'Hello there!', MessageType.Chat, settings));
		}),
		(BETA || MAPDEV) && command(['hold'], '/hold <name> - hold item', 'superadmin', ({ }, client, message) => {
			holdItem(client.pony, getEntityType(message));
		}),
		command(['toy'], '/toy <number> - hold toy', '', ({ }, client, message) => {
			const type = clamp(parseInt(message, 10) || 0, 0, Number.MAX_SAFE_INTEGER);
			if (type > toysCount) {
				return saySystem(client, client.localization.get(lToyDoesntExist));
			}

			const collectedToys = client.account.state && client.account.state.toys;
			if (type === 0) {
				updateEntityOptions(client.pony, { extra: true, toy: 0 });
				saySystem(client, client.localization.get(lHoldingPlush));
			} else {
				if (hasToyUnlocked(type, collectedToys)) {
					updateEntityOptions(client.pony, { extra: false, toy: type });
					saySystem(client, `${client.localization.get(lHoldingToy)} ${type} ${client.localization.get(toys[type - 1].localized)}`);
				} else {
					saySystem(client, `${client.localization.get(lToyLocked)}`);
				}
			}
		}),
		DEVELOPMENT && command(['disconnect', 'dc'], '/dc or /disconnect', 'superadmin', ({ }, client) => {
			client.disconnect(true, true);
		}),
		(BETA || MAPDEV) && command(['info'], '/info <id>', 'superadmin', ({ world }, client, message) => {
			const id = parseInt(message, 10) | 0;
			const entity = world.getEntityById(id);

			if (entity) {
				const { id, type, x, y, options } = entity;
				const info = { id, type: getEntityTypeName(type), x, y, options };
				saySystem(client, JSON.stringify(info, null, 2));
			} else {
				saySystem(client, 'undefined');
			}
		}),
		(BETA || MAPDEV) && command(['collider'], '/collider', 'superadmin', ({ }, client) => {
			const region = getRegionGlobal(client.map, client.pony.x, client.pony.y);

			if (region) {
				saveRegionCollider(region);
				saySystem(client, 'saved');
				// console.log(region.tileIndices);
			}
		}),
		DEVELOPMENT && command(['invtest'], '/invtest - add inventory items', 'admin', async ({ }, client, message) => {
			const inventory = InventoriesService.emptyInventoryObject(client);

			const items: CreateInventoryItem[] = [];
			inventoryItems.forEach((item) => {
				items.push(item);
			});

			if (message.toLowerCase() === 'full') {
				for (let i = 0; i < inventory.items.length; i++) {
					const randomItem = sample(items)!;
					const durability = randomItem.maxDurability ? 1 : undefined;
					inventory.items[i] = randomItem(randomItem.maxQuantity!, durability);
				}
			} else if (message.toLowerCase() === 'clear') {
				client.inventory.save(inventory);
				client.inventory.sync();
				saySystem(client, 'Inventory cleared');
				return;
			} else {
				for (let i = 0; i < inventory.items.length - 1; i++) {
					const randomItem = sample(items)!;
					const durability = randomItem.maxDurability ? random(1, randomItem.maxDurability!) : undefined;
					inventory.items[i] = randomItem(random(1, randomItem.maxQuantity!), durability);
				}
			}

			client.inventory.save(inventory);
			client.inventory.sync();
			saySystem(client, 'Items have been added to your inventory');
		}),

		command(['store'], '/store - store item in inventory', '', ({ }, client) => {
			inventoryStoreHoldableItem(client);
		}),
		BETA && command(['sortinventory', 'sortinv', 'invsort', 'inventorysort'], '/sortinventory - sorts inventory', '', ({}, client) => {
			const inv = client.inventory.get();
			const sorted = sortInventory(inv);
			client.inventory.save(sorted);
			client.inventory.sync();
		}),
		command(['dangerus-remove'], '', 'admin', ({ world, notifications }, client, message) => {
			const int = parseInt(message, 10);
			const entity = world.getEntityById(int);
			if (entity) {
				const name = entity.name;
				const type = entity.type;
				const id = notifications.addNotification(client, {
					id: 0,
					sender: client,
					sound: AudioSprite.EventNotificationPingAdminnotification,
					name: `Entity removal`,
					entityId: entity.id,
					message: `Are you sure you want to remove entity from map ${name ? name + ' ': ''}type ${type}.\nThis action is irreversable!`,
					flags: NotificationFlags.Accept | NotificationFlags.Reject | NotificationFlags.Ignore |
						(client.pony.nameBad ? NotificationFlags.NameBad : 0),
					accept: () => {
						world.removeEntityFromSomeMap(entity);
						notifications.removeNotification(client, id);
					},
					reject: () => {
						notifications.removeNotification(client, id);
					},
				});
			} else {
				saySystem(client, 'Entity under this name does not exist');
				return;
			}
		}),

		command(['kill'], '/kill - test kill', 'admin', ({}, client) => {
			if (client.health.immortal) {
				saySystem(client, 'Immortal');
			} else {
				killPlayer(client, 'Killed by command');
			}
		}),
		(DEVELOPMENT || MAPDEV) && command(['godmode'], '/godmode - Turn on godmode', 'admin', ({}, client, message) => {
			if (message === 'disable') {
				if (client.health.immortal) {
					client.health = createHealthHandler(client, MAX_HEALTH);
					saySystem(client, 'Godmode is disabled!');
				} else {
					saySystem(client, 'Godmode is not enabled');
				}
				return;
			}

			if (client.health.immortal) {
				saySystem(client, 'Godmode is already enabled');
				return;
			}
			client.health.set(MAX_HEALTH);
			const currentHealth = client.health;
			client.health = {
				...client.health,
				set: (value, _) => {
					const v = currentHealth.set(clamp(value, 1, MAX_HEALTH));
					client.health.lastTakenDamage = currentHealth.lastTakenDamage;
					client.health.lastUpdate = currentHealth.lastUpdate;
					return v;
				},
				immortal: true,
				current: MAX_HEALTH,
				lastTakenDamage: currentHealth.lastTakenDamage,
				lastUpdate: currentHealth.lastUpdate
			};
			(async () => {
				while (!client.offlineAt || !(client as any).godMode) {
					if (currentHealth.current < MAX_HEALTH) {
						const h = clamp(currentHealth.current + 1, 0, MAX_HEALTH);
						currentHealth.set(h);
					}
					await delay(100);
				}
			})();

			saySystem(client, 'Godmode enabled');
		}),
		DEVELOPMENT && command(['testparty'], '', 'superadmin', ({ party }, client) => {
			const entities = findEntities(client.map, e => !!e.client && /^debug/.test(e.name || ''));

			for (const e of entities.slice(0, PartyService.getPartyLimit(client) - 1)) {
				party.invite(client, e.client!);
			}
		}),

		DEVELOPMENT && command(['effect'], '/effect <name/clear> <number> - gives you mentioned effect', '', ({}, client, message) => {
			const args = message.split(' ');
			const effectLevel = parseInt(args[1], 10);
			if (args[0].toLowerCase() === 'clear') {
				clearEffects(client);

				saySystem(client, `Effects has been cleared!`);
				return;
			}

			if (isNaN(effectLevel)) return saySystem(client, 'Not a number');
			if (effectLevel < 0) saySystem(client, 'Number cannot be negative');
			const bigNumber = 'Number cannot be greater than ';
			switch (args[0].toLowerCase()) {
				case 'drunk':
					if (effectLevel > MAX_DRUNK) {
						return saySystem(client, `${bigNumber}${MAX_DRUNK}`);
					}
					client.drunkTimeout = 60;
					setDrunk(client.pony, effectLevel);
					applyDrunkExpression(client);
					drunkAnimation(client);
					break;
				case 'ghosting':
					if (effectLevel > MAX_GHOSTING) {
						return saySystem(client, `${bigNumber}${MAX_GHOSTING}`);
					}
					updateEntityOptions(client.pony, { ghosting : effectLevel }); // TODO: Replace with something else like in playerUtils
					break;
				case 'shake':
					if (effectLevel > 3) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					updateEntityOptions(client.pony, { shaking : effectLevel }); // TODO: Replace with something else like in playerUtils
					break;
				case 'rotating':
					if (effectLevel > 10) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					updateEntityOptions(client.pony, { hueRotating : effectLevel }); // TODO: Replace with something else like in playerUtils
					break;
				case 'blur':
					if (effectLevel > 10) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					updateEntityOptions(client.pony, { blur : effectLevel }); // TODO: Replace with something else like in playerUtils
					break;
				case 'vignette':
					if (effectLevel > 10) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					updateEntityOptions(client.pony, { vignette : effectLevel }); // TODO: Replace with something else like in playerUtils
					break;
				default:
					saySystem(client, `Effect ${args[0]} does not exit!`);
			}
		}),

		DEVELOPMENT && command(['lagspike'], '/lagspike - lags the entire server for shot amount of time', 'superadmin' , ({ }, _) => {
			let now = performance.now();
			let counter = 0;

			while (counter < 10000) {
				const newNow = performance.now();
				counter += newNow - now;
				now = newNow;
			}
		}),
	]);

	return commands;
}

function clearEditorCache(world: World) {
	let i = 0;
	for (const [, addObject] of Array.from(world.editorAdded)) {
		for (const add of addObject) {
			for (const entity of add.entities) {
				i++;
				world.removeEntityFromSomeMap(entity);
			}
		}
	}
	world.editorAdded.clear();
	return i;
}

export function getSpamCommandNames(commands: Command[]): string[] {
	return flatten(commands.filter(c => c.spam).map(c => c.names));
}

export type RunCommand = ReturnType<typeof createRunCommand>;

export const createRunCommand =
	(context: CommandContext, commands: Command[]) =>
		(client: IClient, command: string, args: string, type: ChatType, target: IClient | undefined, settings: GameServerSettings) => {
			command = command.toLowerCase().trim();
			const func = commands.find(c => c.names.indexOf(command) !== -1);

			try {
				if (func && hasRoleNull(client, func.role)) {
					func.handler(context, client, args, type, target, settings);
				} else {
					return false;
				}
			} catch (e) {
				if (isErrorAlike(e) && isUserError(e as Error)) {
					saySystem(client, e.message);
				} else {
					throw e;
				}
			}

			return true;
		};

const chatTypes = new Map<string, ChatType>();
chatTypes.set('p', ChatType.Party);
chatTypes.set('party', ChatType.Party);
chatTypes.set('s', ChatType.Say);
chatTypes.set('say', ChatType.Say);
chatTypes.set('t', ChatType.Think);
chatTypes.set('think', ChatType.Think);
chatTypes.set('ss', ChatType.Supporter);
chatTypes.set('s1', ChatType.Supporter1);
chatTypes.set('s2', ChatType.Supporter2);
chatTypes.set('s3', ChatType.Supporter3);
chatTypes.set('c', ChatType.OutOfCharacter);
chatTypes.set('ooc', ChatType.OutOfCharacter);
chatTypes.set('r', ChatType.Whisper);
chatTypes.set('reply', ChatType.Whisper);
chatTypes.set('w', ChatType.Whisper);
chatTypes.set('whisper', ChatType.Whisper);

export function parseCommand(text: string, type: ChatType): { command?: string; args: string; type: ChatType; } {
	if (!isCommand(text) || text.toLowerCase().startsWith('/shrug')) {
		return { args: text, type };
	}

	const { command, args } = processCommand(text);

	if (command) {
		const chatType = chatTypes.get(command.toLowerCase());

		if (chatType !== undefined) {
			if (chatType === ChatType.Think) {
				type = type === ChatType.Party ? ChatType.PartyThink : ChatType.Think;
			} else {
				type = chatType;
			}

			return { args, type };
		}
	}

	return { command, args, type };
}

export function getChatPrefix(type: ChatType) {
	switch (type) {
		case ChatType.Party:
		case ChatType.PartyThink:
			return '/p ';
		case ChatType.Supporter:
			return '/ss ';
		case ChatType.Dismiss:
			return '/dismiss ';
		case ChatType.Whisper:
			return '/w ';
		default:
			return '';
	}
}

