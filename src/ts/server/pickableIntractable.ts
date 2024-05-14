import { encodeIntractableInterface, INTERACTION_CLOSE } from '../common/encoders/interactableEncoder';
import { combatKnife, combatKnifeBlood, razor, cleaver, knife, sickle, katana, hatchet1, hatchet2, machetev1, machetev2, spear, scythe, pickaxe, xmasknifeSpear, knifeSpear, fireaxe, wrench, pan, pan2, golfclub, xmasgolfclub, board1, board2, poolcueheld, baseballbat, baseballbat1, baseballbat2, baton, hockeystick, xmashockeystick, baseballbatxmas, xmascandystick1, xmascandystick2, sledgehammer, stopsign, nukaSign, sparkleSign, xmasstopsign, electroProd, ripper, stick1empty, stick2empty, wpnMeleeUniqueKrivbekhavi, drinkPlateWhiskey, drinkPlateBeerGreen, drinkPlateBeerBrown, drinkPlateVodka, drinkPlateEvergrain, drinkPlateWaterBottle, drinkPlateSugarBombs, drinkPlateDrapis, drinkPlateSparkleCola, drinkPlateLemonadeBottle, drinkPlateGlassLemonade, drinkPlateMug } from '../common/entities';
import { ItemPickableData } from '../common/interfaces/interfaces';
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
	drinkPlateWhiskey.type,
	drinkPlateBeerGreen.type,
	drinkPlateBeerBrown.type,
	drinkPlateVodka.type,
	drinkPlateEvergrain.type,
	drinkPlateWaterBottle.type,
	drinkPlateSugarBombs.type,
	drinkPlateDrapis.type,
	drinkPlateSparkleCola.type,
	drinkPlateLemonadeBottle.type,
	drinkPlateGlassLemonade.type,
	drinkPlateMug.type,
];

export const devMeleeWeapons: number[] = [
	combatKnife.type,
	combatKnifeBlood.type,
	razor.type,
	cleaver.type,
	knife.type,
	sickle.type,
	katana.type,
	hatchet1.type,
	hatchet2.type,
	machetev1.type,
	machetev2.type,
	spear.type,
	scythe.type,
	pickaxe.type,
	xmasknifeSpear.type,
	knifeSpear.type,
	fireaxe.type,
	wrench.type,
	pan.type,
	pan2.type,
	golfclub.type,
	xmasgolfclub.type,
	board1.type,
	board2.type,
	poolcueheld.type,
	baseballbat.type,
	baseballbat1.type,
	baseballbat2.type,
	baton.type,
	hockeystick.type,
	xmashockeystick.type,
	baseballbatxmas.type,
	xmascandystick1.type,
	xmascandystick2.type,
	sledgehammer.type,
	stopsign.type,
	nukaSign.type,
	sparkleSign.type,
	xmasstopsign.type,
	electroProd.type,
	ripper.type,
	stick1empty.type,
	stick2empty.type,
	wpnMeleeUniqueKrivbekhavi.type,
];
