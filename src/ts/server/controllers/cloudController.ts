import { tileWidth } from '../../common/constants';
import { Entity } from '../../common/interfaces/interfaces';
import { entitiesIntersect, removeItem } from '../../common/utils';
import { cloud } from '../../common/entities';
import * as sprites from '../../generated/sprites';
import { Controller, ServerMap, ServerEntity } from '../serverInterfaces';
import { World } from '../world';
import { updateEntityVelocity } from '../entityUtils';
import { timingEnd, timingStart } from '../timing';
import { findPublicMapForController, IMapConfig } from './controllerUtils';

const spriteWidth = sprites.cloud.shadow!.w / tileWidth;
const cloudVX = -0.5;

interface SerializationCloud extends IMapConfig {
	cloudCount: number;
}

export class CloudController extends Controller {
	name = 'cloud-controller';
	private clouds: Entity[] = [];
	private initialized = false;
	constructor(private world: World, private map: ServerMap, private cloudCount: number) {
		super();
	}
	static deserialize(value: string, world: World): CloudController {
		const data = JSON.parse(value) as SerializationCloud;
		const map = findPublicMapForController(world, data);
		return new CloudController(world, map, data.cloudCount);
	}
	serialize(): string {
		return JSON.stringify({
			cloudCount: this.cloudCount,
			map: this.map.id
		} as SerializationCloud);
	}
	initialize() {
		if (this.initialized)
			return;

		this.randomClouds();

		this.initialized = true;
	}
	update(_: number, now: number) {
		timingStart('CloudController.update()');
		for (let i = this.clouds.length - 1; i >= 0; i--) {
			const cloud = this.clouds[i];

			if (cloud.x < -spriteWidth) {
				this.clouds.splice(i, 1);
				this.world.removeEntity(cloud, this.map);
			}
		}

		if (this.clouds.length < this.cloudCount) {
			this.addCloud(true, now);
		}
		timingEnd();
	}
	setClouds(numberOfClouds: number) {
		if (numberOfClouds < 0) numberOfClouds = 0;
		this.cloudCount = numberOfClouds;
		if (this.clouds.length > numberOfClouds) {
			while (this.clouds.length > numberOfClouds) {
				const cloud = this.clouds.pop();
				if (cloud) this.world.removeEntity(cloud, this.map);
			}
		} else if (this.clouds.length < numberOfClouds) {
			this.randomClouds();
		}
	}

	private randomClouds() {
		for (let i = 0; i < this.cloudCount; i++) {
			this.addCloud(false, this.world.now / 1000);
		}
	}
	private addCloud(end: boolean, timestamp: number) {
		const x = end ? this.map.width + spriteWidth : this.map.width * Math.random();
		const y = this.map.height * Math.random();
		const entity = cloud(x, y) as ServerEntity;
		entity.preventSave = true;
		entity.deLoad = () => removeItem(this.clouds, entity);

		if (!this.clouds.some(c => entitiesIntersect(c, entity))) {
			this.clouds.push(this.world.addEntity(entity, this.map));
			updateEntityVelocity(entity, cloudVX, 0, timestamp);
		}
	}
}
