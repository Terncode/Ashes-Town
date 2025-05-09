import { createFSSafeName, isErrorAlike } from '../../common/utils';
import { saySystem } from '../chat';
import { saveEvent } from '../maps/utils/editor';
import { pathTo } from '../paths';
import {
	saveMapToFile, loadMapFromFile, saveMapInStore, loadMapFromStore, clearMap,
	saveMapEditorCache, loadMapCache, getSizeOfMap
} from '../serverMap';
import { World } from '../world';
import { command, execWithFileName } from './commandUtils';

export function createEditorCommands() {
	return [
		(BETA || DEVELOPMENT) && command(
			['qq'],
			'/qq <file name> - save map to file',
			'superadmin',
			(_, client, message) => {
				execWithFileName(client, message, async fileName => {
					await saveMapToFile(
						client.map, pathTo('src/maps/', `${fileName}.json`
						), { saveTiles: true });
				});
			}),
		(BETA || DEVELOPMENT) && command(
			['ww'],
			'/ww <file name> - load map from file', 'admin', ({ world }, client, message) => {
				execWithFileName(client, message, fileName =>
					loadMapFromFile(
						world,
						client.map,
						pathTo('src/maps/',
							`${fileName}.json`
						), { loadOnlyTiles: true })
				);
			}),
		(BETA || DEVELOPMENT || MAPDEV) && command(
			['admin.savemap', 'exa'],
			'/admin.savemap - saves maps that you are currently on',
			'admin',
			async  (_, client, message) => {
				const everything = message.includes('--everything');
				const mapName = message.replace(/--everything/, '').trim();
				const mapLocation = await saveMapInStore(
					client.map, everything, client.accountId, createFSSafeName(mapName)
				);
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
					saySystem(client, `Error occurred while trying to read: ${err.message}`);
				} else {
					console.log(err);
					saySystem(client, `An error occurred during read`);
				}
				return;
			}
		}),
		(BETA || DEVELOPMENT || MAPDEV) && command(
			['admin.clearmap'],
			'/admin.clearmap - clears map',
			'admin',
			async ( { world }, client, message) => {
				const everything = message.includes('--everything');
				clearMap(world, client.map, everything);
				clearEditorCache(world);
			}),

		(BETA || DEVELOPMENT || MAPDEV) && command(
			['admin.savecache'],
			'/admin.savecache - only saves placed entities',
			'admin',
			async ( { world }, client, message) => {
				const mapLocation = await saveMapEditorCache(
					world, client.map, client.accountId, createFSSafeName(message)
				);
				saySystem(client, `Saved as "${mapLocation}"`);
			}),
		(BETA || DEVELOPMENT || MAPDEV) && command(
			['admin.loadcache'],
			'/admin.loadcache - loads caches items placed entities',
			'admin',
			async  ( { world }, client, message) => {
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
							saySystem(client,
								`Loaded editor cache "${loaded.mapName}" successful: ${loaded.loaded} failed: ${loaded.failed}`
							);
						} else {
							saySystem(client, `Loaded editor cache "${loaded.mapName}"`);
						}
					} else {
						saySystem(client, `Map not found`);
					}
				} catch (err) {
					if (isErrorAlike(err)) {
						saySystem(client, `Error occurred while trying to read: ${err.message}`);
					} else {
						console.log(err);
						saySystem(client, `An error occurred during read`);
					}
				}
			}),
		(BETA || DEVELOPMENT || MAPDEV) && command(
			['admin.cleareditorcache'],
			'/admin.cleareditorcache - clears all editors cache',
			'admin',
			async  ( { world }, client) => {
				const i = clearEditorCache(world);
				saySystem(client, `Editor cache cleared ${i} entities`);
			}),
		(BETA || DEVELOPMENT || EVENT || MAPDEV) && command(
			['admin.saveevent', 'admin.save-event'],
			'/admin.saveevent - Save event map',
			'admin',
			async ( { world }, client, message) => {
				const file = await saveEvent(world, message);
				saySystem(client, `Saved under ${file}`);
			}),
		// (EXPERIMENTAL || DEVELOPMENT) && command(
		// ['experimental.loadmap', 'exd'],
		// '/exd or /experimental.loadmap <id.json> OR /exd - loads saved map',
		// 'admin',
		// async  ( { world }, client, message) => {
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

		DEVELOPMENT && command(
			['map'],
			'/map - show map info',
			'',
			({ world }, client) => {
				const map = client.map;
				const { memory, entities } = getSizeOfMap(map);
				const message = `[${map.id}:${map.instance || '-'}] ${world.maps.indexOf(map)}/${world.maps.length} ` +
                        `${(memory / 1024).toFixed(2)} kb ${entities} entities`;
				saySystem(client, message);
			}),
		(DEVELOPMENT || MAPDEV) && command(
			['loadtiles', 'alet'],
			'/loadtiles <file name> - load map tiles from file',
			'admin',
			({ world }, client, message) => {
				execWithFileName(client, message, fileName =>
					loadMapFromFile(world, client.map, pathTo('store', `${fileName}.json`), { loadOnlyTiles: true }));
			}),
		(DEVELOPMENT || MAPDEV) && command(
			['savetiles', 'aset'],
			'/savetiles <file name> - save map tiles to file',
			'admin',
			(_, client, message) => {
				execWithFileName(client, message, async fileName => {
					await saveMapToFile(client.map, pathTo('store', `${fileName}.json`), { saveTiles: true });
				// await saveMapToFileBinary(client.map, pathTo('store', `${fileName}.bin`));
				});
			}),
	];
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
