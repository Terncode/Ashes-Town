import * as entities from '../entities';

// Entities where fire entity is allowed to place or ignored durning placement
export const fireEntitiesIgnore = new Set<number>();
fireEntitiesIgnore.add(entities.utilitypoleBase1.type),
fireEntitiesIgnore.add(entities.utilitypoleBase2.type),
fireEntitiesIgnore.add(entities.utilitypoleElectro.type),
fireEntitiesIgnore.add(entities.utilityWire1.type),
fireEntitiesIgnore.add(entities.utilityWire2.type),
fireEntitiesIgnore.add(entities.utilityWire3.type),
fireEntitiesIgnore.add(entities.utilityWire4.type),
fireEntitiesIgnore.add(entities.utilityWiredown.type),
fireEntitiesIgnore.add(entities.utilityWiredownfix.type),
fireEntitiesIgnore.add(entities.utilityWireShadow1.type),
fireEntitiesIgnore.add(entities.utilityWireShadow2.type),
fireEntitiesIgnore.add(entities.utilityWireShadow3.type),
fireEntitiesIgnore.add(entities.spritebot.type),
fireEntitiesIgnore.add(entities.clover1.type),
fireEntitiesIgnore.add(entities.clover2.type),
fireEntitiesIgnore.add(entities.clover3.type),
fireEntitiesIgnore.add(entities.clover4.type),
fireEntitiesIgnore.add(entities.cloverPatch3.type);
fireEntitiesIgnore.add(entities.cloverPatch4.type);
fireEntitiesIgnore.add(entities.cloverPatch5.type);
fireEntitiesIgnore.add(entities.cloverPatch6.type);
fireEntitiesIgnore.add(entities.cloverPatch7.type);
fireEntitiesIgnore.add(entities.saloonLights.type);
fireEntitiesIgnore.add(entities.foliage1.type);
fireEntitiesIgnore.add(entities.foliage2.type);
fireEntitiesIgnore.add(entities.foliage3.type);
fireEntitiesIgnore.add(entities.foliage6.type);
fireEntitiesIgnore.add(entities.foliage2l1.type);
fireEntitiesIgnore.add(entities.foliage2l2.type);
fireEntitiesIgnore.add(entities.foliage3l1.type);
fireEntitiesIgnore.add(entities.foliage3l2.type);
fireEntitiesIgnore.add(entities.foliage1flip.type);
fireEntitiesIgnore.add(entities.foliage2flip.type);
fireEntitiesIgnore.add(entities.foliage3flip.type);
fireEntitiesIgnore.add(entities.foliage6flip.type);
fireEntitiesIgnore.add(entities.foliage2l1flip.type);
fireEntitiesIgnore.add(entities.foliage2l2flip.type);
fireEntitiesIgnore.add(entities.foliage3l1flip.type);
fireEntitiesIgnore.add(entities.foliage3l2flip.type);

export const snowEntities = [
	entities.snowflake1,
	entities.snowflake2,
	entities.snowflake3
];
export const blizzardEntities = [
	entities.snowflakeGroup1,
	//entities.snowflakeGroup2,
	//entities.snowflakeGroup3
];

export const weatherEntities = new Set<number>();

weatherEntities.add(entities.rain.type);
weatherEntities.add(entities.raindrop.type);
weatherEntities.add(entities.fog.type);
weatherEntities.add(entities.cloud.type);
weatherEntities.add(entities.canada.type);
weatherEntities.add(entities.canada2.type);
snowEntities.forEach(e => weatherEntities.add(e.type));
blizzardEntities.forEach(e => weatherEntities.add(e.type));


export const massiveLights = new Set<number>();
massiveLights.add(entities.saloonLightInsideBig.type);
massiveLights.add(entities.saloonLightInsideSquare.type);
massiveLights.add(entities.saloonLightInsideRound.type);
massiveLights.add(entities.neonStableNone.type);

export const foliageIgnore = new Set([
	entities.shelterSofaFront.type,
	entities.trainBridgePathLeft.type,
	entities.trainBridgePathRight.type,
	entities.shelterEntrance.type,
]);
