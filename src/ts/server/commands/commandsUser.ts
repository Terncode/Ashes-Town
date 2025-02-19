import { clamp, escapeRegExp } from 'lodash';
import { toAnnouncementMessageType } from '../../common/interfaces/interfaces';
import { lCantConsumeThis, lToyDoesntExist, lHoldingPlush, lHoldingToy, lToyLocked } from '../../common/localization/langUnsorted';
import { toysCount, hasToyUnlocked, toys } from '../../common/toys';
import { swapCharacter } from '../characterUtils';
import { saySystem, sayToOthers } from '../chat';
import { updateEntityOptions } from '../entityUtils';
import { inventoryStoreHoldableItem } from '../inventoryServerUtils';
import { shootConfetti, getCounter, isDrink, drinkBeverage, isEatable, eatHeldItem } from '../playerUtils';
import { isPrivateMap } from '../serverMap';
import { getCollectedToysCount } from '../toysServer';
import {  goToMap } from '../world';
import { Command, command, hasRoleNull } from './commandUtils';

export function createUserCommands(commands: Command[]) {
	return [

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

		// actions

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

		// supporters
		command(['swap'], '/swap <name> - swap character', '', async ({ world }, client, message) => {
			if (!message) {
				return saySystem(client, `You need to provide name of the character`);
			}

			const regex = new RegExp(`^${escapeRegExp(message)}$`, 'i');
			const query = { account: client.account._id, name: { $regex: regex } };
			await swapCharacter(client, world, query);
		}),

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

		command(['store'], '/store - store item in inventory', '', ({ }, client) => {
			inventoryStoreHoldableItem(client);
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
		})
	];
}
