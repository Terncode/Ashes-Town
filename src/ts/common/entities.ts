import { PONY_TYPE, tileHeight, tileWidth } from './constants';

import * as register from './entities/register';
import * as definitions from './entities/definitions/index';

import { defaultWorldState, EntityFlags } from './interfaces/interfaces';
import { mockPaletteManager } from './paletteManager';
import { hasFlag } from './utils';
import { placeableHouseEntities, colorableEntities, placeableFireEntities } from './entities/entitiesCategories';
import { pony, iconMapSaloon, hammer, iconMapPartyIsland, iconMapPartyHouse,
	 iconMapCamps, iconMapCaps, iconMapDocks, iconMapGhouls, iconMapGraveyardPark,
	 iconMapGraveyardSaloon, iconMapHouseInterior, iconMapJail, iconMapMilitaryBase,
	  iconMapNitro, iconMapPark, iconMapRaiders, iconMapSewers, iconMapSpawn } from './entities/definitions/index';

export * from './entities/register';
export * from './entities/definitions/index';

export enum MapPoint {
	Stable,
	Saloon,
	PartyHouse,
	PartyIsland,
	Spawn,
	Docks,
	GraveyardSaloon,
	GraveyardPark,
	Park,
	Jail,
	Nitro,
	Caps,
	Camp,
	Sewers,
	HouseInterior, //one of the random wasteland enterable houses
	MilitaryBase,
	Raiders,
	Ghouls,
	//TrainStation = X,
	Special
}

export const MAP_ICONS = {
	[MapPoint.Stable]: iconMapSaloon.type,
	[MapPoint.Saloon]: iconMapSaloon.type,
	[MapPoint.PartyHouse]: iconMapPartyHouse.type,
	[MapPoint.PartyIsland]: iconMapPartyIsland.type,
	[MapPoint.Spawn]: iconMapSpawn.type,
	[MapPoint.Docks]: iconMapDocks.type,
	[MapPoint.GraveyardSaloon]: iconMapGraveyardSaloon.type,
	[MapPoint.GraveyardPark]: iconMapGraveyardPark.type,
	[MapPoint.Park]: iconMapPark.type,
	[MapPoint.Jail]: iconMapJail.type,
	[MapPoint.Nitro]: iconMapNitro.type,
	[MapPoint.Caps]: iconMapCaps.type,
	[MapPoint.Camp]: iconMapCamps.type,
	[MapPoint.Sewers]: iconMapSewers.type,
	[MapPoint.HouseInterior]: iconMapHouseInterior.type,
	[MapPoint.MilitaryBase]: iconMapMilitaryBase.type,
	[MapPoint.Raiders]: iconMapRaiders.type,
	[MapPoint.Ghouls]: iconMapGhouls.type,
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
