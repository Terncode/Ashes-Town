import * as entities from '../common/entities';
import { ServerMap } from './serverInterfaces';
import { CreateEntityMethod } from '../common/interfaces/interfaces';
import { World, goToMap } from './world';
import { lockTile, lockTiles } from './serverMap';
import { AddFunction } from './maps/utils/mapUtils';
import { random, sample } from '../common/utils';
import { setFacingRight } from '../common/entities/entityUtils';

export function tentLong (x: number, y: number, add: AddFunction) {
	add(entities.tent3top(x, y));
	add(entities.tent3back(x, y - 2.5));
	add(entities.tent3pikes1(x - 3.40625, y - 2));
	add(entities.tent3pikes2(x - 3.40625, y - 0.16));
	add(entities.tent3pikes3(x + 2.21875, y - 1.875));
	add(entities.tent3pikes4(x + 2.21875, y - 0.33));
	add(entities.tent3pikes5(x - 1.5, y + 0.875));
	add(entities.tent3pikes6(x + 0.5625, y + 0.792));
}

export function house2 (x: number, y: number, add: AddFunction) {
	add(entities.mm2base(x, y));
	add(entities.collider3x3nofly(x - 0.46875, y - 3.875));
	add(entities.collider3x3nofly(x + 2.53125, y - 3.875));
	add(entities.collider3x3nofly(x + 4.4375, y - 3.875));
	add(entities.collider3x1nofly(x - 0.46875, y - 0.875));
	add(entities.collider3x1nofly(x + 2.53125, y - 0.875));
	add(entities.collider3x1nofly(x + 4.4375, y - 0.875));
}

export function house3 (x: number, y: number, color: 'blue' | 'paleblue' | 'brown', dark: boolean, sheet1: boolean, sheet2: boolean, add: AddFunction) {
	add(entities.collider3x3nofly(x - 1.59375, y - 2.75));
	add(entities.collider3x3nofly(x + 1.15625, y - 2.75));
	add(entities.collider1x3nofly(x + 3.625, y - 2.75));

	if (dark) {
		add(entities.mainmapHouse3base(x, y));
	} else {
		add(entities.mainmapHouse3base2(x, y));
	}

	//1 = blue, 2 = pale blue, 3 = brown
	if (color === 'blue') {
		add(entities.mainmapHouse3roof(x, y));
	} else if (color === 'paleblue') {
		add(entities.mainmapHouse3roof2(x, y));
	} else if (color === 'brown') {
		add(entities.mainmapHouse3roof3(x, y));
	}

	if (sheet1) {
		add(entities.mainmapHouse3sheet1(x, y));
	}

	if (sheet2) {
		add(entities.mainmapHouse3sheet2(x, y));
	}
}

export function house4(x: number, y: number, add: AddFunction) {
	add(entities.collider3x3nofly(x - 1.9375, y - 2.75));
	add(entities.collider3x3nofly(x + 1.0625, y - 2.75));
	add(entities.collider1x3nofly(x + 3.5625, y - 2.75));
	add(entities.mainmapHouse4base(x, y));
}

export function house5(x: number, y: number, add: AddFunction) {
	add(entities.mainmapHouse5base(x, y));
	add(entities.mainmapHouse5roof(x, y));
	add(entities.collider4x4nofly(x - 2.03125, y - 4.875));
	add(entities.collider4x1nofly(x - 2.03125, y - 0.875));
}

export function house6 (x: number, y: number, add: AddFunction) {
	add(entities.mainmapHouse6front(x, y));
	add(entities.collider2x1nofly(x - 2.03125, y - 0.875));
	add(entities.collider1x1nofly(x - 0.90625, y - 0.875));
	add(entities.collider05nofly(x + 0.84375, y - 0.125));
}

export function house7(x: number, y: number, add: AddFunction) {
	add(entities.mainmapHouse7base(x, y));
	add(entities.mainmapHouse7roof(x + 0.65625, y + 0.75));
	add(entities.collider4x4nofly(x - 2.1875, y - 3.75));
	add(entities.collider4x4nofly(x + 1.4375, y - 3.75));
}

export function barracks(x: number, y: number, add: AddFunction) {
	add(entities.barracks1(x, y - 1.5));
	add(entities.barracks2(x, y));
	add(entities.collider4x4nofly(x - 3.125, y - 5.375));
	add(entities.collider4x2nofly(x - 3.125, y - 1.375));
	add(entities.collider2x4nofly(x + 0.875, y - 5.375));
	add(entities.collider2x2nofly(x + 0.875, y - 1.375));
}

export function placeRandom(x: number, y: number, entities: CreateEntityMethod[], add: AddFunction) {
	add(sample(entities)!(x, y));
}

export function placeInRow(x: number, y: number, amount: number, distance: number, entity: CreateEntityMethod, add: AddFunction) {
	for (let i = 0; i < amount; i++) {
		add(entity(x + (i * distance), y));
	}
}

export function placeInRowRandom(x: number, y: number, amount: number, distance: number, entities: CreateEntityMethod[], add: AddFunction) {
	for (let i = 0; i < amount; i++) {
		add(sample(entities)!(x + (i * distance), y));
	}
}

export function placeInColumn(x: number, y: number, amount: number, distance: number, entity: CreateEntityMethod, add: AddFunction) {
	for (let i = 0; i < amount; i++) {
		add(entity(x, y + (i * distance)));
	}
}

export function placeInColumnRandom(x: number, y: number, amount: number, distance: number, entities: CreateEntityMethod[], add: AddFunction) {
	for (let i = 0; i < amount; i++) {
		add(sample(entities)!(x, y + (i * distance)));
	}
}

export function pierBridge(x: number, y: number, pier: boolean, main: boolean, island: boolean, add: AddFunction) {
	const jja = 0.5;
	const jjj = 0.2916666669;
	add(entities.pierPlanks1(x, y - jja));
	add(entities.pierPlanks2(x, y - jja + jjj * 1));
	add(entities.pierPlanks2(x, y - jja + jjj * 2));
	add(entities.pierPlanks3(x, y - jja + jjj * 3));
	add(entities.pierPlanks1(x, y - jja + jjj * 4));
	add(entities.pierPlanks4(x, y - jja + jjj * 5));
	add(entities.pierPlanks2(x, y - jja + jjj * 6));
	add(entities.pierPlanks3(x, y - jja + jjj * 7));
	add(entities.pierPlanks4(x, y - jja + jjj * 8));
	add(entities.pierPlanks1(x, y - jja + jjj * 9));
	add(entities.pierPlanks4(x, y - jja + jjj * 10));
	add(entities.pierPlanks3(x, y - jja + jjj * 11));
	add(entities.pierPlanks3(x, y - jja + jjj * 12));
	add(entities.pierPlanks2(x, y - jja + jjj * 13));
	add(entities.pierPlanks3(x, y - jja + jjj * 14));
	add(entities.pierPlanks4(x, y - jja + jjj * 15));
	add(entities.pierPlanks1(x, y - jja + jjj * 16));
	add(entities.pierPlanks1(x, y - jja + jjj * 17));
	add(entities.pierPlanks3(x, y - jja + jjj * 18));
	add(entities.pierPlanks4(x, y - jja + jjj * 19));

	add(entities.pierAnchor(x + 0.1875, y + 3.75));
	add(entities.pierAnchor(x + 3.4375, y + 3.75));
	add(entities.pierAnchor(x + 0.1875, y + 6.125));
	add(entities.pierAnchor(x + 3.4375, y + 6.125));

	add(entities.pierLeft(x - 0.0625, y + 0.25));
	add(entities.pierRight(x + 16.5625 - 12.4375, y + 0.25));
	add(entities.pierLeft(x - 0.0625, y + 2.75));
	add(entities.pierRight(x + 16.5625 - 12.4375, y + 2.75));

	add(entities.collider1x3(x - 0.90625, y + 0.375));
	add(entities.collider1x3(x - 0.90625, y + 3));
	add(entities.collider1x3(x - 0.4375, y + 0.375));
	add(entities.collider1x3(x - 0.4375, y + 3));

	add(entities.collider1x3(x + 3.5625, y + 0.375));
	add(entities.collider1x3(x + 3.5625, y + 3));
	add(entities.collider1x3(x + 3.96875, y + 0.375));
	add(entities.collider1x3(x + 3.96875, y + 3));

	if (pier) {
		add(entities.pierPier(x - 0.0625, y + 6.125));
		add(entities.pierWake(x + 0.25, y + 6.125));
		add(entities.pierWake(x + 3.90625, y + 6.125));

		add(entities.pierPlanks1(x, y - jja + jjj * 20));
	}

	if (main) {
		add(entities.pierPlanksSpecialMain(x, y - jja + jjj * 20));
	}

	if (island) {
		add(entities.pierPlanksSpecialIsland(x, y - jja + jjj * 20));
	}
}

export function caveElevator(x: number, y: number, ins: boolean, world: World, map:ServerMap, add:AddFunction) {
	add(entities.caveEPlanks1 (x, y + 1));
	add(entities.caveEPlanks2 (x, y + 3.725));
	add(entities.caveEDoorRight (x + 2.34375, y + 3.84));
	add(entities.caveEShadInside (x + 0.1875, y + 3.875));
	add(entities.caveEBar1 (x - 0.09375, y + 3.92));
	add(entities.caveEBar1 (x + 2.4375, y + 3.92));
	add(entities.caveEBar1 (x - 0.09375, y + 1.25));
	add(entities.caveEShadBar1 (x - 0.09375, y + 1.25));
	add(entities.caveEBar1 (x + 2.4375, y + 1.25));
	add(entities.caveEShadBar1 (x + 2.4375, y + 1.25));
	add(entities.caveEXBottom (x + 0.1875, y + 1));
	add(entities.caveEShadXBottom (x + 0.1875, y + 1));
	add(entities.collider1x1NWnofly(x + 0.53125, y + 3.25));
	add(entities.collider1x3nofly (x - 0.71875, y + 1.375));
	add(entities.collider1x3nofly (x + 2.46875, y + 1.375));
	add(entities.collider4x2nofly (x - 0.71875, y + 1));
	add(entities.collider3x2nofly (x - 0.21875, y + 1.625));
	add(entities.collider1x1NEnofly (x + 1.75, y + 3.25));
	if (ins) {
		add(entities.caveEbarBot (x - 0.09375, y + 4.25));
		add(entities.caveEbarBot (x + 2.4375, y + 4.25));
		add(entities.caveEDoors2 (x + 0.15625, y + 3.5));
		add(entities.caveEX (x + 0.1875, y + 3.92));
		add(entities.caveEX (x + 0.1875, y + 1.5));
		add(entities.caveEShadX (x + 0.1875, y + 1.5));
		add(entities.caveEBar2 (x - 0.09375, y + 1.5));
		add(entities.caveEBar2 (x + 2.4375, y + 1.5));
		add(entities.caveEShadBar2 (x - 0.09375, y + 1.5));
		add(entities.caveEShadBar2 (x + 2.4375, y + 1.5));
		add(entities.caveEFade2 (x - 0.09375, y + 1.84));
		add(entities.caveEFade2 (x + 2.4375, y + 1.84));
		add(entities.caveEBar2 (x - 0.09375, y + 3.92));
		add(entities.caveEBar2 (x + 2.4375, y + 3.92));
		add(entities.caveEFade1 (x - 0.09375, y + 4.25));
		add(entities.caveEFade1 (x + 2.4375, y + 4.25));
		add(entities.ladderInteractible (x + 1.25, y + 3)).trigger = (_, client) => goToMap(world, client, 'main', 'cave');
	} else {
		add(entities.caveEDoors (x + 0.15625, y + 3.5));
		add(entities.caveTopHor (x - 0.21875, y + 4.4));
		add(entities.caveTopHor (x - 0.21875, y + 7.275));
		add(entities.caveTopVert (x - 0.09375, y + 4.65));
		add(entities.caveTopVert (x + 2.4375, y + 4.65));
		add(entities.ladderInteractible (x + 1.25, y + 3)).trigger = (_, client) => goToMap(world, client, 'cave');
		add(entities.caveEOutside (x + 1.3125, y + 1.25));
		add(entities.caveEOutside2 (x + 1.3125, y + 4));

		lockTiles(map, x - 1, y + 1, 5, 5);
	}
}

export function antennae (x: number, y: number, sputnik: boolean, tall: boolean, add: AddFunction) {
	const up = (x: number, y: number) => {
		add(entities.antennaeBase(x, y));
		add(entities.antennaePart1(x, y));
		add(entities.antennaePart2(x, y));
		add(entities.antennaePart3(x, y));
		add(entities.antennaePart4(x, y));
		add(entities.antennaePart5(x, y));
		add(entities.antennaePart6(x, y));
		if (tall) {
			add(entities.antennaePart7(x, y));
			add(entities.antennaePart8(x, y));
			add(entities.antennaeTopTall(x, y));
		} else {
			add(entities.antennaeTop(x, y));
		}
	};
	const upS = (x: number, y: number) => {
		add(entities.antennaeBaseShad(x, y));
		add(entities.antennaePart1Shad(x, y));
		add(entities.antennaePart2Shad(x, y));
		add(entities.antennaePart3Shad(x, y));
		add(entities.antennaePart4Shad(x, y));
		add(entities.antennaePart5Shad(x, y));
		add(entities.antennaePart6Shad(x, y));
		if (tall) {
			add(entities.antennaePart7Shad(x, y));
			add(entities.antennaePart8Shad(x, y));
			add(entities.antennaeTopTallShad(x, y));
		} else {
			add(entities.antennaeTopShad(x, y));
		}
	};
	up(x, y);
	upS(x, y - 1.3);
	up(x, y - 1.3);

	add(entities.antennaeUnderShad(x, y - 1.5));

	add(entities.collider2x2nofly(x - 1.125, y - 1.5));
	add(entities.collider1x2nofly(x + 0.375, y - 1.5));

	if (sputnik) {
		add(entities.antennaeSputnik(x, y));
	}

	if (tall) {
		add(entities.antennaeSideTall(x, y));
		add(entities.antennaeSideTall(x + 1.25, y));
	} else {
		add(entities.antennaeSide(x, y));
		add(entities.antennaeSide(x + 1.25, y));
	}
}

export function bridgeWood(x: number, y: number, add: AddFunction) {
	const a = 1.334;
	const b = 0.125;
	add(entities.bridgeWoodPlanks(x, y - b));
	add(entities.bridgeWoodPlanks(x, y - b + a));
	add(entities.bridgeWoodPlanks(x, y - b + a * 2));
	add(entities.bridgeWoodPlanks(x, y - b + a * 3));
	add(entities.bridgeWoodPlanks(x, y - b + a * 4));
	add(entities.bridgeWoodPlanks(x, y - b + a * 5));
	add(entities.bridgeWoodPlanks(x, y - b + a * 6));
	add(entities.bridgeWoodPlanksBottom(x, y + 9.209));

	add(entities.bridgeWoodPerila(x - 0.3125, y + 0.0417));
	add(entities.bridgeWoodBottomLeft(x - 0.375, y - 0.25));
	add(entities.bridgeWoodBottom(x - 0.3125, y + 8.917));
	add(entities.bridgeWoodBottomRight(x - 0.0625, y - 0.25));

	add(entities.bridgeWoodPerila(x + 3.3125, y + 0.0417));
	add(entities.bridgeWoodBottomLeft(x + 3.25, y - 0.25));
	add(entities.bridgeWoodBottom(x + 3.3125, y + 8.917));
	add(entities.bridgeWoodBottomRight(x + 3.5625, y - 0.25));

	add(entities.bridge1hole3(x + 2.40625, y + 0.459));
	add(entities.bridge1hole1(x + 0.25, y + 1.792));
	add(entities.bridge1hole2(x + 1.125, y + 5.3));
	add(entities.bridge1hole4(x + 2.5625, y + 4.542));
	add(entities.bridge1hole4(x + 0.1875, y + 7.209));

	add(entities.collider2x3(x - 1.21875, y - 0.25));
	add(entities.collider2x3(x - 1.21875, y + 2.75));
	add(entities.collider2x3(x - 1.21875, y + 5.75));
	add(entities.collider2x3(x - 1.21875, y + 7));

	add(entities.collider2x3(x + 2.5, y - 0.25));
	add(entities.collider2x3(x + 2.5, y + 2.75));
	add(entities.collider2x3(x + 2.5, y + 5.75));
	add(entities.collider2x3(x + 2.5, y + 7));
}

export function bridgeWoodSmaller(x: number, y: number, add: AddFunction) {
	const a = 1.334;
	const b = 0.125;
	add(entities.bridgeWoodPlanks(x, y - b));
	add(entities.bridgeWoodPlanks(x, y - b + a));
	add(entities.bridgeWoodPlanks(x, y - b + a * 2));
	add(entities.bridgeWoodPlanks(x, y - b + a * 3));
	add(entities.bridgeWoodPlanks(x, y - b + a * 4));
	add(entities.bridgeWoodPlanksBottom(x, y + 6.583));

	add(entities.bridgeWoodPerilaSmaller(x - 0.3125, y + 0.0417));
	add(entities.bridgeWoodBottomLeftSmaller(x - 0.375, y - 0.25));
	add(entities.bridgeWoodBottom(x - 0.3125, y + 6.25));
	add(entities.bridgeWoodBottomRightSmaller(x - 0.0625, y - 0.25));

	add(entities.bridgeWoodPerilaSmaller(x + 3.3125, y + 0.0417));
	add(entities.bridgeWoodBottomLeftSmaller(x + 3.25, y - 0.25));
	add(entities.bridgeWoodBottom(x + 3.3125, y + 6.25));
	add(entities.bridgeWoodBottomRightSmaller(x + 3.5625, y - 0.25));

	//add(entities.bridge1hole3(x + 2.40625, y + 0.459));
	//add(entities.bridge1hole1(x + 0.25, y + 1.792));
	//add(entities.bridge1hole2(x + 1.125, y + 5.3));
	//add(entities.bridge1hole4(x + 2.5625, y + 4.542));
	//add(entities.bridge1hole4(x + 0.1875, y + 7.209));

	add(entities.collider2x3(x - 1.21875, y - 0.25));
	add(entities.collider2x3(x - 1.21875, y + 2.75));
	add(entities.collider2x3(x - 1.21875, y + 4.625));
	//add(entities.collider2x3(x - 1.21875, y + 7));

	add(entities.collider2x3(x + 2.5, y - 0.25));
	add(entities.collider2x3(x + 2.5, y + 2.75));
	add(entities.collider2x3(x + 2.5, y + 4.625));
	//add(entities.collider2x3(x + 2.5, y + 7));
}

export function buildingColtscouts(x: number, y: number, add: AddFunction, front?: boolean) {
	if (front) {
		add(entities.buildingColtscouts(x, y));
		add(entities.collider4x4nofly(x - 3, y - 3.5));
		add(entities.collider2x4nofly(x + 1, y - 3.5));
	} else {
		add(entities.buildingColtscouts2(x, y));
		add(entities.collider4x4nofly(x - 2.75, y - 3.625));
		add(entities.collider2x4nofly(x + 1, y - 3.625));
	}
}

export function partyhouse(x: number, y: number, map: ServerMap, add: AddFunction) {
	add(entities.mmPillar1(x + 0.59375, y + 0.125));
	add(entities.mmPillar2(x + 4.9375, y + 0.125));
	add(entities.mmPillar3(x + 6.40625, y + 0.125));
	add(entities.mmTruba(x + 0.34375, y + 1));
	add(entities.mmVines1(x + 5.65625 , y));
	add(entities.mmWindowLight(x + 1.9375, y));
	add(entities.mmWindow3On(x + 1.18755, y));

	add(entities.mmRoofLeft(x, y + 0.5));
	placeInRow(x, y + 0.5, 7, 1, entities.mmRoofMiddle, add);
	add(entities.mmRoofRight(x + 7, y + 0.5));

	add(entities.mmWallLeft(x, y));
	add(entities.mmWallMiddle2(x, y));
	add(entities.mmWallMiddle1(x + 1, y));
	add(entities.mmWallMiddle3(x + 2, y));
	add(entities.mmWallMiddle2(x + 3, y));
	add(entities.mmWallMiddle1(x + 4, y));
	add(entities.mmWallDoorway(x + 3, y));
	add(entities.mmWallMiddle1(x + 5, y));
	add(entities.mmWallMiddle2(x + 6, y));
	add(entities.mmWallRight(x + 7, y));

	add(entities.mmShadowLeft(x, y + 0.5));
	add(entities.mmShadow(x, y + 0.5));
	add(entities.mmShadow(x + 1, y + 0.5));
	add(entities.mmShadow(x + 2, y + 0.5));
	add(entities.mmShadow(x + 3, y + 0.5));
	add(entities.mmShadow(x + 4, y + 0.5));
	add(entities.mmShadow(x + 5, y + 0.5));
	add(entities.mmShadow(x + 6, y + 0.5));
	add(entities.mmShadowRight(x + 7, y + 0.5));

	lockTile(map, x, y);
	lockTile(map, x + 1, y);
	lockTile(map, x + 2, y);
	lockTile(map, x + 3, y);
	lockTile(map, x + 4, y);
	lockTile(map, x + 5, y);
	lockTile(map, x + 6, y);
	lockTile(map, x, y - 1);
	lockTile(map, x + 1, y - 1);
	lockTile(map, x + 2, y - 1);
	lockTile(map, x + 3, y - 1);
	lockTile(map, x + 4, y - 1);
	lockTile(map, x + 5, y - 1);
	lockTile(map, x + 6, y - 1);
}

export function farmbarn(x: number, y: number, add: AddFunction, outsidemap?:boolean) {
	add(entities.farmbarnFront(x, y));
	add(entities.farmbarnRoof1(x, y - 6));
	add(entities.farmbarnRoof2(x, y - 3));
	add(entities.farmbarnRoof3(x, y - 2));
	add(entities.farmbarnRoof4(x, y));
	add(entities.farmbarnRoof5(x, y));
	add(entities.collider4x4nofly(x - 3.5, y - 4.5));
	add(entities.collider2x4nofly(x + 0.5, y - 4.5));
	if (!outsidemap) {
		add(entities.collider1x4nofly(x + 2.5, y - 4.5));
	}
	add(entities.collider4x1nofly(x - 3.5, y - 0.5));
	add(entities.collider3x1nofly(x + 0.5, y - 0.5));
}

export function mill(x: number, y: number, right:boolean, add: AddFunction) {
	add(entities.buildingMill1(x, y));
	if (right) {
		add(entities.buildingMill2(x - 1, y - 1));
	} else {
		add(setFacingRight(entities.buildingMill2(x - 0.5625, y - 1)));
	}
}

export function farmhouse(x: number, y: number, kryltso: boolean, add: AddFunction, outsidemap?: boolean) {
	add(entities.farmhouseHouse(x, y));
	add(entities.farmhouseHouseRoof(x, y - 7));

	add(entities.collider4x4nofly(x - 4, y - 9));
	add(entities.collider4x4nofly(x, y - 9));
	add(entities.collider4x4nofly(x - 4, y - 5));
	add(entities.collider4x4nofly(x, y - 5));
	add(entities.collider4x125nofly(x - 4, y - 1));
	add(entities.collider4x125nofly(x, y - 1));
	if (kryltso) {
		add(entities.farmhouseKryltso(x + 4.625, y - 6));
		add(entities.farmhouseKryltsoPerila(x+ 4.34375, y - 3.5));
		add(entities.farmhouseKryltsoRoof(x + 4.34375, y - 3.5));
	} else {
		if (!outsidemap) {
			add(entities.farmhouseHousePipe(x + 3.5, y - 4.625));
		}
	}
}

export function grave (x: number, y: number, crossdown: boolean, add: AddFunction) {
	add(entities.grave(x, y));
	if (crossdown) {
		add(entities.graveCross2(x - 0.0625, y + 1.625));
	} else {
		add(entities.graveCross(x, y + 0.25));
	}
}
export function train (x: number, y: number, add: AddFunction) {
	add(entities.buildingTrainMain(x, y));
	add(entities.buildingTrainFloor(x + 0.875, y - 3));
	add(entities.buildingTrainWall1(x + 0.844, y - 1.417));
	add(entities.buildingTrainWall2(x + 0.844, y - 3.583));
	add(entities.buildingTrainRoof(x + 1.375, y));
}

export function tower(x: number, y: number, metal: boolean, add: AddFunction) {
	add(entities.tower (x, y));
	add(entities.tower3floor(x - 0.08, y - 6.03));
	add(entities.tower4overlay(x + 0.16, y - 3.45));
	add(entities.collider3x1nofly(x - 1.9375, y - 6.5));
	add(entities.collider1x3nofly(x - 1.9375, y - 6.5));
	add(entities.collider1x3nofly(x + 1.0625, y - 6.5));
	add(entities.collider1x3nofly(x - 1.5625, y - 6.5));
	add(entities.collider1x3nofly(x + 0.6875, y - 6.5));
	add(entities.collider4x4nofly(x - 1.9375, y - 3.75));
	if (metal) {
		add(entities.tower2roofMetal(x - 0.02, y - 3.44));
	} else {
		add(entities.tower2roof(x - 0.02, y - 3.44));
	}
}


export const electrostation = (x: number, y: number, add: AddFunction) => {
	add(entities.electrostationBuilding(x, y));
	add(entities.electrostationStairsPerila(x + 1.25, y + 1.5));
	add(entities.electrostationStairs(x + 0.96875, y - 0.75));
	add(entities.electrostationFans(x, y));
	add(entities.electrostationMedkit(x, y));

	add(entities.collider1x1NWnofly(x - 1.34375, y));
	add(entities.collider2x4nofly(x - 3.625, y - 2.875));
	add(entities.collider4x1nofly(x - 1.75, y - 0.5));
	add(entities.collider2x4nofly(x + 2, y - 2.875));
	add(entities.collider4x3nofly(x - 1.75, y - 2.875));
};

export function xmasTree(x: number, y: number, add: AddFunction) {
	add(entities.xmasTree(x, y));
	add(entities.xmasTreeStump(x - 0.125, y - 1.625));

	add(entities.toysLightBlue(x + 0.5, y - 1.208));
	add(entities.toysLightBlue(x + 0.938, y - 2.792));
	add(entities.toysLightBlue(x + 1.969, y - 1.583));
	add(entities.toysLightBlue(x + 0.406, y - 5.542));
	add(entities.toysLightRed(x + 0.938, y - 4.792));
	add(entities.toysLightRed(x - 1.406, y - 3.583));
	add(entities.toysLightRed(x - 1.281, y - 0.958));
	add(entities.toysLightRed(x + 0.563, y - 2.917));
	add(entities.toysLightYellow(x - 0.812, y - 5.833));
	add(entities.toysLightYellow(x + 0.344, y - 6.833));
	add(entities.toysLightYellow(x - 0.281, y - 4.375));
	add(entities.toysLightYellow(x + 1.531, y - 1.125));
	add(entities.toysLightYellow(x - 0.75, y - 1.208));
	add(entities.toysLightGreen(x - 2.031, y - 1.333));
	add(entities.toysLightGreen(x - 0.219, y - 7.167));
	add(entities.toysLightGreen(x + 1.344, y - 3.5));
	add(entities.toysLightGreen(x + 0.156, y - 0.542));
	add(entities.toysLightGreen(x - 0.719, y - 2.708));
}
export function xmasTreeStable(x: number, y: number, add: AddFunction) {
	add(entities.xmasTreeStable(x, y));
	add(entities.xmasTreeStableStump(x + 0.03125, y - 0.25));
	add(entities.toysLightGreen(x - 0.15575, y - 3.667));
	add(entities.toysLightGreen(x - 0.37475, y - 1.208));
	add(entities.toysLightGreen(x + 0.96925, y + 0.042));
	add(entities.toysLightYellow(x + 0.85, y - 1.3));
	add(entities.toysLightYellow(x - 0.34375, y + 0.292));
	add(entities.toysLightYellow(x + 0.28125, y - 3.2));
	add(entities.toysLightYellow(x - 0.93775, y - 1.125));
	add(entities.toysLightRed(x - 0.59375, y - 2.125));
	add(entities.toysLightRed(x + 0.40625, y - 0.917));
	add(entities.toysLightBlue(x - 1.03075, y - 0.167));
	add(entities.toysLightBlue(x + 0.37525, y - 2.083));
}


export function tentTriangle(x: number, y: number, color: 'brown' | 'green' | 'blue', facing: 'up' | 'down',  add: AddFunction) {
	add(entities.tent2bottom(x - 0.125, y - 3.625));
	add(entities.tent2wood(x - 1.84375, y - 3.625));
	add(entities.tent2wood(x + 1.90625, y - 3.625));
	add(entities.tent2wood(x - 1.84375, y + 0.25));
	add(entities.tent2wood(x + 1.90625, y + 0.25));
	if (facing === 'down') {
		add(entities.tent2doorShadow(x - 0.40625, y));
		add(entities.collider2x105(x - 1, y - 3.625));
		if (color === 'brown') {
			add(entities.tent2topBrown(x, y));
			add(entities.tent2wallBrown(x, y - 3.5));
			add(entities.tent2hangingBrownFront(x, y));
			add(entities.tent2doorBrown(x, y));
		} else if (color === 'green') {
			add(entities.tent2topGreen(x, y));
			add(entities.tent2wallGreen(x, y - 3.5));
			add(entities.tent2hangingGreenFront(x, y));
			add(entities.tent2doorGreen(x, y));
		} else if (color === 'blue') {
			add(entities.tent2topBlue(x, y));
			add(entities.tent2wallBlue(x, y - 3.5));
			add(entities.tent2hangingBlueFront(x, y));
			add(entities.tent2doorBlue(x, y));
		}
	} else if (facing === 'up') {
		add(entities.collider1x1(x - 1, y - 3.75));
		add(entities.collider1x1(x - 1, y - 3.125));
		add(entities.collider1x1(x + 0.09375, y - 3.75));
		add(entities.collider1x1(x + 0.09375, y - 3.125));
		if (color === 'brown') {
			add(entities.tent2topBrown(x, y));
			add(entities.tent2wallBrown(x, y));
			add(entities.tent2hangingBrownBehind(x, y - 3.5));
			add(entities.tent2doorBrown(x, y - 3.5));
		} else if (color === 'green') {
			add(entities.tent2topGreen(x, y));
			add(entities.tent2wallGreen(x, y));
			add(entities.tent2hangingGreenBehind(x, y - 3.5));
			add(entities.tent2doorGreen(x, y - 3.5));
		} else if (color === 'blue') {
			add(entities.tent2topBlue(x, y));
			add(entities.tent2wallBlue(x, y));
			add(entities.tent2hangingBlueBehind(x, y - 3.5));
			add(entities.tent2doorBlue(x, y - 3.5));
		}
	}
}

export function tentSquare(x: number, y: number, color: 'brown' | 'green' | 'blue', long: boolean, add: AddFunction) {
	if (color === 'brown') {
		add(entities.tent1top3(x, y));
		add(entities.tent1back3(x, y - 2.25));
		if (long === true) {
			add(entities.tent1topcut3(x, y + 0.042));
		} else {
			add(entities.tent1topcut3a(x, y + 0.042));
		}
	} else if (color === 'green') {
		add(entities.tent1top1(x, y));
		add(entities.tent1back1(x, y - 2.25));
		if (long === true) {
			add(entities.tent1topcut1(x, y + 0.042));
		} else {
			add(entities.tent1topcut1a(x, y + 0.042));
		}
	} else if (color === 'blue') {
		add(entities.tent1top2(x, y));
		add(entities.tent1back2(x, y - 2.25));
		if (long === true) {
			add(entities.tent1topcut2(x, y + 0.042));
		} else {
			add(entities.tent1topcut2a(x, y + 0.042));
		}
	}
}

export function cargoVOpen(x: number, y: number, color: 'red' | 'blue' | 'green' | 'yellow', front: 'closed' | 'half' | 'open', back: 'closed' | 'half' | 'open', add: AddFunction) {
	const ran2 = random(0, 1, false);
	const ran3 = random(0, 2, false);
	const rust = [entities.cargoVRust1, entities.cargoVRust2, entities.cargoVRust3];
	const rustHalf = [entities.cargoVRustFrontRight, entities.dummy];
	const rustClosed = [entities.cargoVRustFrontRight, entities.cargoVRustFrontLeft, entities.dummy];

	add(rust[ran3](x, y));

	add(entities.colliderCargoV(x - 1.83, y - 8.625));
	add(entities.colliderCargoV(x - 1.83, y - 4.25));
	add(entities.colliderCargoV(x + 1, y - 8.625));
	add(entities.colliderCargoV(x + 1, y - 4.25));

	if (color === 'red') {
		add(entities.cargoVRedTopwalls(x, y));
		add(entities.cargoVRedSidewalls(x, y));
		add(entities.cargoVRedFloor(x, y - 8.25));
		add(entities.cargoVRedRoof(x, y));
		if (front === 'open') {
			add(entities.cargoVRedDoorsFrontOpen(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
			add(entities.colliderCargoDoorDiagRight(x + 1.25, y - 0.5));
		} else if (front === 'half') {
			add(rustHalf[ran2](x, y));
			add(entities.cargoVRedDoorsFrontHalf(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
		} else if (front === 'closed') {
			add(rustClosed[ran2](x, y));
			add(entities.cargoVRedDoorsFrontClosed(x, y));
		}
		if (back === 'open') {
			add(entities.cargoVRedDoorsBackOpen(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
			add(entities.colliderCargoDoorDiagLeft(x + 1.25, y - 9));
		} else if (back === 'half') {
			add(entities.cargoVRedDoorsBackHalf(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
		} else if (back === 'closed') {
			add(entities.cargoVDoorsBackClosed(x, y - 7.75));
		}
	} else if (color === 'blue') {
		add(entities.cargoVBlueTopwalls(x, y));
		add(entities.cargoVBlueSidewalls(x, y));
		add(entities.cargoVBlueFloor(x, y - 8.25));
		add(entities.cargoVBlueRoof(x, y));
		if (front === 'open') {
			add(entities.cargoVBlueDoorsFrontOpen(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
			add(entities.colliderCargoDoorDiagRight(x + 1.25, y - 0.5));
		} else if (front === 'half') {
			add(rustHalf[ran2](x, y));
			add(entities.cargoVBlueDoorsFrontHalf(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
		} else if (front === 'closed') {
			add(rustClosed[ran2](x, y));
			add(entities.cargoVBlueDoorsFrontClosed(x, y));
		}
		if (back === 'open') {
			add(entities.cargoVBlueDoorsBackOpen(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
			add(entities.colliderCargoDoorDiagLeft(x + 1.25, y - 9));
		} else if (back === 'half') {
			add(entities.cargoVBlueDoorsBackHalf(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
		} else if (back === 'closed') {
			add(entities.cargoVDoorsBackClosed(x, y - 7.75));
		}
	} else if (color === 'yellow') {
		add(entities.cargoVYellowTopwalls(x, y));
		add(entities.cargoVYellowSidewalls(x, y));
		add(entities.cargoVYellowFloor(x, y - 8.25));
		add(entities.cargoVYellowRoof(x, y));
		if (front === 'open') {
			add(entities.cargoVYellowDoorsFrontOpen(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
			add(entities.colliderCargoDoorDiagRight(x + 1.25, y - 0.5));
		} else if (front === 'half') {
			add(rustHalf[ran2](x, y));
			add(entities.cargoVYellowDoorsFrontHalf(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
		} else if (front === 'closed') {
			add(rustClosed[ran2](x, y));
			add(entities.cargoVYellowDoorsFrontClosed(x, y));
		}
		if (back === 'open') {
			add(entities.cargoVYellowDoorsBackOpen(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
			add(entities.colliderCargoDoorDiagLeft(x + 1.25, y - 9));
		} else if (back === 'half') {
			add(entities.cargoVYellowDoorsBackHalf(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
		} else if (back === 'closed') {
			add(entities.cargoVDoorsBackClosed(x, y - 7.75));
		}
	} else if (color === 'green') {
		add(entities.cargoVGreenTopwalls(x, y));
		add(entities.cargoVGreenSidewalls(x, y));
		add(entities.cargoVGreenFloor(x, y - 8.25));
		add(entities.cargoVGreenRoof(x, y));
		if (front === 'open') {
			add(entities.cargoVGreenDoorsFrontOpen(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
			add(entities.colliderCargoDoorDiagRight(x + 1.25, y - 0.5));
		} else if (front === 'half') {
			add(rustHalf[ran2](x, y));
			add(entities.cargoVGreenDoorsFrontHalf(x, y));
			add(entities.cargoVInnerShadow(x, y - 0.25));
			add(entities.colliderCargoDoorDiagLeft(x - 2.875, y - 0.5));
		} else if (front === 'closed') {
			add(rustClosed[ran2](x, y));
			add(entities.cargoVGreenDoorsFrontClosed(x, y));
		}
		if (back === 'open') {
			add(entities.cargoVGreenDoorsBackOpen(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
			add(entities.colliderCargoDoorDiagLeft(x + 1.25, y - 9));
		} else if (back === 'half') {
			add(entities.cargoVGreenDoorsBackHalf(x, y - 7.75));
			add(entities.colliderCargoDoorDiagRight(x - 2.875, y - 9));
		} else if (back === 'closed') {
			add(entities.cargoVDoorsBackClosed(x, y - 7.75));
		}
	}
}

export function cargoH(x: number, y: number, color: 'red' | 'blue' | 'green' | 'yellow', tall: boolean, add: AddFunction) {
	const ran3 = random(0, 2, false);
	const rust = [entities.cargoHRust1, entities.cargoHRust2, entities.cargoHRust3];
	const rustTall = [entities.cargoHRust1Tall, entities.cargoHRust2Tall, entities.cargoHRust3Tall];
	if (tall) {
		add(rustTall[ran3](x, y));
		if (color === 'red') {
			add(entities.cargoHRedTall(x, y));
		} else if (color === 'blue') {
			add(entities.cargoHBlueTall(x, y));
		} else if (color === 'green') {
			add(entities.cargoHGreenTall(x, y));
		} else if (color === 'yellow') {
			add(entities.cargoHYellowTall(x, y));
		}
	} else {
		add(entities.collider3x3nofly(x - 4.625, y - 3.75));
		add(entities.collider3x3nofly(x - 1.625, y - 3.75));
		add(entities.collider1x3nofly(x + 1, y - 3.75));
		add(entities.collider3x3nofly(x + 1.625, y - 3.75));

		add(entities.collider3x2nofly(x - 4.625, y - 1.625));
		add(entities.collider3x2nofly(x - 1.625, y - 1.625));
		add(entities.collider1x2nofly(x + 1, y - 1.625));
		add(entities.collider3x2nofly(x + 1.625, y - 1.625));

		add(rust[ran3](x, y));
		if (color === 'red') {
			add(entities.cargoHRed(x, y));
		} else if (color === 'blue') {
			add(entities.cargoHBlue(x, y));
		} else if (color === 'green') {
			add(entities.cargoHGreen(x, y));
		} else if (color === 'yellow') {
			add(entities.cargoHYellow(x, y));
		}
	}
}

export function cargoV(x: number, y: number, color: 'red' | 'blue' | 'green' | 'yellow', tall: boolean, add: AddFunction) {
	const ran3 = random(0, 2, false);
	const rust = [entities.cargoVRust1, entities.cargoVRust2, entities.cargoVRust3];
	const rustTall = [entities.cargoVRust1Tall, entities.cargoVRust2Tall, entities.cargoVRust3Tall];
	if (tall) {
		add(entities.cargoVRustFrontLeftTall(x, y));
		add(entities.cargoVRustFrontRightTall(x, y));
		add(rustTall[ran3](x, y));
		if (color === 'red') {
			add(entities.cargoVRedTall(x, y));
		} else if (color === 'blue') {
			add(entities.cargoVBlueTall(x, y));
		} else if (color === 'green') {
			add(entities.cargoVGreenTall(x, y));
		} else if (color === 'yellow') {
			add(entities.cargoVYellow(x, y));
		}
	} else {
		add(entities.collider3x3nofly(x - 2.219, y - 8.625));
		add(entities.collider3x3nofly(x - 2.219, y - 5.625));
		add(entities.collider3x3nofly(x - 2.219, y - 2.625));
		add(entities.collider2x3nofly(x+ 0.25, y - 8.625));
		add(entities.collider2x3nofly(x+ 0.25, y - 5.625));
		add(entities.collider2x3nofly(x+ 0.25, y - 2.625));

		add(entities.cargoVRustFrontLeft2(x, y));
		add(entities.cargoVRustFrontRight2(x, y));
		add(rust[ran3](x, y));
		if (color === 'red') {
			add(entities.cargoVRed(x, y));
		} else if (color === 'blue') {
			add(entities.cargoVBlue(x, y));
		} else if (color === 'green') {
			add(entities.cargoVGreen(x, y));
		} else if (color === 'yellow') {
			add(entities.cargoVYellow(x, y));
		}
	}
}

export function patrolStation(x: number, y: number, add: AddFunction) {
	add(entities.buildingPatrolStation(x, y));

	add(entities.collider3x3nofly(x - 5.5, y - 6));
	add(entities.collider3x3nofly(x - 2.75, y - 6));
	add(entities.collider4x4nofly(x - 5.5, y - 3.625));
	add(entities.collider4x4nofly(x - 1.5, y - 3.625));
	add(entities.collider4x4nofly(x + 1.5, y - 3.625));
	add(entities.collider4x1nofly(x, y - 4.5));
	add(entities.collider2x1nofly(x + 3.5, y - 4.5));
}

export function dock(x: number, y: number, add: AddFunction) {
	add(entities.buildingDock1(x, y));

	add(entities.collider4x4nofly(x - 3, y - 7.25));
	add(entities.collider4x4nofly(x, y - 7.25));
	add(entities.collider4x4nofly(x - 3, y - 3.5));
	add(entities.collider4x4nofly(x, y - 3.5));
}

export function trainbridge(x: number, y: number, top: boolean, add: AddFunction) {
	// x = 142, y = 24
	add(entities.trainBridgeDiagonalLeft(x + 0.28125, y));
	add(entities.trainBridgeColumn(x + 2.21875, y));
	add(entities.trainBridgeDiagonalRightUnder(x + 4.09375, y));
	add(entities.trainBridgeConnectorTopLeft(x + 2.21875, y));
	add(entities.trainBridgeConnectorBottom(x + 5.8125, y - 0.375));

	add(entities.trainBridgeColumnShort(x + 5.8125, y));

	add(entities.trainBridgeDiagonalLeftUnder(x + 7.53125, y));
	add(entities.trainBridgeColumn(x + 9.40625, y));
	add(entities.trainBridgeDiagonalRightUnder(x + 11.28125, y));
	add(entities.trainBridgeConnectorTopMiddle(x + 9.40625, y));
	add(entities.trainBridgeConnectorBottom(x + 13, y - 0.375));

	add(entities.trainBridgeColumnShort(x + 13, y));

	add(entities.trainBridgeDiagonalLeftUnder(x + 14.71875, y));
	add(entities.trainBridgeColumn(x + 16.59375, y));
	add(entities.trainBridgeDiagonalRightUnder(x + 18.46875, y));
	add(entities.trainBridgeConnectorTopMiddle(x + 16.59375, y));
	add(entities.trainBridgeConnectorBottom(x + 20.1875, y - 0.375));

	add(entities.trainBridgeColumnShort(x + 20.1875, y));

	add(entities.trainBridgeDiagonalLeftUnder(x + 21.90625, y));
	add(entities.trainBridgeColumn(x + 23.78125, y));
	add(entities.trainBridgeDiagonalRight(x + 25.78125, y));
	add(entities.trainBridgeConnectorTopRight(x + 23.78125, y));

	add(entities.trainBridgeHorizontal(x + 5.8125, y));
	add(entities.trainBridgeHorizontal(x + 13, y));
	add(entities.trainBridgeHorizontal(x + 20.1875, y));

	add(entities.trainBridgeHorizontalGroundLeft(x - 2.78125, y - 0.75));
	placeInRow(x - 0.65625, y - 0.75, 4, 7.1875, entities.trainBridgeHorizontalGroundUnder, add);
	add(entities.trainBridgeHorizontalGroundRight(x + 26.1875, y - 0.75));

	if (!top) {
		add(entities.trainBridgeTop(x + 2.21875, y - 4));
		add(entities.trainBridgeTop(x + 5.8125, y - 4));
		add(entities.trainBridgeTop(x + 13, y - 4));
		add(entities.trainBridgeTop(x + 20.1875, y - 4));
		add(entities.trainBridgeTop(x + 23.78125, y - 4));

		add(entities.trainBridgeSingleX(x + 4.03125, y - 4));
		add(entities.trainBridgeSingleX(x + 22, y - 4));
		add(entities.trainBridgeDoubleX(x + 9.40625, y - 4));
		add(entities.trainBridgeDoubleX(x + 16.59375, y - 4));
	}

	let y2 = 0;
	if (top) {
		y2 = 0.5;
	} else {
		y2 = 0;
	}
	add(entities.trainBridgeRailLeft(x + 1.6875, y - y2));
	placeInRowRandom(x + 3.125, y - y2, 8, 1.40625, [entities.trainBridgeRailMiddleLeftA, entities.trainBridgeRailMiddleLeftB], add);
	placeInRowRandom(x + 11.65625, y - y2, 8, 1.40625, [entities.trainBridgeRailMiddleRightA, entities.trainBridgeRailMiddleRightB], add);
	add(entities.trainBridgeRailRight(x + 22.90625, y - y2));

	let y3 = 0;
	if (top) {
		y3 = 1.25;
	} else {
		y3 = -0.125;
	}

	add(entities.trainBridgePathLeft(x - 2.65625, y - y3));
	placeInRowRandom(x - 2.65625 + 1.25, y - y3, 23, 1.25, [entities.trainBridgePathMiddleA, entities.trainBridgePathMiddleB], add);
	add(entities.trainBridgePathRight(x + 27.34375, y - y3));

	if (top) {
		add(entities.trainBridgePathRailLeftCropped(x - 2.28125, y - 1.125));
		placeInRowRandom(x - 0.84375, y - 1.125, 23, 1.25, [entities.trainBridgePathRailMiddleCroppedA, entities.trainBridgePathRailMiddleCroppedB], add);
		add(entities.trainBridgePathRailRightCropped(x + 27.90625, y - 1.125));
	} else {
		add(entities.trainBridgePathRailLeft(x - 2.28125, y + 1));
		placeInRowRandom(x - 0.84375, y + 1, 23, 1.25, [entities.trainBridgePathRailMiddleA, entities.trainBridgePathRailMiddleB], add);
		add(entities.trainBridgePathRailRight(x + 27.90625, y + 1));

		add(entities.trainBridgeFloorLeft(x - 3.0625, y - 4.583));
		placeInRowRandom(x - 2.78125, y - 5.25, 31, 1, [entities.trainBridgeFloor1, entities.trainBridgeFloor2], add);
		add(entities.trainBridgeFloor1(x + 27.8125, y - 5.25));
		add(entities.trainBridgeFloorRight(x + 28.8125, y - 4.583));
	}

	add(entities.trainBridgeRoadColumn(x - 3.03125, y + 0.5));
	add(entities.trainBridgeRoadColumn(x + 29.0625, y + 0.5));
}
