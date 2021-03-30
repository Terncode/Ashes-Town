import * as entities from '../common/entities';
import { ServerEntity, ServerMap } from './serverInterfaces';
import { CreateEntityMethod } from '../common/interfaces';
import { World, goToMap } from './world';
import { lockTile } from './serverMap';

export const cargo = (x: number, y: number, red: boolean, door: number, tall: boolean, backdoor: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	if (red === true && tall === false) {
	add(entities.cargotopA(x, y));
	add(entities.cargotopseethruA(x, y));
	add(entities.cargobottomA(x, y - 3.75));
	}
	if (red === false && tall === false) {
		add(entities.cargotopB(x, y));
		add(entities.cargotopseethruB(x, y));
		add(entities.cargobottomB(x, y - 3.75));
	}
	if (red === true && tall === true) {
		add(entities.cargotopATall(x, y));
		add(entities.cargobottomATall(x, y));
		}
	if (red === false && tall === true) {
		add(entities.cargotopBTall(x, y));
		add(entities.cargobottomBTall(x, y));
	}
		//door 1 = no door, door 2 = closed doors, door 3 = open doors
	if (door === 1 && red && !tall) {
		add(entities.cargonodoorleftA(x, y));
		add(entities.cargonodoorrightA(x, y));
	}
	if (door === 1 && !red && !tall) {
		add(entities.cargonodoorleftB(x, y));
		add(entities.cargonodoorrightB(x, y));
	}
	if (door === 2 && red && !tall) {
		add(entities.cargodoorleftA(x, y));
		add(entities.cargodoorrightA(x, y));
	}
	if (door === 2 && !red && !tall) {
		add(entities.cargodoorleftB(x, y));
		add(entities.cargodoorrightB(x, y));
	}
	if (door === 3 && red && !tall) {
		add(entities.cargodoor2leftA(x, y));
		add(entities.cargodoor2rightA(x, y));
	}
	if (door === 3 && !red && !tall) {
		add(entities.cargodoor2leftB(x, y));
		add(entities.cargodoor2rightB(x, y));
	}
	if (door === 1 && red && tall) {
		add(entities.cargonodoorleftATall(x, y));
		add(entities.cargonodoorrightATall(x, y));
	}
	if (door === 1 && !red && tall) {
		add(entities.cargonodoorleftBTall(x, y));
		add(entities.cargonodoorrightBTall(x, y));
	}
	if (door === 2 && red && tall) {
		add(entities.cargodoorleftATall(x, y));
		add(entities.cargodoorrightATall(x, y));
	}
	if (door === 2 && !red && tall) {
		add(entities.cargodoorleftBTall(x, y));
		add(entities.cargodoorrightBTall(x, y));
	}
	if (door === 3 && red && tall) {
		add(entities.cargodoor2leftATall(x, y));
		add(entities.cargodoor2rightATall(x, y));
	}
	if (door === 3 && !red  && tall ) {
		add(entities.cargodoor2leftBTall(x, y));
		add(entities.cargodoor2rightBTall(x, y));
	}
	if (red && !tall && backdoor === 2) {
		add(entities.cargodoorleftA(x, y - 3.125));
		add(entities.cargodoorrightA(x, y - 3.125));
	}
	if ( !red && !tall && backdoor === 2) {
		add(entities.cargodoorleftB(x, y - 3.125));
		add(entities.cargodoorrightB(x, y - 3.125));
	}
	if (red && !tall && backdoor === 3) {
		add(entities.cargodoor2leftA(x, y - 3.125));
		add(entities.cargodoor2rightA(x, y - 3.125));
	}
	if (!red && !tall && backdoor === 3) {
		add(entities.cargodoor2leftB(x, y - 3.125));
		add(entities.cargodoor2rightB(x, y - 3.125));
	}
	if (red && tall && backdoor === 1) {
		add(entities.cargonodoorleftA(x, y));
		add(entities.cargonodoorrightA(x, y));
	}
	if (!red && tall && backdoor === 1) {
		add(entities.cargonodoorleftB(x, y));
		add(entities.cargonodoorrightB(x, y));
	}
	if (red && tall && backdoor === 2) {
		add(entities.cargodoorleftATall(x, y - 3.125));
		add(entities.cargodoorrightATall(x, y - 3.125));
	}
	if (!red && tall && backdoor === 2) {
		add(entities.cargodoorleftBTall(x, y - 3.125));
		add(entities.cargodoorrightBTall(x, y - 3.125));
	}
	if (red && tall && backdoor === 3) {
		add(entities.cargodoor2leftATall(x, y - 3.125));
		add(entities.cargodoor2rightATall(x, y - 3.125));
	}
	if (!red && tall && backdoor === 3) {
		add(entities.cargodoor2leftBTall(x, y - 3.125));
		add(entities.cargodoor2rightBTall(x, y - 3.125));
	}
};

export const cargoH = (x: number, y: number, red: boolean, tall: boolean, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	if (red && !tall) {
		add(entities.cargomidleftA (x, y));
		add(entities.cargomidmidA  (x + 1.21875, y));
		add(entities.cargomidmidA  (x + 2.46875, y));
		add(entities.cargomidrightA  (x + 3.71875, y));
	}
	if (!red && !tall) {
		add(entities.cargomidleftB (x, y));
		add(entities.cargomidmidB  (x + 1.21875, y));
		add(entities.cargomidmidB  (x + 2.46875, y));
		add(entities.cargomidrightB  (x + 3.71875, y));
	}
	if (red && tall ) {
		add(entities.cargomidleftATall (x, y));
		add(entities.cargomidmidATall  (x + 1.21875, y));
		add(entities.cargomidmidATall  (x + 2.46875, y));
		add(entities.cargomidrightATall  (x + 3.71875, y));
		}
	if (!red && tall) {
		add(entities.cargomidleftBTall (x, y));
		add(entities.cargomidmidBTall  (x + 1.21875, y));
		add(entities.cargomidmidBTall  (x + 2.46875, y));
		add(entities.cargomidrightBTall  (x + 3.71875, y));
	}
};

export const tent1greenlong = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent1top1(x, y));
	add(entities.tent1back1(x, y - 2.25));
	add(entities.tent1topcut1(x, y + 0.042));
	};

export const tent1bluelong = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent1top2(x, y));
	add(entities.tent1back2(x, y - 2.25));
	add(entities.tent1topcut2(x, y + 0.042));
};

export const tent1brownlong = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent1top3(x, y));
	add(entities.tent1back3(x, y - 2.25));
	add(entities.tent1topcut3(x, y + 0.042));
};

export const tent1greenshort = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent1top1(x, y));
	add(entities.tent1back1(x, y - 2.25));
	add(entities.tent1topcut1a(x, y + 0.042));
};

export const tent1blueshort = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent1top2(x, y));
	add(entities.tent1back2(x, y - 2.25));
	add(entities.tent1topcut2a(x, y + 0.042));
};

export const tent1brownshort = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent1top3(x, y));
	add(entities.tent1back3(x, y - 2.25));
	add(entities.tent1topcut3a(x, y + 0.042));
};

export const tent2green = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent2top1(x, y));
	add(entities.tent2back1(x, y - 3.5));
	add(entities.tent2bottom(x - 0.125, y - 3.625));
};

export const tent2blue = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent2top2(x, y));
	add(entities.tent2back2(x, y - 3.5));
	add(entities.tent2bottom(x - 0.125, y - 3.625));
};

export const tent2brown = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent2top3(x, y));
	add(entities.tent2back3(x, y - 3.5));
	add(entities.tent2bottom(x - 0.125, y - 3.625));
};

export const tent3 = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.tent3top(x, y));
	add(entities.tent3back(x, y - 2.5));
	add(entities.tent3pikes1(x - 3.40625, y - 2));
	add(entities.tent3pikes2(x - 3.40625, y - 0.16));
	add(entities.tent3pikes3(x + 2.21875, y - 1.875));
	add(entities.tent3pikes4(x + 2.21875, y - 0.33));
	add(entities.tent3pikes5(x - 1.5, y + 0.875));
	add(entities.tent3pikes6(x + 0.5625, y + 0.792));
};

export const house2 = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.mm2base(x, y));
	add(entities.collider3x3nofly(x - 0.46875, y - 3.875));
	add(entities.collider3x3nofly(x + 2.53125, y - 3.875));
	add(entities.collider3x3nofly(x + 4.4375, y - 3.875));
	add(entities.collider3x1nofly(x - 0.46875, y - 0.875));
	add(entities.collider3x1nofly(x + 2.53125, y - 0.875));
	add(entities.collider3x1nofly(x + 4.4375, y - 0.875));
};

export const house3 = (x: number, y: number, roof: number, dark: boolean, sheet1: boolean, sheet2: boolean, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.collider3x3nofly(x - 1.59375, y - 2.75));
	add(entities.collider3x3nofly(x + 1.15625, y - 2.75));
	add(entities.collider1x3nofly(x + 3.625, y - 2.75));

	if (dark) {
		add(entities.mainmapHouse3base(x, y));
	} else {
		add(entities.mainmapHouse3base2(x, y));
	}

	//1 = blue, 2 = pale blue, 3 = brown
	if (roof === 1) {
		add(entities.mainmapHouse3roof(x, y));
	}

	if (roof === 2) {
		add(entities.mainmapHouse3roof2(x, y));
	}

	if (roof === 3) {
		add(entities.mainmapHouse3roof3(x, y));
	}

	if (sheet1) {
		add(entities.mainmapHouse3sheet1(x, y));
	}

	if (sheet2) {
		add(entities.mainmapHouse3sheet2(x, y));
	}
};

export const house4 = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.collider3x3nofly(x - 1.9375, y - 2.75));
	add(entities.collider3x3nofly(x + 1.0625, y - 2.75));
	add(entities.collider1x3nofly(x + 3.5625, y - 2.75));
	add(entities.mainmapHouse4base(x, y));
};

export const house5 = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.mainmapHouse5base(x, y));
	add(entities.mainmapHouse5roof(x, y));
	add(entities.collider4x4nofly(x - 2.03125, y - 4.875));
	add(entities.collider4x1nofly(x - 2.03125, y - 0.875));
};

export const house6 = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.mainmapHouse6front(x, y));
	add(entities.collider2x1nofly(x - 2.03125, y - 0.875));
	add(entities.collider1x1nofly(x - 0.90625, y - 0.875));
	add(entities.collider05nofly(x + 0.84375, y - 0.125));
};

export const house7 = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.mainmapHouse7base(x, y));
	add(entities.collider4x4nofly(x - 2.1875, y - 3.75));
	add(entities.collider4x4nofly(x + 1.4375, y - 3.75));
};

export const barracks = (x: number, y: number, world: World, map: ServerMap) => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.barracks1(x, y - 1.5));
	add(entities.barracks2(x, y));
	add(entities.collider4x4nofly(x - 3.125, y - 5.375));
	add(entities.collider4x2nofly(x - 3.125, y - 1.375));
	add(entities.collider2x4nofly(x + 0.875, y - 5.375));
	add(entities.collider2x2nofly(x + 0.875, y - 1.375));
};

export function placeInRow(x: number, y: number, amount: number, distance: number, entity: CreateEntityMethod,  world: World, map: ServerMap) {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	for (let i = 0; i < amount; i++) {
			add(entity(x + (i * distance), y));
		}
}

export function placeInColumn(x: number, y: number, amount: number, distance: number, entity: CreateEntityMethod,  world: World, map: ServerMap) {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	for (let i = 0; i < amount; i++) {
			add(entity(x, y + (i * distance)));
		}
}

export const pierBridge = (x: number, y: number, pier: boolean, boat: boolean, world: World, map: ServerMap)  => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}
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
	add(entities.pierPlanks1(x, y - jja + jjj * 20));

	add(entities.pierAnchor(x + 0.1875, y + 3.75));
	add(entities.pierAnchor(x + 2.4375, y + 3.75));
	add(entities.pierAnchor(x + 0.1875, y + 6.125));
	add(entities.pierAnchor(x + 2.4375, y + 6.125));

	add(entities.pierLeft(x - 0.0625, y + 1.25));
	add(entities.pierRight(x + 15.5625 - 12.4375, y + 1.25));
	add(entities.pierLeft(x - 0.0625, y + 2.75));
	add(entities.pierRight(x + 15.5625 - 12.4375, y + 2.75));

	add(entities.collider1x3(x - 0.90625, y + 0.375));
	add(entities.collider1x3(x - 0.90625, y + 3));
	add(entities.collider1x3(x - 0.4375, y + 0.375));
	add(entities.collider1x3(x - 0.4375, y + 3));

	add(entities.collider1x3(x + 2.5625, y + 0.375));
	add(entities.collider1x3(x + 2.5625, y + 3));
	add(entities.collider1x3(x + 2.96875, y + 0.375));
	add(entities.collider1x3(x + 2.96875, y + 3));

	if (pier) {
		add(entities.pierPier(x - 0.0625, y + 6.125));
		add(entities.pierWake(x + 0.25, y + 6.125));
		add(entities.pierWake(x + 2.90625, y + 6.125));
	}

	if (boat) {
		add(entities.collider1x1(x + 2.96875, y + 5.25));

		add(entities.collider1x1(x - 2.5, y + 6.625));
		add(entities.collider1x1(x - 2.5, y + 6.875));
		add(entities.collider1x1(x + 4.34375, y + 6.625));
		add(entities.collider1x1(x + 4.34375, y + 6.875));
		add(entities.collider1x1(x + 2.75, y + 8));
		add(entities.collider4x1(x - 0.9375, y + 8));
		add(entities.collider4x1(x - 0.9375, y + 7.75));
		add(entities.collider1x1SE(x - 2.125, y + 5.625));
		add(entities.collider1x1SW(x + 3.9375, y + 5.625));
		add(entities.collider1x1NE(x - 2.1875, y + 7.875));
		add(entities.collider1x1NW(x + 4, y + 7.875));
		add(entities.collider1x2(x - 0.4375, y + 6.125));
		add(entities.collider1x2(x + 2.8125, y + 6.125));
		add(entities.collider2x2(x - 1.90625, y + 6));
		add(entities.collider1x1(x + 3.59375, y + 6.75));

		addEntities(entities.fullBoat(x + 1.3125, y + 6.825));
	}
};

export const caveElevator = (x: number, y: number, ins: boolean, world: World, map: ServerMap)  => {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);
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
	add(entities.collider4x1nofly (x - 0.71875, y + 1.375));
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
		add(entities.ladderInteractible (x + 1.25, y + 3)).trigger = (_, client) => goToMap(world, client, '', 'cave');
	} else {
		add(entities.caveEDoors (x + 0.15625, y + 3.5));
		add(entities.caveTopHor (x - 0.21875, y + 4.4));
		add(entities.caveTopHor (x - 0.21875, y + 7.275));
		add(entities.caveTopVert (x - 0.09375, y + 4.65));
		add(entities.caveTopVert (x + 2.4375, y + 4.65));
		add(entities.ladderInteractible (x + 1.25, y + 3)).trigger = (_, client) => goToMap(world, client, 'cave');
	}
};

	export const antennae = (x: number, y: number, sputnik: boolean, tall: boolean, world: World, map: ServerMap)  => {
		function add(entity: ServerEntity) {
			return world.addEntity(entity, map);
		}

		function up(x: number, y: number) {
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
		}
		function upS(x: number, y: number) {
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
		}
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
	};


	export const woodenbridge = (x: number, y: number, world: World, map: ServerMap)  => {
		function add(entity: ServerEntity) {
			return world.addEntity(entity, map);
		}

		const a = 1.334;
		const b = 0.125;
		add(entities.bridgeplanks(x, y - b));
		add(entities.bridgeplanks(x, y - b + a));
		add(entities.bridgeplanks(x, y - b + a * 2));
		add(entities.bridgeplanks(x, y - b + a * 3));
		add(entities.bridgeplanks(x, y - b + a * 4));
		add(entities.bridgeplanks(x, y - b + a * 5));
		add(entities.bridgeplanks(x, y - b + a * 6));
		add(entities.bridgeplanksbottom(x, y + 9.209));

		add(entities.bridgeperila(x - 0.3125, y + 0.0417));
		add(entities.bridgebottomleft(x - 0.375, y - 0.25));
		add(entities.bridgebottom(x - 0.3125, y + 8.917));
		add(entities.bridgebottomright(x - 0.0625, y - 0.25));

		add(entities.bridgeperila(x + 3.3125, y + 0.0417));
		add(entities.bridgebottomleft(x + 3.25, y - 0.25));
		add(entities.bridgebottom(x + 3.3125, y + 8.917));
		add(entities.bridgebottomright(x + 3.5625, y - 0.25));

		add(entities.bridge1hole3(x + 2.40625, y + 0.459));
		add(entities.bridge1hole1(x + 0.25, y + 1.792));
		add(entities.bridge1hole2(x + 1.125, y + 5.3));
		add(entities.bridge1hole4(x + 2.5625, y + 4.542));
		add(entities.bridge1hole4(x + 0.1875, y + 7.209));

		add(entities.collider2x3nofly(x - 1.21875, y - 0.25));
		add(entities.collider2x3nofly(x - 1.21875, y + 2.75));
		add(entities.collider2x3nofly(x - 1.21875, y + 5.75));
		add(entities.collider2x3nofly(x - 1.21875, y + 7));

		add(entities.collider2x3nofly(x + 2.5, y - 0.25));
		add(entities.collider2x3nofly(x + 2.5, y + 2.75));
		add(entities.collider2x3nofly(x + 2.5, y + 5.75));
		add(entities.collider2x3nofly(x + 2.5, y + 7));

	};

	export const partyhouse = (x: number, y: number, world: World, map: ServerMap) => {
		function add(entity: ServerEntity) {
			return world.addEntity(entity, map);
		}

		add(entities.mmPillar1(x + 0.59375, y + 0.125));
		add(entities.mmPillar2(x + 4.9375, y + 0.125));
		add(entities.mmPillar3(x + 6.40625, y + 0.125));
		add(entities.mmTruba(x + 0.34375, y + 1));
		add(entities.mmVines1(x + 5.65625 , y));
		add(entities.mmWindowLight(x + 1.9375, y));
		add(entities.mmWindow3On(x + 1.18755, y));

		add(entities.mmRoofLeft(x, y + 0.5));
		placeInRow(x, y + 0.5, 7, 1, entities.mmRoofMiddle, world, map);
		add(entities.mmRoofRight(x + 7, y + 0.5));

		add(entities.mmWallLeft(x, y));
		add(entities.mmWallMiddle2(x, y));
		add(entities.mmWallMiddle1(x + 1, y));
		add(entities.mmWallMiddle3(x + 2, y));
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
	};


	export const farmhouse = (x: number, y: number, world: World, map: ServerMap) => {
		function add(entity: ServerEntity) {
			return world.addEntity(entity, map);
		}
		add(entities.farmhouseFront(x, y));
		add(entities.farmhouseShadow(x, y + 0.5));
		add(entities.farmhouseRoof1(x, y - 6));
		add(entities.farmhouseRoof2(x, y - 3));
		add(entities.farmhouseRoof3(x, y - 2));
		add(entities.farmhouseRoof4(x, y));
		add(entities.farmhouseRoof5(x, y));
	};

	export const grave = (x: number, y: number, crossdown: boolean, world: World, map: ServerMap) => {
		const add = (entity: ServerEntity) => world.addEntity(entity, map);
		add(entities.grave(x, y));
		if(crossdown) {
			add(entities.graveCross2(x - 0.0625, y + 1.625));
		} else {
			add(entities.graveCross(x, y + 0.25));
		}
	};

	export const tower = (x: number, y: number, metal: boolean, world: World, map: ServerMap) => {
		const add = (entity: ServerEntity) => world.addEntity(entity, map);
		add(entities.tower (x, y));
		add(entities.tower3floor(x - 0.08, y - 6.03));
		add(entities.tower4overlay(x + 0.16, y - 3.45));
		add(entities.collider3x1nofly(x - 1.9375, y - 6.5));
		add(entities.collider1x3nofly(x - 1.9375, y - 6.5));
		add(entities.collider1x3nofly(x + 1.0625, y - 6.5));
		add(entities.collider1x3nofly(x - 1.5625, y - 6.5));
		add(entities.collider1x3nofly(x + 0.6875, y - 6.5));
		add(entities.collider4x4nofly(x - 1.9375, y - 3.75));
		if(metal) {
			add(entities.tower2roofMetal(x - 0.02, y - 3.44));
		} else {
			add(entities.tower2roof(x - 0.02, y - 3.44));
		}
	};