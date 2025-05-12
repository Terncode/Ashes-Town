import { Controller, ServerEntity, ServerMap, Interact } from '../serverInterfaces';
import { World } from '../world';
import { timingStart, timingEnd } from '../timing';
import { Rect, CreateEntityMethod, ServerFlags, TileType } from '../../common/interfaces/interfaces';
import { removeItem, randomPoint, sample, random } from '../../common/utils';
import { getTile } from '../../common/tileUtils';
import { findPublicMapForController, IActiveControllerConfig, IMapConfig, isActive } from './controllerUtils';
import { pickUpEntity } from '../maps/utils/mapUtils';
import { getEntityType } from '../../common/entities';

interface Plant extends ServerEntity {
	plantStage: number;
	plantStageNext: number;
}

export interface PlantConfig {
	area: Rect;
	count: number;
	stages: CreateEntityMethod[][];
	onPickEntityType?: string;
	growOnlyOn?: TileType;
	isActive?: IActiveControllerConfig;
}

export interface PlantConfigSerialize extends IMapConfig {
	config: PlantConfig;
}

export class PlantController extends Controller {
	name = 'plant-controller';
	private plants: Plant[] = [];
	private interact: Interact = (entity, client) => {
		this.world.removeEntity(entity, this.map);
		removeItem(this.plants, entity);
		const type = this.getEntityType();
		if (type) {
			pickUpEntity(client, type);
		}
	};
	private nextSpawn = 0;
	constructor(private world: World, private map: ServerMap, private config: PlantConfig) {
		super();
	}

	getEntityType() {
		if (this.config.onPickEntityType) {
			return getEntityType(this.config.onPickEntityType);
		}
		return 0;
	}
	static deserialize(value: string, world: World): PlantController {
		const data = JSON.parse(value) as PlantConfigSerialize;
		const map = findPublicMapForController(world, data);
		return new PlantController(world, map, data.config);
	}
	serialize(): string {
		return JSON.stringify({
			config: this.config,
			map: this.map.id
		 } as PlantConfigSerialize);
	}
	initialize() {
	}
	update() {
	}
	sparseUpdate() {
		timingStart('PlantController.sparseUpdate()');

		const now = Date.now();
		const maxStage = this.config.stages.length - 1;

		if (
			this.nextSpawn < now &&
			(this.config.isActive === undefined || isActive(this.world, this.config.isActive)) &&
			this.plants.length < this.config.count
		) {
			const { x, y } = randomPoint(this.config.area);

			if (this.config.growOnlyOn === undefined || getTile(this.map, x, y) === this.config.growOnlyOn) {
				this.addPlant(x, y, 0);
				this.nextSpawn = now + random(10000, 20000);
			}
		}

		const plantsToRemove: Plant[] = [];

		for (const plant of this.plants) {
			if (plant.plantStage < maxStage && plant.plantStageNext < now) {
				plantsToRemove.push(plant);
				this.addPlant(plant.x, plant.y, plant.plantStage + 1);
			}
		}

		for (const plant of plantsToRemove) {
			this.removePlant(plant);
		}

		timingEnd();
	}
	private removePlant(plant: Plant) {
		removeItem(this.plants, plant);
		this.world.removeEntity(plant, this.map);
	}
	private addPlant(x: number, y: number, stage: number) {
		const create = sample(this.config.stages[stage])!;
		const plant = create(x, y) as Plant;
		plant.preventSave = true;
		plant.plantStage = stage;
		plant.plantStageNext = Date.now() + random(60000, 360000);
		plant.serverFlags = ServerFlags.DoNotSave;
		plant.deLoad = () => removeItem(this.plants, plant);

		if (stage === (this.config.stages.length - 1)) {
			plant.interact = this.interact;
		}

		this.plants.push(plant);
		this.world.addEntity(plant, this.map);
		plant.preventSave = true;
	}
}
