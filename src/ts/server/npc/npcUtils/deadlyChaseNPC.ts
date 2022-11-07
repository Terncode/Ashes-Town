import { last, random, sample } from 'lodash';
import { isEntityColliding } from '../../../common/collision';
import { MAX_HEALTH, MINUTE, PONY_SPEED_SPRINT, PONY_SPEED_TROT, PONY_SPEED_WALK, REGION_SIZE, SECOND } from '../../../common/constants';
import { encodeExpression } from '../../../common/encoders/expressionEncoder';
import * as entities from '../../../common/entities';
import { spawnPole, trigger1x1 } from '../../../common/entities';
import { isFacingRight } from '../../../common/entityUtils';
import { Action, CreateEntityMethod, CreateInventoryItem, CreateMirrorEntity, EntityFlags, Expression, InventoryItem, Point, Rect, WeaponDescription } from '../../../common/interfaces';
import { rect } from '../../../common/rect';
import { /*attachDebugMethod,*/ clamp, distance, distanceXY, point, pushUniq, randomPoint, removeItem, times } from '../../../common/utils';
import { encryptInfo } from '../../characterUtils';
import { AI } from '../../controllers/aiController';
import { fixPosition, moveTowards, sendAction, setEntityName, stopMoving } from '../../entityUtils';
import { dropInventoryItem } from '../../inventoryServerUtils';
import { holdItem } from '../../playerUtils';
import { IClient, KillableServerEntity, NPC, ServerEntity, ServerMap, ServerRegion } from '../../serverInterfaces';
import { timingEnd, timingStart } from '../../timing';
import { World } from '../../world';
import { createNpcHealthHandler } from './npcUtils';
import { PathFinder } from './pathFinder';


export interface DropItem {
	inv: CreateInventoryItem,
	chance: number;
	amount?: number;
}

export interface SpawnableEntity {
	name: string;
	info: string;
	expression?: Expression;
}

export interface Spawnable {
	spawnables: SpawnableEntity[];
	automaticArea?: Rect;
	spawnSafe?: Point;
	triggerSafe?: Point;
	speed: 'trotter' | 'sprinter' | 'walker';
	predefinedTriggers?: (PointWithTrigger)[];
	predefinedSpawns?: (Point)[];
	predefinedDespawnTriggers?: (PointWithTrigger)[];
	predefinedTriggersWithSpawns?: predefinedTriggersWithSpawn[];
	boundary?: Rect;
	defaultTrigger?: CreateEntityMethod;
}

export interface ChaserBehavior {
	dropItems?: DropItem[];
	weapons: WeaponDescription[];
	overrideDamage?: number;
	damageScaleFactor?: number;
	healthScaleFactor?: number;
	additionalDamage?: number;
	overrideHealth?: number;
	onSpawnEntity: CreateEntityMethod;
	onDespawnEntity: CreateMirrorEntity;
	onKillEntity: CreateMirrorEntity;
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


export function createTriggerPoint(x: number, y: number, trigger: CreateEntityMethod) {
	return { x, y, trigger };
}

export class DeadlyChaseNPC implements AI {
	private readonly ATTEMPTS = 250;
	private readonly MAX_DAMAGE = 90;
	private readonly MAX_HEALTH = 1000;
	private readonly MAX_LIFE_TIME = MINUTE * 10;
	private readonly MAX_DISTANCE = REGION_SIZE * 3;
	private readonly UNSTUCK_RANGE = 4;
	private readonly ATTACK_RANGE = 2;
	private readonly MOVE_DISTANCE = 0.8;
	private readonly MOVE_DISTANCE_SLOW = 0.25;
	private readonly ATTEMPTS_TO_FIX_NEXT = 10;
	private readonly WAYPOINT_DISTANCE = 0.6;
	private readonly STUCK_DETECTION = 0.1;
	private readonly UNSTUCK_AT = 10;
	private readonly SPEEDUP_AT = 5;
	private readonly UNSUCCEFULL_PATH_ATTEMPTS = 10;
	private readonly pathFinderRate: number;
	private readonly speed: number;
	private readonly defaultTrigger = trigger1x1;
	private pathFindFailed = 0;
	private _active = false;
	private _running = false;
	private triggers: ServerEntity[] = [];
	private despawnTriggers: ServerEntity[] = [];
	private timeout?: NodeJS.Timeout;
	private entity?: KillableServerEntity;
	private target?: IClient;
	private lastAttack = 0;
	private nextClientAttempt = 0;
	private nextPathTime = 0;
	private waypoints: Point[] = [];
	private lastX = 0;
	private lastY = 0;
	private stuckCounter = 0;
	private area?: Rect;
	private selectedWeapon: WeaponDescription;
	private automaticallyDespawn?: NodeJS.Timeout;
	private generatedDropItems: (() => InventoryItem)[] = [];
	private getPlayerCount: () => number = () => 0;

	constructor(private spawnable: Spawnable, private serverMap: ServerMap, private world: World, private behavior: ChaserBehavior) {
		this.area = spawnable.automaticArea;
		this.selectedWeapon = sample(behavior.weapons)!;
		switch(this.spawnable.speed) {
			case 'sprinter': {
				this.pathFinderRate = 0.25;
				this.speed = PONY_SPEED_SPRINT + 1;
				break;
			}
			case 'trotter': {
				this.pathFinderRate = 0.5;
				this.speed = PONY_SPEED_TROT + 1;
				break;
			}
			case 'walker': {
				this.pathFinderRate = 1;
				this.speed = PONY_SPEED_WALK;
				break;
			}
		}
		if (spawnable.defaultTrigger) {
			this.defaultTrigger = spawnable.defaultTrigger;
		}

		if (behavior.weapons.find((e => !e))) {
			throw new Error('Missing weapon');
		}

		if (!spawnable.automaticArea && (!spawnable.predefinedTriggers?.length || !spawnable.predefinedSpawns?.length) && !spawnable.predefinedTriggersWithSpawns?.length) {
			throw new Error('Missing entity area or predefined spawns');
		}

		if (!spawnable.predefinedTriggers?.length && !spawnable.triggerSafe && !spawnable.predefinedTriggersWithSpawns) {
			throw new Error('Missing triggerSafe, predefined or predefinedTriggersWithSpawn');
		}

		if (!spawnable.predefinedSpawns?.length && !spawnable.spawnSafe && !spawnable.automaticArea && !spawnable.predefinedTriggersWithSpawns) {
			throw new Error('Missing spawn safe, predefinedSpawns, automaticArea or predefinedTriggersWithSpawn');
		}
		if (spawnable.predefinedTriggersWithSpawns) {
			for (const c of spawnable.predefinedTriggersWithSpawns) {
				if (!c.spawns.length && !c.triggers) {
					throw new Error('predefinedTriggersWithSpawn invalid');
				}
			}
		}

		if (behavior.dropItems) {
			if (behavior.dropItems.length === 0) {
				const s = behavior.dropItems[0];
				const fn = () => s.inv(s.amount || 1);
				this.generatedDropItems.push(fn);
			} else {
				for (const { inv, amount, chance } of behavior.dropItems) {
					const fn = () => inv(amount || 1);
					times(chance, () => this.generatedDropItems.push(fn));
				}
				this.generatedDropItems.sort(() => Math.random() > 0.5 ? 1 : -1);
			}
		}

		if (DEVELOPMENT) {
			if (this.spawnable.predefinedSpawns) {
				for (const { x, y } of this.spawnable.predefinedSpawns) {
					const spawn = world.addEntity(spawnPole(x, y), serverMap);
					setEntityName(spawn, `Predefined spawn`);
				}
			}

			if (this.spawnable.boundary) {
				const x =  this.spawnable.boundary.x;
				const y =  this.spawnable.boundary.y;
				const w =  this.spawnable.boundary.x + this.spawnable.boundary.w;
				const h =  this.spawnable.boundary.y + this.spawnable.boundary.h;
				const ets: ServerEntity[] = [];
				for (let i = x; i < w; i += 1) {
					ets.push(world.addEntity(spawnPole(i, y), serverMap));
				}
				for (let i = y; i < h; i += 1) {
					ets.push(world.addEntity(spawnPole(x, i), serverMap));
				}
				for (let i = x; i < w; i += 1) {
					ets.push(world.addEntity(spawnPole(i, h), serverMap));
				}
				for (let i = y; i < h; i += 1) {
					ets.push(world.addEntity(spawnPole(w, i), serverMap));
				}
				ets.forEach(e => setEntityName(e, `Entity boundary`));
			}
			if (this.area) {
				[
					world.addEntity(spawnPole(this.area!.x, this.area!.y), serverMap),
					world.addEntity(spawnPole(this.area!.x + this.area!.w, this.area!.y), serverMap),
					world.addEntity(spawnPole(this.area!.x, this.area!.y + this.area!.h), serverMap),
					world.addEntity(spawnPole(this.area!.x + this.area!.w, this.area!.y + this.area!.h), serverMap),
				].forEach(e => setEntityName(e, `Entity spawn anchor`));
			}
		}
		//attachDebugMethod('chaser', this);
	}

	private add(entity: ServerEntity) {
		return this.world.addEntity(entity, this.serverMap);
	}

	private remove(entity: ServerEntity) {
		return this.world.removeEntity(entity, this.serverMap);
	}

	private addNPCtoMap(npc: ServerEntity) {
		this.removeNPCfromMap();
		this._running = true;
		this.nextClientAttempt = 0;
		this.stuckCounter = 0;
		this.pathFindFailed = 0;
		let maxHealth = this.behavior.overrideHealth || MAX_HEALTH;
		if (this.behavior.healthScaleFactor) {
			const clientsOnMap = this.getPlayerCount();
			const newMaxHealth = Math.floor(clientsOnMap * this.behavior.healthScaleFactor + maxHealth);
			maxHealth = clamp(Math.round(newMaxHealth), 0, this.MAX_HEALTH);
		}

		const killable = createNpcHealthHandler(npc, this.onHurt, this.onDeath, maxHealth);
		this.entity = killable;
		pushUniq(this.serverMap.killable, killable);
		this.add(killable);
		if (this.spawnable.predefinedDespawnTriggers) {
			for (const { x, y, trigger} of this.spawnable.predefinedDespawnTriggers) {
				const triggerMethod = trigger || this.defaultTrigger;
				const despawnTrigger = this.add(triggerMethod(x, y));
				this.despawnTriggers.push(despawnTrigger);
				despawnTrigger.trigger = this.despawnTrigger;
			}
		}
		this.automaticallyDespawn = setTimeout(this.despawn, this.MAX_LIFE_TIME);
	}

	private removeNPCfromMap() {
		this._running = false;
		this.clearAutomaticallyDespawnTimeout();
		if (this.entity) {
			this.remove(this.entity);
			removeItem(this.serverMap.killable, this.entity);
			this.entity = undefined;
		}
		for (const trigger of this.despawnTriggers) {
			this.remove(trigger);
		}
		this.despawnTriggers = [] ;

		this.target = undefined;
		this.waypoints = [];
	}

	private clearAutomaticallyDespawnTimeout() {
		if (this.automaticallyDespawn) {
			clearTimeout(this.automaticallyDespawn);
			this.automaticallyDespawn = undefined;
		}
	}

	private despawnTrigger = (_target: ServerEntity, client: IClient) => {
		if (this.target === client) {
			this.despawn();
		}
	};


	private onHurt = (client?: IClient) => {
		if (client && this.entity) {
			if (!this.target) {
				this.target = client;
			} else if (this.target !== client) {
				const isCloser = distance(this.entity, this.target.pony) > distance(this.entity, client.pony);
				if (isCloser) {
					this.target = client;
				}
			}
		}
	}

	private onDeath = (client?: IClient) => {
		if (this.entity) {
			const right = isFacingRight(this.entity);
			const kEntity = right ? this.behavior.onKillEntity.mirrored : this.behavior.onKillEntity;
			const deSpawnEntity = this.add(kEntity(this.entity.x, this.entity.y));
			setTimeout(() => {
				this.remove(deSpawnEntity);
			}, SECOND);

			if (client && this.generatedDropItems.length) { // Will not drop if entity wasn't killed by player (ex landmine)
				const dropItem = sample(this.generatedDropItems)!;
				if (dropItem) {
					dropInventoryItem(dropItem(), this.entity.x, this.entity.y, this.world, this.serverMap);
				}
			}
		}
		this.reset();
	}

	private spawnTriggers() {
		if (this.spawnable.predefinedTriggersWithSpawns && this.spawnable.predefinedTriggersWithSpawns.length) {
			for (const { triggers, spawns } of this.spawnable.predefinedTriggersWithSpawns) {
				for (const triggerObj of triggers) {
					const triggerMethod = triggerObj?.trigger || this.defaultTrigger;
					const serverEntity = this.add(triggerMethod(triggerObj.x, triggerObj.y));
					serverEntity.trigger = (_, client) => {
						if	(client.shadowed)
							return;
						const closest = spawns.sort((a, b) => distance(client.pony, a) > distance(client.pony, b) ? 1 : -1)[0];
						this.removeTriggers();
						this.actualSpawn(client, closest.x, closest.y);
					};
					this.triggers.push(serverEntity);
				}
			}
		} else if (this.spawnable.predefinedTriggers && this.spawnable.predefinedTriggers.length) {
			for (const { x, y, trigger } of this.spawnable.predefinedTriggers) {
				const triggerMethod = trigger || this.defaultTrigger;
				const serverEntity = this.add(triggerMethod(x,y));
				serverEntity.trigger = this.spawn;
				this.triggers.push(serverEntity);
			}
		} else {
			const m = 3;
			const triggerCount = Math.ceil((this.area!.h / m + this.area!.h / m) || 1);
			for (let i = 0; i < this.ATTEMPTS && triggerCount > this.triggers.length ; i++) {
				const { x, y } = randomPoint(this.area!);
				if (!isEntityColliding(x + 0.5, y + 0.5, this.serverMap, false)) {
					const trigger = this.add(this.defaultTrigger(x,y));
					trigger.trigger = this.spawn;
					this.triggers.push(trigger);
				}
			}
			if (this.triggers.length === 0) {
				const trigger = this.add(this.defaultTrigger(this.spawnable.triggerSafe!.x, this.spawnable.triggerSafe!.y));
				trigger.trigger = this.spawn;
				this.triggers.push(trigger);
			}
		}
	}

	private clearTimeout = () => {
		if (this.timeout) {
			clearTimeout(this.timeout);
		}
	}

	private setTimeout(fn: () => void, time: number) {
		this.clearTimeout();
		this.timeout = setTimeout(fn, time);
	}

	private spawn = (_target: ServerEntity, client: IClient) => {
		if	(client.shadowed)
			return;
		this.removeTriggers();
		this.selectedWeapon = sample(this.behavior.weapons)!;
		let x: number;
		let y: number;

		if (this.spawnable.predefinedSpawns && this.spawnable.predefinedSpawns.length) {
			this.spawnable.predefinedSpawns.sort((a, b) => distance(a, client.pony) > distance(b, client.pony) ? 1 : -1);
			const closest = this.spawnable.predefinedSpawns.filter(p => distance(p, client.pony) < 5);
			if (closest.length) {
				const random = sample(closest)!;
				x = random.x;
				y = random.y;
			} else {
				const first = this.spawnable.predefinedSpawns[0];
				x = first.x;
				y = first.y;
			}
		} else {
			const s = this.spawnable.spawnSafe!;
			x = s?.x || client.pony.x;
			y = s?.y || client.pony.y;
			const a = 5;
			const area = this.area || rect(client.pony.x - a, client.pony.y - a, a * 2, a * 2);
			for (let i = 0; i < this.ATTEMPTS ; i++) {
				const s = randomPoint(area);
				if(!isEntityColliding(s.x, s.y, this.serverMap, false)) {
					x = s.x;
					y = s.y;
					break;
				}
			}
		}
		this.actualSpawn(client, x, y);
	}
	private actualSpawn(client: IClient, x: number, y: number) {
		const START_TIME = SECOND;
		const { name, info, expression } = sample(this.spawnable.spawnables)!;

		const spawnEntity = this.add(this.behavior.onSpawnEntity(x, y));
		const entity = entities.pony(x, y) as NPC;
		entity.flags |= EntityFlags.NPC;
		entity.encryptedInfoSafe = encryptInfo(info);
		entity.options = { npc: true, hold: this.selectedWeapon.type};
		if (expression) {
			entity.options.expr = encodeExpression(expression);
		}
		setEntityName(entity, name);
		holdItem(entity, this.selectedWeapon.type);
		setTimeout(() => this.remove(spawnEntity), START_TIME * 0.5);

		this.setTimeout(() => {
			this.addNPCtoMap(entity);
			this.lastX = entity.x;
			this.lastY = entity.y;
			this.target = client;
		}, START_TIME * 0.5);
	}

	private validateTarget(now: number) {
		if (this.target && this.entity) {
			if (this.target.offline || this.target.map !== this.serverMap || this.target.isSwitchingMap || this.target.dead) {
				this.target = undefined;
				this.waypoints = [];
				stopMoving(this.entity, now);
				return;
			}
			if (this.entity) {
				const dist = distance(this.target.pony, this.entity);
				if (dist > this.MAX_DISTANCE) {
					this.target = undefined;
					stopMoving(this.entity, now);
					this.waypoints = [];
				}
			}
		}
	}

	private hurtPlayer(client: IClient, damage: number) {
		if (damage) {
			const health = client.health.current;
			client.health.set(Math.round(health - damage));
		}
	}

	private attack(now: number) {
		if (((now - this.lastAttack) * 1000) > this.selectedWeapon.specifications.fireRate && this.entity && this.entity.region) {
			this.lastAttack = now;
			let damage = this.behavior.overrideDamage || (this.selectedWeapon.specifications.damage + (this.behavior.additionalDamage || 0)) || this.selectedWeapon.specifications.damage;
			if (this.behavior.damageScaleFactor) {
				const clientsOnMap = this.getPlayerCount();
				const newDamage = Math.floor(clientsOnMap * this.behavior.damageScaleFactor + damage);
				damage = clamp(Math.round(newDamage), 0, this.MAX_DAMAGE);
			}
			const actualDamage = random(damage * 0.75, damage || 1);
			for (const c of this.entity.region.clients) {
				const dist = distance(c.pony, this.entity);
				sendAction(this.entity, Action.MeleeAttack);
				if (dist < this.ATTACK_RANGE) {
					if (c.shadowed) { // Let's instantly kill shadow players
						this.hurtPlayer(c, c.health.current);
					} else {
						const damage = Math.ceil((1 - (dist / this.ATTACK_RANGE)) * actualDamage);
						this.hurtPlayer(c, damage);
					}
				}
			}
		}
	}

	private removeTriggers() {
		while(this.triggers.length) {
			const trigger = this.triggers.pop()!;
			this.remove(trigger);
		}
	}

	private hurtPlayerIfInRange(now: number) {
		if(this.target && this.entity) {
			const dist = distance(this.target.pony, this.entity);
			if (dist < this.ATTACK_RANGE) {
				this.attack(now);
			}
		}
	}
	private findNextSuitableTarget(region: ServerRegion) {
		return [...region.clients]
			.sort((a,b) => distance(this.entity!, a.pony) > distance(this.entity!, b.pony) ? 1 : -1)
			.filter(e => !e.isSwitchingMap && !e.dead && (distance(e.pony, this.entity!) < this.MAX_DISTANCE) && (this.spawnable.boundary ? this.isInbounds(e.pony, this.spawnable.boundary) : true));
	}

	private findNextIfNeeded(random = false) {
		if (!this.target && this.entity && this.entity.region || this.spawnable.boundary && this.target && this.entity && this.entity.region && !this.isInbounds(this.target.pony, this.spawnable.boundary)) {

			const inRange = this.findNextSuitableTarget(this.entity.region);
			const closest = random ? sample(inRange) : inRange[0];
			if (closest) {
				this.target = closest;
				this.nextClientAttempt = 0;
			} else {
				this.nextClientAttempt++;
			}
		} else {
			this.nextClientAttempt = 0;
		}
	}
	reset(despawn = false) {
		this.removeTriggers();
		this.removeNPCfromMap();
		this.target = undefined;
		this.nextClientAttempt = 0;
		this.stuckCounter = 0;
		this.pathFindFailed = 0;
		this.clearTimeout();
		this.setTimeout(() => {
			this.spawnTriggers();
		}, despawn ? this.behavior.despawnRespawnTime || this.behavior.respawnTime : this.behavior.respawnTime);
	}

	private despawnIfNeeded(): boolean {
		if (this.nextClientAttempt > this.ATTEMPTS_TO_FIX_NEXT || this.stuckCounter > this.UNSTUCK_AT || this.pathFindFailed > this.UNSUCCEFULL_PATH_ATTEMPTS) {
			this.despawn();
			return true;
		}
		return false;
	}

	private despawn = () => {
		if (this.entity) {
			const right = isFacingRight(this.entity);
			const despawnEnt = right ? this.behavior.onDespawnEntity.mirrored : this.behavior.onDespawnEntity;
			const deSpawnEntity = this.add(despawnEnt(this.entity.x, this.entity.y));
			setTimeout(() => {
				this.remove(deSpawnEntity);
			}, SECOND);
		}
		this.reset(true);
	}

	private slowlyApproach(now: number) {
		if (!this.entity || !this.target)
			return;
		const dist = distance(this.target.pony, this.entity);
		if (dist < this.MOVE_DISTANCE) {
			this.stuckCounter = 0;
			if (dist > this.MOVE_DISTANCE_SLOW) {
				moveTowards(this.entity, this.target.pony.x, this.target.pony.y, PONY_SPEED_WALK, now);
				return true;
			} else {
				stopMoving(this.entity, now);
				return true;
			}
		}
		return false;
	}

	private isInbounds(point: Point, rect: Rect) {
		const x = rect.x;
		const y = rect.y;
		const w = x + rect.w;
		const h = y + rect.h;

		if (point.x < x || point.y < y || point.x > w || point.y > h) {
			return false;
		}
		return true;
	}

	private checkBoundary(now: number): boolean {

		if (this.spawnable.boundary && this.entity && !this.isInbounds(this.entity, this.spawnable.boundary)) {
			stopMoving(this.entity, now);
			this.stuckCounter++;
			this.waypoints = [];
			this.target = undefined;
			return true;
		}
		return false;
	}

	private followWayPoints(now: number) {
		if (!this.entity || !this.target)
			return;

		if (this.slowlyApproach(now))
			return;
		const dist = distance(this.target.pony, this.entity);
		if (this.waypoints.length) {
			for (let i = 0; i < this.waypoints.length; i++) {
				const waypoint = this.waypoints[i];
				const dist = distance(this.entity, waypoint);
				if (dist < this.WAYPOINT_DISTANCE) {
					this.waypoints.splice(i, this.waypoints.length - i);
					if (this.waypoints.length === 0) {
						this.slowlyApproach(now);
					}
					break;
				}
			}
			if (this.waypoints.length) {
				const waypoint = last(this.waypoints)!;
				const speed = dist > this.SPEEDUP_AT ? this.speed * 1.5 : this.speed;
				moveTowards(this.entity, waypoint.x, waypoint.y, speed, now);
				if (distanceXY(this.lastX, this.lastY, this.entity.x, this.entity.y) < this.STUCK_DETECTION) {
					this.stuckCounter++;
				} else {
					this.stuckCounter = 0;
				}
				if (this.stuckCounter > this.UNSTUCK_AT) {
					fixPosition(this.entity, this.serverMap, waypoint.x, waypoint.y, false); // 🤫 waypoint skip
					this.stuckCounter = 0;
				}
			}
		} else {
			if (dist > this.UNSTUCK_RANGE) {
				if (distanceXY(this.lastX, this.lastY, this.entity.x, this.entity.y) < this.STUCK_DETECTION) {
					this.stuckCounter++;
				} else {
					this.stuckCounter = 0;
				}
				if (this.stuckCounter > this.UNSTUCK_AT) {
					const points: Point[] = [];
					const a = 1;
					for (let x = this.entity.x - a; x < this.entity.x + a; x += a) {
						for (let y = this.entity.y - a; y < this.entity.y + a; y += a) {
							if (x !== this.entity.x && y !== this.entity.y) {
								points.push(point(x, y));
							}
						}
					}
					points.sort(() => Math.random() > 0.5 ? 1 : -1);
					for (const { x, y } of points) {
						if (!isEntityColliding(x, y, this.serverMap, false)){
							fixPosition(this.entity, this.serverMap, x, y, false);
							this.stuckCounter = 0;
							return;
						}
					}
				}
			} else {
				this.slowlyApproach(now);
			}
		}
	}

	private walk(delta: number, now: number) {
		this.nextPathTime += delta;
		if (this.nextPathTime > this.pathFinderRate) {
			this.nextPathTime -= this.pathFinderRate;
			if (this.target && this.entity) {
				const dist = distance(this.target.pony, this.entity);
				if (dist > this.MOVE_DISTANCE) {
					const pathFinder = new PathFinder(this.serverMap, this.entity, this.target.pony);
					pathFinder.find();
					const waypoints = pathFinder.unsuccessful ? [] : pathFinder.trace();

					if (waypoints.length) {
						this.pathFindFailed = 0;
						const path = pathFinder.trace();
						this.waypoints = path;
						if (DEVELOPMENT) {
							this.entity.wayPoints = path;
						}
					} else {
						this.pathFindFailed++;
						this.waypoints = [];
						moveTowards(this.entity, this.target.pony.x, this.target.pony.y, dist < this.MOVE_DISTANCE ? PONY_SPEED_WALK : this.speed, now);
						this.target = undefined;
						this.findNextIfNeeded(true);
						return;
					}
				}
			}
		}
		this.followWayPoints(now);
	}

	tick(delta: number, now: number) {
		timingStart('DeadlyChaseNPC.tick()');
		if (!this.entity || this.despawnIfNeeded())
			return;

		this.validateTarget(now);
		if (this.checkBoundary(now)) {
			timingEnd();
			return;
		}
		this.findNextIfNeeded();
		this.hurtPlayerIfInRange(now);
		this.walk(delta, now);

		this.lastX = this.entity.x;
		this.lastY = this.entity.y;
		timingEnd();
	}

	activate(getPlayerCount: (serverMap: ServerMap) => number) {
		this.getPlayerCount = () => getPlayerCount(this.serverMap);
		this.deactivate();
		this._active = true;
		this.spawnTriggers();
	}

	deactivate() {
		this.removeTriggers();
		for (const trigger of this.despawnTriggers) {
			this.remove(trigger);
		}
		this.despawnTriggers = [];
		this.removeNPCfromMap();
		this.clearTimeout();
		this._active = false;
	}
	get running() {
		return this._running;
	}

	get active() {
		return this._active;
	}

}
