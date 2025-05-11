import { Season, Holiday } from '../../common/interfaces/commonInterfaces';
import { isNightTime } from '../../common/timeUtils';
import { hasFlag } from '../../common/utils';
import { Controller } from '../serverInterfaces';
import { World } from '../world';
import { AIcontroller } from './aiController';
import { CloudController } from './cloudController';
import { CollectableController } from './collectableController';
import { FakeClientsController } from './fakeClientController';
import { FlyingCritterController } from './flyingCritterController';
import { LightController } from './lightController';
import { PerfController } from './perfController';
import { PlantController } from './plantController';
import { TestController } from './testController';
import { UpdateController } from './updateController';
import { WallController } from './wallController';
import { WallControllerLegacy } from './wallControllerLegacy';

export interface IMapConfig {
    map: string;
}

export interface IActiveControllerConfig {
    season?: Season;
    //weather?: Weather;
    holiday?: Holiday;
    time?: 'night' | 'day'
}


export function isActive(world: World, config: IActiveControllerConfig) {
	let seasonCheck = true;
	let timeCheck = true;
	//let weatherCheck = true;
	if (config.season) {
		seasonCheck = hasFlag(config.season, world.season);
	}
	// if (this.config.weather) {
	// 	weatherCheck = hasFlag(this.config.weather, this.world.weather);
	// }
	if (config.time) {
		if (config.time === 'night') {
			timeCheck = isNightTime(world.time);
		} else if (config.time === 'day') {
			timeCheck = !isNightTime(world.time);
		}
	}
	return seasonCheck && timeCheck;
}

export function findPublicMapForController(world: World, config: IMapConfig) {
	const map = world.maps.find(e => e.id === config.map && !e.instance);
	if (!map) {
		throw new Error(`Map does not exits ${config.map}`);
	}
	return map;
}


type ControllerEntry = {
	name: string;
	ctrl: ControllerClass;
};

interface ControllerClass {
	new (...args: any[]): Controller;
	deserialize(value: string, world: World): Controller;
}
export const controllersDefined: ControllerEntry[] = [
	{ name: 'ai-controller', ctrl: AIcontroller },
	{ name: 'cloud-controller', ctrl: CloudController },
	{ name: 'collectable-controller', ctrl: CollectableController },
	{ name: 'fake-clients-controller', ctrl: FakeClientsController },
	{ name: 'flying-critter-controller', ctrl: FlyingCritterController },
	{ name: 'light-controller', ctrl: LightController },
	{ name: 'pref-controller', ctrl: PerfController },
	{ name: 'plant-controller', ctrl: PlantController },
	{ name: 'test-controller', ctrl: TestController },
	{ name: 'update-controller', ctrl: UpdateController },
	{ name: 'wall-controller', ctrl: WallController },
	{ name: 'wall-legacy-controller', ctrl: WallControllerLegacy },
];
