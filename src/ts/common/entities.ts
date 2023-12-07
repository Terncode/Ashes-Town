import { PONY_TYPE, tileHeight, tileWidth } from './constants';

import * as register from './entities/register';
import * as definitions from './entities/definitions/index';

import { defaultWorldState, EntityFlags } from './interfaces/interfaces';
import { mockPaletteManager } from './paletteManager';
import { hasFlag } from './utils';
import { placeableHouseEntities, colorableEntities, placeableFireEntities } from './entities/entitiesCategories';
import { pony, iconMapSaloon, hammer } from './entities/definitions/index';

export * from './entities/register';
export * from './entities/definitions/index';

export enum MapPoint {
	Stable = 1,
	Saloon = 2,
	PartyHouse = 3,
	PartyIsland = 4,
	Spawn = 5,
	Docks = 6,
	GraveyardSaloon = 7,
	GraveyardPark = 8,
	Park = 9,
	Jail = 10,
	Nitro = 11,
	Caps = 12,
	Camp = 13,
	Sewers = 14,
	HouseInterior = 15, //one of the random wasteland enterable houses
	MilitaryBase = 16,
	Raiders = 17,
	Ghouls = 18,
	//TrainStation = X,
	Special
}

export const MAP_ICONS = {
	[MapPoint.Saloon]: iconMapSaloon.type,
	[MapPoint.Special]: hammer.type,
};


if (DEVELOPMENT) {
	if (definitions.pony.type !== PONY_TYPE) {
		throw new Error(`Invalid pony type ${pony.type} !== ${PONY_TYPE}`);
	}

	for (const { type } of register.entities) {
		if (type === 0)
			continue;

		const entity = register.createAnEntity(type, 0, 0, 0, {}, mockPaletteManager, defaultWorldState);
		const name = register.getEntityTypeName(type);

		if (entity.colliders) {
			const maxWidth = (hasFlag(entity.flags, EntityFlags.Movable) ? 1 : 4) * tileWidth;
			const maxHeight = (hasFlag(entity.flags, EntityFlags.Movable) ? 1 : 5) * tileHeight;

			for (const { x, y, w, h } of entity.colliders) {
				if ((x < -maxWidth || (x + w) > maxWidth || y < -maxHeight || (y + h) > maxHeight)) {
					console.warn(`Invalid entity "${name}": Collider too large ${JSON.stringify({ x, y, w, h })}`);
				}
			}
		}
	}
}


if (SERVER) {
	for (const placeableEntity of placeableHouseEntities) {
		for (const type of placeableEntity.types) {
			const entity = register.entities.find(e => e.type === type);
			if (entity) {
				register.placeableHouseEntitiesMap.set(entity.type, entity.create);
			} else {
				DEVELOPMENT && console.error(`Missing entity ${type}!`);
			}
		}
	}

	for (const {variants} of colorableEntities) {
		for (const {randoms} of variants)
			for (const type of randoms) {
				const entity = register.entities.find(e => e.type === type);
				if (entity) {
					register.placeableHouseEntitiesMap.set(entity.type, entity.create);
				} else {
					DEVELOPMENT && console.error(`Missing entity ${type}!`);
				}
			}
	}

	for (const placeableEntity of placeableFireEntities) {
		for (const type of placeableEntity.types) {
			const entity = register.entities.find(e => e.type === type);
			if (entity) {
				register.placeableFireEntitiesMap.set(entity.type, entity.create);
			} else {
				DEVELOPMENT && console.error(`Missing entity ${type}!`);
			}
		}
	}
}
// =================================================================================
