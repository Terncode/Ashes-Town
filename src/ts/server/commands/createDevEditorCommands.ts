
import { SECOND } from '../../common/constants';
import { MapId } from '../../common/interfaces/adminInterfaces';
import { MapType } from '../../common/interfaces/commonInterfaces';
import { TileType } from '../../common/interfaces/interfaces';
import { removeItemFast } from '../../common/utils';
import { saySystem } from '../chat';
import { mainMinimapMap } from '../maps/utils/minimap';
import { IClient, MapUsage } from '../serverInterfaces';
import { createServerMap } from '../serverMap';
import { goToMap, World } from '../world';
import { command } from './commandUtils';

export function createDevEditorCommands(world: World) {
	if (!EVENT) {
		return [];
	}
	return [
		command(
			['dev.editor.map.create','dev.editor.maps.create'],
			'/dev.editor.map.create <map_name> width height',
			'admin', ({}, client, message) => {
				const [worldName, weight, height] = message.split(' ');
				const worldNam = (worldName ?? '').replace(/[\u{0080}-\u{FFFF}]/gu, '') as MapId;
				const w = parseInt(weight ?? '0', 10);
				const h = parseInt(height ?? '0', 10);

				if (worldNam && worldNam.length < 3) {
					return saySystem(client, `Invalid name. Must be at lest 3 characters long!`);
				}

				if (isNaN(w) || isNaN(h) || w < 2 || h < 2 || h > 100 || w > 100) {
					return saySystem(client, `Invalid size!`);
				}

				const found = world.maps.find(e => e.id.toLowerCase() === worldNam.toLowerCase());
				if (found) {
					return saySystem(client, `Map under this name already exists!`);
				}
				const map = createServerMap(
					worldNam, MapType.None, w, h, mainMinimapMap(undefined, undefined, world.holiday),
					TileType.Grass, MapUsage.Public, world
				);
				world.maps.push(map);
				goToMap(world, client, worldNam);
			}),
		command(
			['dev.editor.map.list', 'dev.editor.maps.list'],
			'/dev.editor.maps.list lists maps',
			'admin', ({}, client) => {
				saySystem(client, world.maps
					.filter(e => e.usage === MapUsage.Public).map(e => e.id)
					.join('\n'));
			}),
		command(
			['dev.editor.map.remove', 'dev.editor.maps.remove'],
			'/dev.editor.maps.remove <map_name>',
			'admin', ({}, client, message) => {
				const mapName = message;
				const map = world.maps
					.find(e => e.usage === MapUsage.Public && e.id === mapName);

				if (map) {
					const clients = new Set<IClient>();
					for (const region of map.__regions) {
						for (const client of region.subClients) {
							clients.add(client);
						}
					}
					const newMap = world.maps.find(e => e !== map);
					if (newMap) {
						for (const client of clients) {
							goToMap(world, client, newMap.id);
						}
						removeItemFast(world.maps, map);
						setTimeout(() => {
							for (const client of clients) {
								if (!client.offline) {
									saySystem(client, `Moved because map was destroyed!`);
								}
							}
						}, SECOND);
					} else {
						return saySystem(client, `There must be at least one map available for living`);
					}
				} else {
					return saySystem(client, `Map does not exist!`);
				}
			}),
		command(['dev.editor.save'], '/dev.editor.save - save', 'admin', () => {

		})
	];
}
