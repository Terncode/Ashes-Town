import { sample } from 'lodash';
import { Entity, ServerFlags } from '../../common/interfaces/interfaces';
import { Controller, ServerEntity, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { findClosestEntity, findEntities } from '../serverMap';
import { timingEnd, timingStart } from '../timing';
import { hasFlag, distanceXY, removeItem, empty } from '../../common/utils';
import { moveRandomly, findClosest, moveTowards } from '../entityUtils';
import { randomPosition } from './collectableController';

import { createAnEntity, entities, getEntityType } from '../../common/entities';
import { mockPaletteManager } from '../../common/paletteManager';
import { IActiveControllerConfig, IMapConfig, isActive } from './controllerUtils';

interface FlyingControllerSerialization extends IMapConfig {
	critter: string;
	speed: number;
	limit: number;
	map: string;
	config: IActiveControllerConfig;
	spawnOnStart: boolean;
}

export class FlyingCritterController extends Controller {
	name = 'flying-critter-controller';
	private entities: Entity[] = [];
	constructor(
		private world: World, private map: ServerMap, private critter: string, private speed: number,
		private limit: number, private config: IActiveControllerConfig, private spawnOnStart = false
	) {
		super();
		if (!entities.some(e => e.typeName === critter)) {
			throw new Error(`Critter ${critter} does not exists`);
		}
	}
	static deserialize(value: string, world: World): FlyingCritterController {
		const data = JSON.parse(value) as FlyingControllerSerialization;
		const map = world.maps.find(e => e.id);
		if (map) {
			return new FlyingCritterController(
				world, map, data.critter, data.speed, data.limit, data.config, data.spawnOnStart
			);
		} else {
			throw new Error(`Map does not exists ${data.map}`);

		}
	}
	serialize(): string {
		return JSON.stringify({
			critter: this.critter,
			config: this.config,
			limit: this.limit,
			map: this.map.id,
			spawnOnStart: this.spawnOnStart,
			speed: this.speed,
		} as FlyingControllerSerialization);
	}
	createCritter = (x: number, y: number) => {
		const critter = createAnEntity(
			getEntityType(this.critter), x, y, 0, empty, mockPaletteManager, this.world.getState()
		) as ServerEntity;
		critter.preventSave = true;
		return critter;
	};

	initialize() {
		if (this.spawnOnStart) {
			for (let i = 0; i < this.limit; i++) {
				const { x, y } = randomPosition(this.map);
				const entity = this.world.addEntity(this.createCritter(x, y), this.map);
				entity.preventSave = true;
				entity.deLoad = () => removeItem(this.entities, entity);
				this.entities.push(entity);
			}
		}
	}
	update(_: number, now: number) {
		timingStart('FlyingCritterController.update()');
		updateTreehidingEntities(
			this.entities, this.world, this.map, this.limit, this.speed, now,
			this.createCritter, () => isActive(this.world, this.config));
		timingEnd();
	}
}

function isTreeCrown(entity: ServerEntity) {
	return hasFlag(entity.serverFlags || 0, ServerFlags.TreeCrown);
}

export function findClosestTree(map: ServerMap, x: number, y: number) {
	return findClosestEntity(map, x, y, isTreeCrown);
}

export function findTrees(map: ServerMap) {
	return findEntities(map, isTreeCrown);
}

interface TargetTree extends Entity {
	targetTree?: Entity;
}

export function updateTreehidingEntities(
	entities: TargetTree[], world: World, map: ServerMap, limit: number, speed: number, timestamp: number,
	create: (x: number, y: number) => Entity, isActive: () => boolean
) {
	const offsetY = -2;

	if (isActive()) {
		// release new critter
		if (entities.length < limit && Math.random() < 0.1) {
			const trees = findTrees(map);
			const tree = sample(trees);

			if (tree) {
				const entity = create(tree.x, tree.y + offsetY);
				entities.push(world.addEntity(entity, map));
				moveRandomly(map, entity, speed, 1, timestamp);
			}
		}

		for (const entity of entities) {
			moveRandomly(map, entity, speed, 0.02, timestamp);
		}
	} else if (entities.length) {
		// head to tree and disappear
		const trees = findTrees(map);

		for (let i = entities.length - 1; i >= 0; i--) {
			const e = entities[i];

			e.targetTree = e.targetTree || findClosest(e.x, e.y, trees);

			if (distanceXY(e.x, e.y, e.targetTree.x, e.targetTree.y + offsetY) < 0.1) {
				entities.splice(i, 1);
				world.removeEntity(e, map);
			} else {
				moveTowards(e, e.targetTree.x, e.targetTree.y + offsetY, speed, timestamp);
			}
		}
	}
}
