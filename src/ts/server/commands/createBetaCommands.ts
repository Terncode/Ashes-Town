import { emojis } from '../../common/emoji';
import { cloud, getEntityType, getEntityTypeName } from '../../common/entities';
import { MessageType } from '../../common/interfaces/interfaces';
import { sortInventory } from '../../common/inventory';
import { getRegionGlobal } from '../../common/region';

import { sayTo, sayToAll, saySystem } from '../chat';
import { holdItem } from '../playerUtils';
import { findEntities, saveRegionCollider } from '../serverMap';
import { command } from './commandUtils';

export function createBetaCommands() {
	return [
		BETA && command(['emotetest'], '/emotetest - print all emotes', 'mod', (_context, client) => {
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


		(BETA || MAPDEV) && command(
			['noclouds'],
			'/noclouds - remove clouds',
			'superadmin',
			({ world }, client) => {
				findEntities(client.map, e => e.type === cloud.type).forEach(e => world.removeEntity(e, client.map));
			}),
		(BETA || MAPDEV) && command(
			['msg'],
			'/msg - say random stuff',
			'superadmin',
			({ }, client, _, __, ___, settings) => {
				findEntities(client.map, e => !!e.options && e.name === 'debug 2')
					.forEach(e => sayToAll(e, 'Hello there!', 'Hello there!', MessageType.Chat, settings));
			}),
		(BETA || MAPDEV) && command(
			['hold'],
			'/hold <name> - hold item',
			'superadmin',
			({ }, client, message) => {
				holdItem(client.pony, getEntityType(message));
			}),


		(BETA || MAPDEV) && command(['info'],
			'/info <id>',
			'superadmin',
			({ world }, client, message) => {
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
		(BETA || MAPDEV) && command(
			['collider'],
			'/collider',
			'superadmin',
			({ }, client) => {
				const region = getRegionGlobal(client.map, client.pony.x, client.pony.y);

				if (region) {
					saveRegionCollider(region);
					saySystem(client, 'saved');
				// console.log(region.tileIndices);
				}
			}),
		BETA && command(
			['sortinventory', 'sortinv', 'invsort', 'inventorysort'],
			'/sortinventory - sorts inventory',
			'',
			({}, client) => {
				const inv = client.inventory.get();
				const sorted = sortInventory(inv);
				client.inventory.save(sorted);
				client.inventory.sync();
			}),
	];
}
