
import { writeFileAsync } from 'fs';
import { createNotifyUpdate, createShutdownServer } from '../api/internal';
import { saySystem } from '../chat';
import { pathTo } from '../paths';
import { command } from './commandUtils';

export function createHighPrivilegedCommands() {
	return [
		command(['update'], '/update - prepare server for update', 'superadmin', ({ world, liveSettings }) => {
			createNotifyUpdate(world, liveSettings)();
		}),
		command(['shutdown'], '/shutdown - shutdown server for update', 'superadmin', ({ world, liveSettings }) => {
			createShutdownServer(world, liveSettings)(true);
		}),
		command(['savehides'], '/savehides - save hides to file', 'superadmin', async ({ world }, client) => {
			const json = world.serverServices.services.hiding.serialize();
			await writeFileAsync(pathTo('store', 'hides.json'), json, 'utf8');
			saySystem(client, 'saved');
		}),
	];
}

