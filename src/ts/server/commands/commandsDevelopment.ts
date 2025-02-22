import { randomString } from 'ag-sockets/dist/serverUtils';
import { MAX_DRUNK, MAX_GHOSTING } from '../../common/constants';
import { CreateInventoryItem, MessageType } from '../../common/interfaces/interfaces';
import { inventoryItems } from '../../common/inventory';
import { includes, random, sample } from '../../common/utils';
import { saySystem, sayToEveryone } from '../chat';
import { updateEntityOptions } from '../entityUtils';
import { clearEffects, setDrunk, applyDrunkExpression, drunkAnimation } from '../playerUtils';
import { findEntities, saveEntitiesToFile, saveMapToFileBinaryAlt } from '../serverMap';
import { InventoriesService } from '../services/inventoriesService';
import { PartyService } from '../services/party';
import { command, execWithFileName } from './commandUtils';
import { pathTo } from '../paths';
import { range } from 'lodash';

let interval: any;
export function createDevelopmentCommands() {
	return [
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
					// TODO: Replace with something else like in playerUtils
					updateEntityOptions(client.pony, { ghosting : effectLevel });
					break;
				case 'shake':
					if (effectLevel > 3) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					// TODO: Replace with something else like in playerUtils
					updateEntityOptions(client.pony, { shaking : effectLevel });
					break;
				case 'rotating':
					if (effectLevel > 10) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					// TODO: Replace with something else like in playerUtils
					updateEntityOptions(client.pony, { hueRotating : effectLevel });
					break;
				case 'blur':
					if (effectLevel > 10) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					// TODO: Replace with something else like in playerUtils
					updateEntityOptions(client.pony, { blur : effectLevel });
					break;
				case 'vignette':
					if (effectLevel > 10) {
						return saySystem(client, `${bigNumber}${10}`);
					}
					// TODO: Replace with something else like in playerUtils
					updateEntityOptions(client.pony, { vignette : effectLevel });
					break;
				default:
					saySystem(client, `Effect ${args[0]} does not exit!`);
			}
		}),

		DEVELOPMENT && command(
			['lagspike'],
			'/lagspike - lags the entire server for shot amount of time',
			'superadmin' ,
			({ }, _) => {
				let now = performance.now();
				let counter = 0;

				while (counter < 10000) {
					const newNow = performance.now();
					counter += newNow - now;
					now = newNow;
				}
			}),
		DEVELOPMENT && command(
			['invtest'],
			'/invtest - add inventory items',
			'admin',
			async ({ }, client, message) => {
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
		DEVELOPMENT && command(
			['disconnect', 'dc'],
			'/dc or /disconnect',
			'superadmin',
			({ }, client) => {
				client.disconnect(true, true);
			}),
		DEVELOPMENT && command(['spamchat'], '/spamchat - spam chat messages', 'superadmin',
			({ world, random }, client, _, __, ___, settings) => {
				if (interval) {
					clearInterval(interval);
					interval = undefined;
				} else {
					interval = setInterval(() => {
						if (includes(world.activeClients.clients, client)) {
							const message = range(random(1, 10))
								.map(() => randomString(random(1, 10))).join(' ');
							sayToEveryone(client, message, message, MessageType.Chat, settings);
						} else {
							clearInterval(interval);
						}
					}, 100);
				}
			}),
		DEVELOPMENT && command(
			['savemapbin'], '/savemapbin <file name> - save map to file',
			'admin',
			(_, client, message) => {
				execWithFileName(client, message, fileName =>
					saveMapToFileBinaryAlt(client.map, pathTo('store', `${fileName}.json`)));
			}),
		DEVELOPMENT && command(
			['saveentities'],
			'/saveentities <file name> - save entities to file',
			'admin',
			(_, client, message) => {
				execWithFileName(client, message, fileName =>
					saveEntitiesToFile(client.map, pathTo('store', `${fileName}.txt`)));
			}),
		DEVELOPMENT && command(
			['throwerror'],
			'/throwerror <message> - throw test error',
			'superadmin',
			(_, _client, message) => {
				throw new Error(message || 'test');
			}),
		(DEVELOPMENT || MAPDEV) && command(['test'], '', 'superadmin', ({ }, client) => {
			client.map.__regions.forEach(region => {
				console.log(region.x, region.y, region.colliders.length);
			});
		}),
	];
}
