import { isOutsideMap } from '../../common/collision';
import { SECOND } from '../../common/constants';
import { MapId } from '../../common/interfaces/adminInterfaces';
import { MapType } from '../../common/interfaces/commonInterfaces';
import { LeaveReason, TileType, tileTypeNames } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import { findClosestWord, parseMapType, removeItemFast } from '../../common/utils';
import { saySystem } from '../chat';
import { moveAllClientsFromMapToMap } from '../maps/utils/editor';
import { mainMinimapMap } from '../maps/utils/minimap';
import { MapUsage } from '../serverInterfaces';
import { createServerMap } from '../serverMap';
import { clientsOnMap } from '../serverUtils';
import { goToMap, World } from '../world';
import { command } from './commandUtils';

export function createDevEditorCommands(world: World) {
	if (!EVENT) {
		return [];
	}
	return [
		command(['dev.editor.map.spawn', 'dev.editor.maps.spawn'],
			'create map spawn', 'admin', ({}, client, message) => {
				const [x, y] = message.split(' ').map(e => e && parseInt(e, 10));
				const xx = Math.floor(x || client.pony.x);
				const yy = Math.floor(y || client.pony.y);
				if (isOutsideMap(xx, yy, client.map)) {
					return saySystem(client, 'Spawn outside map!');
				} else if (!isNaN(xx) && xx != null && !isNaN(yy) && yy != null) {
					client.map.spawnArea = rect(xx, yy, 2, 2);
					return saySystem(client, `Spawn point set x:${xx} y:${yy} for this map`);
				} else {
					return saySystem(client, 'Invalid values. Spawn not set!');
				}
			}
		),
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
					const newMap = world.maps.find(e => e !== map);
					if (newMap) {
						const clients = moveAllClientsFromMapToMap(world, map, newMap);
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
		command(['dev.editor.map.spawn.anchor.create', 'dev.editor.map.spawns.anchor.create'],
			'/dev.editor.map.spawn.anchor.create - create spawn anchor', 'admin', (_, client, message) => {
				const name = message.split(' ');
				if (name) {
					const x = Math.round(client.pony.x);
					const y = Math.round(client.pony.y);
					client.map.spawns.set(message, rect(x, y, 2, 2));
					saySystem(client, `Spawn anchor "${name}" set to X:${x} Y:${y}`);
				} else {
					saySystem(client, 'Invalid name');
				}
			}
		),
		command(['dev.editor.map.spawn.anchor.delete', 'dev.editor.map.spawns.anchor.delete'],
			'/dev.editor.map.spawn.anchor.delete - delete spawn anchor', 'admin', (_, client, message) => {
				const name = message.split(' ')[0];
				if (client.map.spawns.has(message)) {
					client.map.spawns.delete(name);
					saySystem(client, `Spawn anchor "${name}" has been deleted`);
				} else {
					saySystem(client, 'Spawn anchor does not exists');
				}
			}
		),
		command(['dev.editor.map.default.tiles', 'dev.editor.maps.default.tiles'],
			'/dev.editor.map.default.tiles - set default tile of the map', 'admin', (_, client, message) => {
				const tile = tileTypeNames.find(e => e === message);
				if (tile) {
					const newTileIndex = tileTypeNames.indexOf(tile);
					if (client.map.defaultTile !== newTileIndex) {
						client.map.defaultTile = newTileIndex;
						clientsOnMap(client.map, client => {
							world.kick(client, 'Map default tiles update', LeaveReason.Custom, true, 'Default tiles updated');
						});
					} else {
						saySystem(client, `Tile already set to "${tile}"`);
					}

				} else {
					const closest = findClosestWord(message, tileTypeNames);
					saySystem(client, `Unknown tile "${message}".${closest && `Did you mean ${closest}?`}`);
				}
			}
		),
		command(['dev.editor.map.type', 'dev.editor.maps.type'],
			'/dev.editor.map.type - set map type', 'admin', (_, client, message) => {
				const mapType = parseMapType(message);
				if (mapType !== client.map.type) {
					client.map.type = mapType;
					clientsOnMap(client.map, client => {
						world.kick(client, 'Map type update', LeaveReason.Custom, true, 'Map type updated');
					});
				} else {
					saySystem(client, `Tile ${mapType} already set`);
				}
			}
		)
	];
}
