import { MAX_HEALTH, SupporterTier, tileHeight, tileWidth } from '../../common/constants';
import {
	banhammer, bat, batAdmin, firefly, intercom, nightvisionAdmin, pinkAdmin, radio1,
	spritebot, spritebotAdmin, utilitypoleMega
} from '../../common/entities';
import { Season, Weather } from '../../common/interfaces/commonInterfaces';
import { MessageType, NotificationFlags } from '../../common/interfaces/interfaces';
import {
	lOnlySup2, lOnlyPartyLeaderCanDoThis, lOnlyOnPartyIsland, lAvailableWeather
} from '../../common/localization/langUnsorted';
import { filterBadWords } from '../../common/swears';
import {
	parseSeason, parseHoliday, clamp, findClosestWord, randomPoint, delay
} from '../../common/utils';
import { AudioSprite } from '../../generated/audioFiles';
import { saySystem, sayToAll, sayToEveryone } from '../chat';
import { WeatherController } from '../controllers';
import { createHealthHandler, holdItem, killPlayer, teleportTo } from '../playerUtils';
import { ServerNotification, MapUsage, ServerMap } from '../serverInterfaces';
import { findEntities } from '../serverMap';
import { resetTiles } from '../serverRegion';
import { UserError } from '../userError';
import { World } from '../world';
import { command } from './commandUtils';

export function createPrivilegedCommands(world: World) {
	return [
		command(['giveadmin'], '/giveadmin <name> - hold item', 'admin', ({ }, client, message) => {
			switch (message) {
				case 'banhammer':
					saySystem(client, 'Banhammer');
					holdItem(client.pony, banhammer.type);
					break;
				case 'nvg':
					saySystem(client, 'Nightvision');
					holdItem(client.pony, nightvisionAdmin.type);
					break;
				case 'sprtbot':
					saySystem(client, 'Beep-boop');
					holdItem(client.pony, spritebotAdmin.type);
					break;
				case 'puppy':
					saySystem(client, 'Smiles!');
					holdItem(client.pony, pinkAdmin.type);
					break;
				case 'stinger':
					saySystem(client, 'SimpleV1');
					holdItem(client.pony, batAdmin.type);
					break;
				default: throw new UserError('invalid parameter');
			}
		}),
		adminModChat(['a'], '/a - admin text', 'admin', MessageType.Admin),
		adminModChat(['m'], '/m - mod text', 'mod', MessageType.Mod),
		command(
			['announce'], '/announce - global announcement',
			'admin',
			({ world, notifications }, client, message, _, __, settings) => {
				if (!message)
					return saySystem(client, 'Please provide a message!');

				findEntities(client.map, e => e.type === spritebot.type ||
                 e.type === intercom.type ||
                 e.type === utilitypoleMega.type ||
                 e.type === firefly.type ||
                 e.type === bat.type ||
                 e.type === radio1.type)
					.forEach(e => sayToAll(
						e, message, filterBadWords(message), MessageType.Admin, settings)
					);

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

		command(
			['time', 'tiem'],
			'/time <hour> - change server time', DEVELOPMENT ? '' : 'admin',
			({ world }, _client, message) => {
				if (!/^\d+$/.test(message)) {
					throw new UserError('invalid parameter');
				}

				world.setTime(parseInt(message, 10) % 24);
			}),
		command(
			['togglerestore'],
			'/togglerestore - toggle terrain restoration',
			'admin',
			({ world: { options } }, client) => {
				options.restoreTerrain = !options.restoreTerrain;
				saySystem(client, `restoration is ${options.restoreTerrain ? 'on' : 'off'}`);
			}),
		command(
			['resettiles'],
			'/resettiles - reset tiles to original state', 'admin',
			({ }, client) => {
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
				const weatherControler = world.controllers
					.find( c => c instanceof WeatherController) as WeatherController;
				if (weatherControler) weatherControler.setRandomWeather();
			}
		}),
		command(
			['gw', 'gweather', 'globalweather'],
			'/globalweather <none | rain | radstorm | autumnwind | fog | snow | blizzard> - set global weather',
			'admin', ({ world }, _, message) => {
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
			}
		),

		command(
			['weather'],
			'/weather <none | rain | radstorm | autumnwind | fog> - set island weather',
			'',
			({ }, client, message) => {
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
					throw new UserError(
						`${client.localization.get(lAvailableWeather)}: none | rain | radstorm | autumnwind | fog | snow | blizzard`
					);
				} else {
					if (client.party) {
						const partyId = client.party.id;
						const partyMaps = world.maps.filter(m => m.instance === partyId);
						for (const partyMap of partyMaps) {
							partyMap.state.weather = weather;
							for (const partyMembers of client.party.members) {
								if (partyMembers.client.map === partyMap) {
									partyMembers.client.mapUpdate(partyMap.state);
								}
							}
						}
					} else {
						const clientPartyMaps = world.maps
							.filter(m => m.instance === client.accountId);
						for (const clientPartyMap of clientPartyMaps) {
							clientPartyMap.state.weather = weather;
						}
						client.mapUpdate(client.map.state);
					}
				}
			}, true),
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
		command(
			['tp'],
			'/tp <location> | <x> <y> - teleport to location',
			'op',
			(_context, client, message) => {
				if (client.frozen) {
					return saySystem(client, 'This command has been blocked by extraterrestrial force');
				}
				const { x, y } = getSpawnTarget(client.map, message);
				teleportTo(client, x, y);
			}),
		command(['unfreezeall'], '/unfreezeall - unfreezes all frozen clients', 'op', (context, client) => {
			const result = context.world.serverServices.services.freeze.unfreezeAll(client);
			if (result) {
				saySystem(client, `Unfroze ${result}!`);
			} else {
				saySystem(client, `nothing to unfreeze!`);
			}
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
	];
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
