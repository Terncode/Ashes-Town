import { bowlwhiskey1, bowlbottle1, bowlbottle2, bowlvodka1, bowlevergrain1, bowlwater1,
	bowlpink1, bowldrapis1, bowlsparklecola1, bowllemonade1, bowllemonade2, bowlmug1 } from '../common/entities';
import { ItemPickableData, PickableData } from '../common/interfaces';
import { holdableMap } from '../common/inventory';
import { DefinedLocalization } from '../common/localization';
import { distance, removeItem } from '../common/utils';
import { saySystem } from './chat';
import { holdItem } from './playerUtils';
import { ActivePickable, IClient, ServerEntity } from './serverInterfaces';


const activePickables: ActivePickable[] = [];

let pickableId = 0;

export function createPickableInteraction(x: number, y: number, items: PickableData[], msg?: number): { pickable: ActivePickable, interact: ServerEntity['interact']} {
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
			client.interactableInterface({
				type: 'pickable',
				data,
			});
		},
	};
}
export function deletePicableInterafe(activePickable: ActivePickable) {
	removeItem(activePickables, activePickable);
}

export function picableInteraction(client: IClient, picableId: number, id: string) {
	if (client.isSwitchingMap || client.frozen) {
		return;
	}

	const pickable =  activePickables.find(t => t.id === picableId);
	if (!pickable) {
		client.interactableInterface(undefined);
		return saySystem(client, client.localization.get(notExisting));
	}

	const maxDistance = 7;
	const tooFar = distance(client.pony, pickable) > maxDistance;
	if (tooFar) {
		client.interactableInterface(undefined);
		return saySystem(client, client.localization.get(tooFarAway));
	}


	const inv = holdableMap.get(client.pony.options!.hold!);
	if (inv) {
		return saySystem(client, client.localization.get(inventoryItem));
	}
	const item = pickable.data.find(i => i.id === id);
	if (item) {
		holdItem(client.pony, item.type);
	} else {
		return saySystem(client, client.localization.get(notExisting));
	}

}


const notExisting = DefinedLocalization.define({
	default: 'Not available anymore',
	ru: 'Действие более недоступно'
});

const inventoryItem = DefinedLocalization.define({
	default: 'You are holding inventory item',
	ru: 'Вы держите предмет инвентаря'
});

const tooFarAway = DefinedLocalization.define({
	default: 'You are too far away',
	ru: 'Вы находитесь слишком далеко'
});


// NOTE: file "src\ts\common\entityNamers.ts" has to be updated for new names
export const alcoholShelfItems: PickableData[] = [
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
].map(e => ({id: e.toString(), type: e}));
