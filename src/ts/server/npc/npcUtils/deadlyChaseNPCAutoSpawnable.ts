import { isEntityColliding } from '../../../common/collision';
import { devNPCBound, devNPCSpawn, trigger1x1 } from '../../../common/entities';
import { CreateEntityMethod, Expression, Point, Rect, } from '../../../common/interfaces';
import { rect } from '../../../common/rect';
import { distance, pointInRect, randomPoint } from '../../../common/utils';
import { sample } from '../../../lodash';
import { IClient, NPC, ServerEntity, ServerMap, ServerRegion } from '../../serverInterfaces';
import { World } from '../../world';
import { Spawnable, ChaserBehavior, DeadlyChaseNPCCore } from './deadlyChaseNPCCore';


export interface AutoSpawnable extends Spawnable {
	spawnables: SpawnableEntity[];
	boundary?: Rect | Rect[];
	automaticArea?: Rect | Rect[];
	spawnSafe?: Point;
	triggerSafe?: Point;
	predefinedTriggers?: (PointWithTrigger)[];
	predefinedSpawns?: (Point)[];
	predefinedDespawnTriggers?: (PointWithTrigger)[];
	predefinedTriggersWithSpawns?: predefinedTriggersWithSpawn[];
	defaultTrigger?: CreateEntityMethod;
}

export interface AutoChaserBehavior extends ChaserBehavior {
	respawnTime: number;
	despawnRespawnTime?: number;
}


export interface PointWithTrigger extends Point {
	trigger?: CreateEntityMethod;
}

export interface predefinedTriggersWithSpawn  {
	triggers: PointWithTrigger[];
	spawns: Point[]
}

export interface SpawnableEntity {
	name: string;
	info: string;
	expression?: Expression;
}

export function createTriggerPoint(x: number, y: number, trigger: CreateEntityMethod) {
	return { x, y, trigger };
}

export class DeadlyChaseNPCAutoSpawnable extends DeadlyChaseNPCCore {
	private static readonly boundCache?: Rect[] = DEVELOPMENT ? [] : undefined;
	private static readonly areaCache?: Rect[] = DEVELOPMENT ? [] : undefined;
	private readonly defaultTrigger = trigger1x1;
	private readonly ATTEMPTS = 250;
	private areas?: Rect[];
	private despawnTriggers: ServerEntity[] = [];
	private triggers: ServerEntity[] = [];
	private spawnableBoundaries: Rect[] = [];

	constructor(private spawnableNew: AutoSpawnable, serverMap: ServerMap, world: World, private behaviorNew: AutoChaserBehavior) {
		super(spawnableNew, serverMap, world, behaviorNew);
		this.areas = spawnableNew.automaticArea ? Array.isArray(spawnableNew.automaticArea) ? spawnableNew.automaticArea : [spawnableNew.automaticArea] : undefined;

		if (spawnableNew.defaultTrigger) {
			this.defaultTrigger = spawnableNew.defaultTrigger;
		}

		if (!spawnableNew.automaticArea && (!spawnableNew.predefinedTriggers?.length || !spawnableNew.predefinedSpawns?.length) && !spawnableNew.predefinedTriggersWithSpawns?.length) {
			throw new Error('Missing entity area or predefined spawns');
		}

		if (!spawnableNew.predefinedTriggers?.length && !spawnableNew.triggerSafe && !spawnableNew.predefinedTriggersWithSpawns) {
			throw new Error('Missing triggerSafe, predefined or predefinedTriggersWithSpawn');
		}

		if (!spawnableNew.predefinedSpawns?.length && !spawnableNew.spawnSafe && !spawnableNew.automaticArea && !spawnableNew.predefinedTriggersWithSpawns) {
			throw new Error('Missing spawn safe, predefinedSpawns, automaticArea or predefinedTriggersWithSpawn');
		}
		if (spawnableNew.predefinedTriggersWithSpawns) {
			for (const c of spawnableNew.predefinedTriggersWithSpawns) {
				if (!c.spawns.length && !c.triggers) {
					throw new Error('predefinedTriggersWithSpawn invalid');
				}
			}
		}
		if (spawnableNew.boundary) {
			this.spawnableBoundaries = Array.isArray(spawnableNew.boundary) ? spawnableNew.boundary : [spawnableNew.boundary];
		}
		if (DEVELOPMENT) {
			if (this.spawnableBoundaries) {
				for (const boundary of this.spawnableBoundaries) {
					if (!DeadlyChaseNPCAutoSpawnable.boundCache!.some(b => b.x === boundary.x && b.y === boundary.y && b.w === boundary.w && b.h === boundary.h)) {
						const x = boundary.x;
						const y = boundary.y;
						const w = x + boundary.w;
						const h = y + boundary.h;
						for (let i = x; i < w; i++) {
							for (let j = y; j < h; j++) {
								world.addEntity(devNPCBound(i, j), serverMap);
							}
						}
						DeadlyChaseNPCAutoSpawnable.boundCache!.push(boundary);
					}
				}
			}
			if (this.areas) {
				for (const area of this.areas) {
					if (!DeadlyChaseNPCAutoSpawnable.areaCache!.some(b => b.x === area.x && b.y === area.y && b.w === area.w && b.h === area.h)) {
						for (let i = area.x; i < area.x + area.w; i++) {
							for (let j = area.y; j < area.y + area.h; j++) {
								world.addEntity(devNPCSpawn(i, j), serverMap);
							}
						}
						DeadlyChaseNPCAutoSpawnable.areaCache!.push(area);
					}
				}
			}
		}
	}

	addNPCtoMap(npc: NPC) {
		super.addNPCtoMap(npc);
		if (this.spawnableNew.predefinedDespawnTriggers) {
			for (const { x, y, trigger} of this.spawnableNew.predefinedDespawnTriggers) {
				const triggerMethod = trigger || this.defaultTrigger;
				const despawnTrigger = this.add(triggerMethod(x, y));
				this.despawnTriggers.push(despawnTrigger);
				despawnTrigger.trigger = (a, b) => this.despawnTrigger(a, b);
			}
		}
	}

	private despawnTrigger = (_target: ServerEntity, client: IClient) => {
		if (this.target === client) {
			this.despawn();
		}
	};
	protected onDeath(client: IClient) {
		super.onDeath(client);
		this.resetTriggers();
	}

	despawn() {
		super.despawn();
		this.resetTriggers(true);
	}

	protected removeNPCfromMap() {
		super.removeNPCfromMap();
		for (const trigger of this.despawnTriggers) {
			this.remove(trigger);
		}
		this.despawnTriggers = [] ;

	}

	private handleSpawn(client: IClient) {
		if (client.shadowed)
			return;
		this.removeTriggers();

		let x: number;
		let y: number;

		if (this.spawnableNew.predefinedSpawns && this.spawnableNew.predefinedSpawns.length) {
			this.spawnableNew.predefinedSpawns.sort((a, b) => distance(a, client.pony) > distance(b, client.pony) ? 1 : -1);
			const closest = this.spawnableNew.predefinedSpawns.filter(p => distance(p, client.pony) < 5);
			if (closest.length) {
				const random = sample(closest)!;
				x = random.x;
				y = random.y;
			} else {
				const first = this.spawnableNew.predefinedSpawns[0];
				x = first.x;
				y = first.y;
			}
		} else {
			const s = this.spawnableNew.spawnSafe!;
			x = s?.x || client.pony.x;
			y = s?.y || client.pony.y;
			const a = 5;
			const area = this.areas || [rect(client.pony.x - a, client.pony.y - a, a * 2, a * 2)];
			for (let i = 0; i < this.ATTEMPTS ; i++) {
				const s = randomPoint(sample(area)!);
				if (!isEntityColliding(s.x, s.y, this.serverMap, false)) {
					x = s.x;
					y = s.y;
					break;
				}
			}
		}
		this.spawn(client, x, y);
	}

	protected findNextSuitableTargets(region: ServerRegion) {
		return [...region.clients]
			.sort((a,b) => distance(this.entity!, a.pony) > distance(this.entity!, b.pony) ? 1 : -1)
			.filter(e => !e.isSwitchingMap &&
				!e.dead && (distance(e.pony, this.entity!) < this.MAX_DISTANCE) &&
				 (this.spawnableBoundaries ? this.spawnableBoundaries.some(b => pointInRect(e.pony.x, e.pony.y, b)) : true) &&
				 (this.spawnable.restrictedAreas ? !this.spawnable.restrictedAreas.some(r => pointInRect(e.pony.x, e.pony.y, r)) : true));
	}

	private removeTriggers() {
		while (this.triggers.length) {
			const trigger = this.triggers.pop()!;
			this.remove(trigger);
		}
	}

	private resetTriggers(despawn = false) {
		this.removeTriggers();
		this.setTimeout(() => {
			this.spawnTriggers();
		}, despawn ? this.behaviorNew.despawnRespawnTime || this.behaviorNew.respawnTime : this.behaviorNew.respawnTime);
	}

	activate(getPlayerCount: (serverMap: ServerMap) => number) {
		super.activate(getPlayerCount);
		this.spawnTriggers();
	}

	deactivate() {
		super.deactivate();
		this.removeTriggers();
		for (const trigger of this.despawnTriggers) {
			this.remove(trigger);
		}
		this.despawnTriggers = [];
	}
	private spawnTriggers() {
		if (this.spawnableNew.predefinedTriggersWithSpawns && this.spawnableNew.predefinedTriggersWithSpawns.length) {
			for (const { triggers, spawns } of this.spawnableNew.predefinedTriggersWithSpawns) {
				for (const triggerObj of triggers) {
					const triggerMethod = triggerObj?.trigger || this.defaultTrigger;
					const serverEntity = this.add(triggerMethod(triggerObj.x, triggerObj.y));
					serverEntity.trigger = (_, client) => {
						if	(client.shadowed)
							return;
						const closest = spawns.sort((a, b) => distance(client.pony, a) > distance(client.pony, b) ? 1 : -1)[0];
						this.removeTriggers();
						this.spawn(client, closest.x, closest.y);
					};
					this.triggers.push(serverEntity);
				}
			}
		} else if (this.spawnableNew.predefinedTriggers && this.spawnableNew.predefinedTriggers.length) {
			for (const { x, y, trigger } of this.spawnableNew.predefinedTriggers) {
				const triggerMethod = trigger || this.defaultTrigger;
				const serverEntity = this.add(triggerMethod(x,y));
				serverEntity.trigger = (_, client) => this.handleSpawn(client);
				this.triggers.push(serverEntity);
			}
		} else {
			const h = Math.max(...this.areas!.map(a => a.h));
			const w = Math.max(...this.areas!.map(a => a.w));
			const m = 3;
			const triggerCount = Math.ceil((h / m + w / m) || 1);
			for (let i = 0; i < this.ATTEMPTS && triggerCount > this.triggers.length ; i++) {
				const area = sample(this.areas!)!;
				const { x, y } = randomPoint(area);
				if (!isEntityColliding(x + 0.5, y + 0.5, this.serverMap, false)) {
					const trigger = this.add(this.defaultTrigger(x,y));
					trigger.trigger = (_, client) => this.handleSpawn(client);
					this.triggers.push(trigger);
				}
			}
			if (this.triggers.length === 0) {
				const trigger = this.add(this.defaultTrigger(this.spawnableNew.triggerSafe!.x, this.spawnableNew.triggerSafe!.y));
				trigger.trigger = (_, client) => this.handleSpawn(client);
				this.triggers.push(trigger);
			}
		}
	}
}
