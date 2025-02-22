
import { lReset } from '../../client/localization/langCommon';
import {
	lOnlyPartyLeaderCanSaveHouse, lSaved, lLoaded, lCleared, lToolboxRemoved, lToolboxRestored
} from '../../common/localization/langUnsorted';
import { saySystem } from '../chat';
import { Account } from '../db';
import { defaultHouseSave, emptyHouseSave, removeToolbox, restoreToolbox } from '../maps/houseMap';
import { isValidMapForEditing } from '../playerUtils';
import { setMapLimits, getWallsCount, saveMap, loadMap } from '../serverMap';
import { World } from '../world';
import { command } from './commandUtils';

export function createHouseCommands(world: World) {
	return [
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
	];
}
