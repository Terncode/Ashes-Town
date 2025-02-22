
import { lCampfireRemoved, lCampfireNone } from '../../common/localization/langUnsorted';
import { saySystem } from '../chat';
import {
	getMapObjectLimit, generateLimitMessage, mapEditableObjectLimit,
	getMapWallLimit, mapEditableWallLimit
} from '../playerUtils';
import { getWallsCount } from '../serverMap';
import { command } from './commandUtils';

export function createMapCommands() {
	return [
		command(
			['objectlimit', 'objectlimits'],
			'/objectlimit - shows object limits for the current map',
			'' ,
			(_, client) => {
				const objectLimit = client.map.editableObjectLimits;

				if (!objectLimit) {
					return saySystem(client, 'This map does not have object limits');
				} else {
					if (client.party && client.party.leader !== client) {
						return saySystem(
							client, `Object count ${client.map.editableEntitiesCount}/${objectLimit}`
						);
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
		command(
			['rc',
				'removecampfire'],
			'/removecampfire - removes campfire from the map',
			'',
			({ world }, client) => {
				const entities = world.serverServices.services.temporaryEntities.removeAllFireEntity(client);
				if (entities) {
					saySystem(client, client.localization.get(lCampfireRemoved));
					client.reporter.systemLog(`Removed ${entities} campfires`);
				} else {
					saySystem(client, client.localization.get(lCampfireNone));
					client.reporter.systemLog(`No campfire to remove`);
				}
			}),
	];
}
