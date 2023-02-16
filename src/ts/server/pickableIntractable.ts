import { encodeIntractableInterface, INTERACTION_CLOSE } from '../common/encoders/interactableEncoder';
import { bowlwhiskey1, bowlbottle1, bowlbottle2, bowlvodka1, bowlevergrain1, bowlwater1,
	bowlpink1, bowldrapis1, bowlsparklecola1, bowllemonade1, bowllemonade2, bowlmug1 } from '../common/entities';
import { ItemPickableData } from '../common/interfaces';
import { holdableMap } from '../common/inventory';
import { distance, removeItem } from '../common/utils';
import { saySystem } from './chat';
import { lYouAlreadyHoldingInventoryItem, lNotAvailableAnymore, lTooFarAway } from './localization/langMisc';
import { holdItem } from './playerUtils';
import { ActivePickable, IClient, ServerEntity } from './serverInterfaces';


const activePickables: ActivePickable[] = [];

let pickableId = 0;

export function createPickableInteraction(x: number, y: number, items: number[], msg?: number): { pickable: ActivePickable, interact: ServerEntity['interact']} {
	const pickable: ActivePickable = {
		id: ++pickableId,
		x,
		y,
		data: items,
	};
	activePickables.push(pickable);
	return {
		pickable,
		interact: (_, client) => {
			const data: ItemPickableData = {
				id: pickable.id,
				items,
			};
			if (msg) {
				data.message = msg ? client.localization.get(msg) : undefined;
			}
			client.interactableInterface(encodeIntractableInterface({
				type: 'pickable',
				data,
			}));
		},
	};
}
export function deletePicableInterafe(activePickable: ActivePickable) {
	removeItem(activePickables, activePickable);
}

export function pickableInteraction(client: IClient, pickableId: number, id: number) {
	if (client.isSwitchingMap || client.frozen) {
		return;
	}
	const pickable = activePickables.find(p => p.id === pickableId);
	if (!pickable) {
		client.interactableInterface(INTERACTION_CLOSE);
		return saySystem(client, client.localization.get(lNotAvailableAnymore));
	}

	const maxDistance = 7;
	const tooFar = distance(client.pony, pickable) > maxDistance;
	if (tooFar) {
		client.interactableInterface(INTERACTION_CLOSE);
		return saySystem(client, client.localization.get(lTooFarAway));
	}


	const inv = holdableMap.get(client.pony.options!.hold!);
	if (inv) {
		return saySystem(client, client.localization.get(lYouAlreadyHoldingInventoryItem));
	}
	const item = pickable.data.find(i => i === id);
	if (item) {
		holdItem(client.pony, item);
	} else {
		return saySystem(client, client.localization.get(lNotAvailableAnymore));
	}

}

// NOTE: file "src\ts\common\entityNamers.ts" has to be updated for new names
export const alcoholShelfItems: number[] = [
	bowlwhiskey1.type,
	bowlbottle1.type,
	bowlbottle2.type,
	bowlvodka1.type,
	bowlevergrain1.type,
	bowlwater1.type,
	bowlpink1.type,
	bowldrapis1.type,
	bowlsparklecola1.type,
	bowllemonade2.type,
	bowllemonade1.type,
	bowlmug1.type,
];
