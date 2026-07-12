import { isEntityColliding } from '../../../common/collision';
import { HOUR, MAX_HEALTH, MAX_HITS, MINUTE, PATH_FINDER_NODES_STEP, PONY_SPEED_SPRINT, PONY_SPEED_TROT, PONY_SPEED_WALK, PONY_TYPE, REGION_SIZE, SECOND, SERVER_FPS } from '../../../common/constants';
import { encodeExpression } from '../../../common/encoders/expressionEncoder';
import * as entities from '../../../common/entities';
import { getHitboxBoundsWorldCords, isFacingRight } from '../../../common/entities/entityUtils';
import { Action, CreateEntityMethod, CreateInventoryItem, EntityFlags, EntityState, Expression, InventoryItem, Point, PonyOptions, Rect, WeaponDescription, WeaponDescriptionBase, WeaponHitbox } from '../../../common/interfaces/interfaces';
import { getCollisionScore, getRegionGlobal, isCollidingPathFinder } from '../../../common/region';
import { /*attachDebugMethod,*/ clamp, distance, distanceXY, last, point,  pointInOrEdgeRect, random, randomPoint, sample, setFlag, shuffle, times } from '../../../common/utils';
import { holdWeapons } from '../../../common/weapons';
import { encryptInfo } from '../../characterUtils';
import { AI } from '../../controllers/aiController';
import { createRandomDialogue, createSpeechDialogue, DialogHandler, RandomDialogueOptions, SpeechDialogOptions } from '../../dialogues';
import { findEntitiesAt, fixPosition, moveTowards, sendAction, setEntityName, stopMoving, updateEntityState } from '../../entityUtils';
import { dropInventoryItem } from '../../inventoryServerUtils';
import { holdItem } from '../../playerUtils';
import { IClient, KillableServerEntity, NPC, ServerEntity, ServerMap, ServerRegion } from '../../serverInterfaces';
import { moveEntity } from '../../serverMap';
import { timingEnd, timingStart } from '../../timing';
import { World } from '../../world';
import { createNpcHealthHandler } from './npcUtils';
import { PathFinder } from './pathFinder';
import { isMeleeWeapon } from '../../../common/weapons';
import { lKilledByNpc } from '../../localization/langMisc';
import { rect } from '../../../common/rect';


interface SpeechDialog {
	speech?: Omit<SpeechDialogOptions, 'entity'>;
}

interface Dialog {
	dialogue?: Omit<RandomDialogueOptions, 'entity'>;
}

export interface DropItem {
	inv: CreateInventoryItem,
	chance: number;
	amount?: number;
}

export interface SpawnableEntity {
	name: string;
	info: string;
	expression?: Expression;
	options?: PonyOptions,
	dialog?: SpeechDialog & Dialog;
}

export interface Spawnable {
	speed: 'trotter' | 'sprinter' | 'walker' | 'trotsprinter' | 'walktrotter';
	doNotDespawn?: boolean ;
	spawnables: SpawnableEntity[];
	boundary?: Rect | Rect[];
	restrictedAreas?: Rect[];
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
	onDespawnEntity: CreateEntityMethod;
	onKillEntity: CreateEntityMethod;
	killableConfig?: {
		hitboxRadius?: number;
		landmineImmunity?: boolean
	}
}
export class DeadlyChaseNPCCore implements AI {
	protected readonly MAX_DISTANCE = REGION_SIZE * 3;
	private readonly MAX_DAMAGE = 90;
	private readonly MAX_HEALTH = 0xFFFF;
	private readonly MAX_LIFE_TIME = MINUTE * 10;
	private readonly UNSTUCK_RANGE = 4;
	private readonly MOVE_DISTANCE = 0.8;
	private readonly ATTEMPTS_TO_FIX_NEXT = 10;
	private readonly STUCK_DETECTION = PONY_SPEED_WALK / SERVER_FPS / 2;
	private readonly UNSTUCK_AT = 10;
	private readonly LOSE_TARGET = 10;
	private readonly SPEEDUP_AT = 5;
	private readonly WAIT_TIME = 5;
	private readonly UNSUCCEFULL_PATH_ATTEMPTS = 10;
	private readonly pathFinderRate: number;
	private readonly speed: number;
	private attackRangeY = PATH_FINDER_NODES_STEP;
	private attackRangeX = 1;
	private waypointDistance = PATH_FINDER_NODES_STEP * 1.25;
	protected generatedDropItems: (() => InventoryItem)[] = [];
	protected entity?: KillableServerEntity;
	protected pointOfInterested?: Point;
	protected _target?: IClient;
	protected boundaries?: Rect[];
	private pathFindFailed = 0;
	private _active = false;
	private _running = false;
	private timeout?: NodeJS.Timeout;
	private lastAttack = 0;
	private nextClientAttempt = 0;
	private nextPathTime = 0;
	private waypoints: Point[] = [];
	private lastX = 0;
	private lastY = 0;
	private stuckCounter = 0;
	private loseTarget = 0;
	private wait = 0;
	private selectedWeapon: WeaponDescription;
	private automaticallyDespawn?: NodeJS.Timeout;
	private getPlayerCount: () => number = () => 0;
	private dialogHandler?: DialogHandler;
	private suspended = false;

	constructor(protected spawnable: Spawnable, protected serverMap: ServerMap, protected world: World, protected behavior: ChaserBehavior) {
		if (spawnable.boundary) {
			this.boundaries = Array.isArray(spawnable.boundary) ? spawnable.boundary : [spawnable.boundary];
		}
		this.selectedWeapon = sample(behavior.weapons)!;

		switch (this.spawnable.speed) {
			case 'sprinter': {
				this.pathFinderRate = 0.25;
				this.speed = 6; //PONY_SPEED_SPRINT;
				break;
			}
			case 'trotsprinter': {
				this.pathFinderRate = 0.375;
				this.speed = 4.875; //trot = 4, sprint = 6
				break;
			}
			case 'trotter': {
				this.pathFinderRate = 0.5;
				this.speed = PONY_SPEED_TROT;
				break;
			}
			case 'walktrotter': {
				this.pathFinderRate = 0.75;
				this.speed = 2.875; //walk = 1.75, trot = 4
				break;
			}
			case 'walker': {
				this.pathFinderRate = 1;
				this.speed = PONY_SPEED_WALK;
				break;
			}
		}

		if (behavior.weapons.find((e => !e))) {
			throw new Error('Missing weapon');
		}

		this.setTimeout(() => {
			if (this.spawnable.boundary) {
				const arr = Array.isArray(this.spawnable.boundary) ? this.spawnable.boundary : [this.spawnable.boundary];
				for (let i = 0; i < 512; i++) {
					const {x, y} = randomPoint(sample(arr)!);
					if (isCollidingPathFinder(x, y, this.serverMap, false) || !this.checkIfInBoundary(x, y)) {
						this.world.addEntity(entities.devPoleBlue(x,y), this.serverMap);
					}
				}
			}
		}, SECOND * 10);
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
				shuffle(this.generatedDropItems);
			}
		}

	}

	protected add(entity: ServerEntity) {
		return this.world.addEntity(entity, this.serverMap);
	}

	protected remove(entity: ServerEntity) {
		return this.world.removeEntity(entity, this.serverMap);
	}

	protected addNPCtoMap(npc: NPC) {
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

		const killable = createNpcHealthHandler(npc, (damage, client) => this.onHurt(damage, client), (client) => this.onDeath(client), maxHealth);
		this.entity = killable;
		if (this.behavior.killableConfig) {
			this.entity.hitboxRadius = this.behavior.killableConfig.hitboxRadius;
			this.entity.landmineImmunity = this.behavior.killableConfig.landmineImmunity;
		}

		this.add(killable);
		if (this.spawnable.doNotDespawn) {
			this.automaticallyDespawn = setTimeout(() => this.despawn(), HOUR);
		} else {
			this.automaticallyDespawn = setTimeout(() => this.despawn(), this.MAX_LIFE_TIME);

		}
	}

	protected removeNPCfromMap() {
		this._running = false;
		this.clearAutomaticallyDespawnTimeout();
		if (this.entity) {
			this.remove(this.entity);
			this.entity = undefined;
			this.dialogHandler = undefined;
		}
		this.target = undefined;
		this.waypoints = [];
	}

	private clearAutomaticallyDespawnTimeout() {
		if (this.automaticallyDespawn) {
			clearTimeout(this.automaticallyDespawn);
			this.automaticallyDespawn = undefined;
		}
	}

	protected onHurt(_damage: number, client?: IClient) {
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

	protected onDeath(client?: IClient) {
		if (this.entity) {
			const right = isFacingRight(this.entity);
			const deSpawnEntity = this.add(this.behavior.onKillEntity(this.entity.x, this.entity.y, { flipped: right }));
			setTimeout(() => {
				this.remove(deSpawnEntity);
			}, SECOND);

			this.dropItemsOnDeath(this.entity.x, this.entity.y, client);
		}
		this.reset();
	}
	protected dropItemsOnDeath(x: number, y: number, client?: IClient) {
		if (client && this.generatedDropItems.length) { // Will not drop if entity wasn't killed by player (ex landmine)
			const dropItem = sample(this.generatedDropItems)!;
			if (dropItem) {
				dropInventoryItem(dropItem(), x, y, this.world, this.serverMap);
			}
		}
	}

	private clearTimeout() {
		if (this.timeout) {
			clearTimeout(this.timeout);
		}
	}

	protected setTimeout(fn: () => void, time: number) {
		this.clearTimeout();
		this.timeout = setTimeout(fn, time);
	}

	handleAutoSpawn(x: number, y: number, force = false, ignoreCollision = false): boolean {
		if (!ignoreCollision && isEntityColliding(x, y, this.serverMap, false)) {
			return false;
		}
		const region = getRegionGlobal(this.serverMap, x, y);
		const targets = [...region.subClients]
			.sort((a,b) => distanceXY(x, y, a.pony.x, a.pony.y) > distanceXY(x, y, b.pony.x, b.pony.y) ? 1 : -1)
			.filter(e => !e.isSwitchingMap && !e.dead && (distanceXY(e.pony.x, e.pony.y, x, y) < this.MAX_DISTANCE) && (this.boundaries ? this.boundaries.some(b => pointInOrEdgeRect(e.pony.x, e.pony.y, b)) : true));
		if (force || (targets && targets[0])) {
			this.spawn(targets[0], x, y);
			return true;
		}
		return false;
	}

	spawn(target: IClient, x: number, y: number) {
		const START_TIME = SECOND;
		const { name, info, expression, dialog , options = {} } = sample(this.spawnable.spawnables)!;

		this.selectedWeapon = sample(this.behavior.weapons)!;
		const box = getHitboxBoundsWorldCords(x, y, 0, this.selectedWeapon.entityType);
		if (box) {
			this.attackRangeX = box.hitbox.w * 0.15;
			this.attackRangeY = box.hitbox.h * 0.15;
		} else {
			this.attackRangeX = 1;
			this.attackRangeY = 1;
		}

		const spawnEntity = this.add(this.behavior.onSpawnEntity(x, y));
		const entity = entities.pony(x, y) as NPC;
		entity.flags |= EntityFlags.NPC;
		entity.encryptedInfoSafe = encryptInfo(info);

		entity.options = { npc: true, hold: this.selectedWeapon.entityType, ...options};
		if (expression) {
			entity.options.expr = encodeExpression(expression);
		}
		setEntityName(entity, name);
		holdItem(entity, this.selectedWeapon.entityType);
		setTimeout(() => this.remove(spawnEntity), START_TIME * 0.5);
		if (dialog) {
			if (dialog.speech) {
				this.dialogHandler = createSpeechDialogue({
					...dialog.speech,
					entity,
				});
			} else if (dialog.dialogue) {
				this.dialogHandler = createRandomDialogue({
					...dialog.dialogue,
					entity,
				});
			}
		}

		this.setTimeout(() => {
			this.addNPCtoMap(entity);
			this.lastX = entity.x;
			this.lastY = entity.y;
			this.target = target;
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

	private getWeaponCords(useWeaponBounds: boolean, weapon: WeaponDescriptionBase<any>): WeaponHitbox | undefined {
		if (useWeaponBounds && this.entity) {
			return getHitboxBoundsWorldCords(this.entity.x, this.entity.y, this.entity.state, weapon.entityType);
		} else {
			const anchorEntity = this.target?.pony || this.entity!;
			return {
				anchor: point(anchorEntity.x, anchorEntity.y),
				hitbox: rect(anchorEntity.x - 1, anchorEntity.y - 1, 2, 2)
			};
		}
	}

	private attack(now: number, useWeaponBounds = true) {
		if (((now - this.lastAttack) * 1000) > this.selectedWeapon.specifications.rate && this.entity && this.entity.region) {
			this.lastAttack = now;

			if (this.entity.options && this.entity.options.hold) {
				const weapon = holdWeapons.get(this.entity.options.hold);
				if (weapon) {
					if (isMeleeWeapon(weapon)) {
						const bounds = this.getWeaponCords(useWeaponBounds, weapon);
						if (bounds) {
							//const hit = pointInXYWH(this.entity.x, this.entity.y, bounds[0].x, bounds[0].y, bounds[0].w, bounds[0].h);
							let extraDamage = 0;
							if (this.behavior.damageScaleFactor) {
								extraDamage = this.getPlayerCount() * this.behavior.damageScaleFactor;
							}
							const lookup = rect(
								bounds.hitbox.x - bounds.anchor.x,
								bounds.hitbox.y - bounds.anchor.y,
								bounds.hitbox.w,
								bounds.hitbox.h
							);

							const generator = findEntitiesAt(this.serverMap, bounds.anchor.x, bounds.anchor.y, lookup, true);

							let victims: [KillableServerEntity, number][] = [];
							if (victims.length > MAX_HITS) {
								shuffle(victims);
								victims.length = MAX_HITS;
							}

							while (true) {
								const victim = generator.next().value;
								if (!victim)
									break;

								if (victim.type === PONY_TYPE && victim.client && !victim.client.dead && pointInOrEdgeRect(victim.x, victim.y, bounds.hitbox)) {
									const dist = distance(victim, bounds.anchor);
									const maxDist = Math.max(bounds.hitbox.w, bounds.hitbox.h);
									const totalDamage = 1 - dist / maxDist; //clamp(dist / maxDist, 0.25, 1);
									const maxDamage = weapon.specifications.damage * totalDamage ;
									const damage = clamp(Math.floor(random(maxDamage * 0.9, maxDamage || 1) + extraDamage), 0, this.MAX_DAMAGE);
									if (damage > 0) {
										victims.push([victim, damage]);
									}
								}
							}
							for (const [killabed, damage] of victims) {
								if (killabed.client?.shadowed) {
									killabed.health.damage(killabed.health.current, lKilledByNpc);
								} else {
									const actualDamage = clamp(damage, 1, damage / victims.length);
									killabed.health.damage(actualDamage, lKilledByNpc);

								}
							}
							sendAction(this.entity, Action.MeleeAttack);
						}
					}
				}
			}
		}
	}

	private hurtPlayerIfInRange(now: number) {
		if (this.target && this.entity && this.movePoint()) {
			const mvPoint = this.movePoint();
			if (mvPoint) {
				const distX = Math.abs(mvPoint.x - this.entity.x);
				const distY = Math.abs(mvPoint.y - this.entity.y);

				if ('region' in mvPoint){
					const mn = Math.min(this.attackRangeY) * 2;
					if (distX < mn || distY < mn) {
						const right = isFacingRight(this.entity);
						if (right && this.entity.x > this.target.pony.x) {
							updateEntityState(this.entity, setFlag(this.entity.state, EntityState.FacingRight, false));
						} else if (!right && this.entity.x < this.target.pony.x) {
							updateEntityState(this.entity, setFlag(this.entity.state, EntityState.FacingRight, true));
						}
						stopMoving(this.entity, now);
						this.attack(now, false);
					}
				} else {
					if (distX < this.attackRangeX * 2 && distY < this.attackRangeY * 2) {
						const right = isFacingRight(this.entity);
						if (right && this.entity.x > this.target.pony.x) {
							updateEntityState(this.entity, setFlag(this.entity.state, EntityState.FacingRight, false));
						} else if (!right && this.entity.x < this.target.pony.x) {
							updateEntityState(this.entity, setFlag(this.entity.state, EntityState.FacingRight, true));
						}
						stopMoving(this.entity, now);
						this.attack(now, true);
					}
				}
			}
		}
	}
	protected findNextSuitableTargets(region: ServerRegion) {
		return [...region.subClients]
			.sort((a,b) => distance(this.entity!, a.pony) > distance(this.entity!, b.pony) ? 1 : -1)
			.filter(e => !e.isSwitchingMap && !e.dead && (distance(e.pony, this.entity!) < this.MAX_DISTANCE) && this.isInValidArea(e.pony.x, e.pony.y));
	}

	protected isInValidAreaInvert = (x: number, y: number) => !this.isInValidArea(x, y);
	protected isInValidArea = (x: number, y: number) => {
		return (this.boundaries ? this.boundaries.some(b => pointInOrEdgeRect(x, y, b)) : true) &&
		(this.spawnable.restrictedAreas ? !this.spawnable.restrictedAreas.some(r => pointInOrEdgeRect(x, y, r)) : true);
	};

	private findNextIfNeeded(now: number, random = false) {
		this.loseTarget--;
		if (!this.target && this.loseTarget <= 0 && this.entity && this.entity.region || this.boundaries && this.target && this.entity && this.entity.region && !this.boundaries.some(b => pointInOrEdgeRect(this.target!.pony.x, this.target!.pony.y, b))) {
			const inRange = this.findNextSuitableTargets(this.entity.region);
			const closest = random ? sample(inRange) : inRange[0];
			if (closest) {
				this.target = closest;
				this.nextClientAttempt = 0;
			} else {
				this.nextPointOfInterest(now);
				this.nextClientAttempt++;
			}
		} else {
			this.nextClientAttempt = 0;
		}
	}
	nextPointOfInterest(now: number) {
		if (this.spawnable.doNotDespawn && this.entity) {
			if (!this.pointOfInterested) {
				if (this.boundaries) {
					for (let i = 0; i < 10; i++) {
						const b = sample(this.boundaries)!;
						const w = b.w / 4;
						const h = b.h / 4;
						const point = randomPoint(rect(b.x + w, b.y + h, b.w / 2, b.h / 2));
						let ok = true;
						leg:
						for (let y = point.y - PATH_FINDER_NODES_STEP; y < 3; y += PATH_FINDER_NODES_STEP) {
							for (let x = point.x - PATH_FINDER_NODES_STEP; x < 3; x += PATH_FINDER_NODES_STEP) {
								if (isCollidingPathFinder(x, y, this.serverMap, false) || !this.checkIfInBoundary(x, y)) {
									ok = false;
									break leg;
								}
							}
						}
						if (ok) {
							this.pointOfInterested = point;
							this.wait = 0;
							this.loseTarget = this.LOSE_TARGET;
							break;
						}
					}
					if (!this.pointOfInterested) {
						stopMoving(this.entity, now);
					}

				} else {
					stopMoving(this.entity, now);
				}

			}
		}
	}

	reset() {
		this.removeNPCfromMap();
		this.target = undefined;
		this.nextClientAttempt = 0;
		this.stuckCounter = 0;
		this.pathFindFailed = 0;
		this.clearTimeout();
	}

	private despawnIfNeeded(): boolean {
		if (!this.spawnable.doNotDespawn) {
			if (this.nextClientAttempt > this.ATTEMPTS_TO_FIX_NEXT || this.stuckCounter > this.UNSTUCK_AT || this.pathFindFailed > this.UNSUCCEFULL_PATH_ATTEMPTS) {
				this.despawn();
				return true;
			}
		}
		return false;
	}

	despawn() {
		if (this.entity) {
			const right = isFacingRight(this.entity);
			const deSpawnEntity = this.add(this.behavior.onDespawnEntity(this.entity.x, this.entity.y, { flipped: right }));
			setTimeout(() => {
				this.remove(deSpawnEntity);
			}, SECOND);
		}
		this.reset();
	}
	private findNextWithWait(now: number) {
		if (this.wait > this.WAIT_TIME) {
			this.pointOfInterested = undefined;
			this.findNextIfNeeded(now);
		} else {
			this.wait++;
		}
	}

	private slowlyApproach(now: number) {
		const mvPoint = this.movePoint();
		if (!this.entity || !mvPoint)
			return;
		const dist = distance(mvPoint, this.entity);
		if (dist < this.MOVE_DISTANCE) {
			const distX = Math.abs(mvPoint.x - this.entity.x);
			const distY = Math.abs(mvPoint.y - this.entity.y);
			this.stuckCounter = 0;
			if (distX < this.attackRangeX && distY < this.attackRangeY) {
				stopMoving(this.entity, now);
				if (this.pointOfInterested) {
					this.findNextWithWait(now);
				}

				return true;
			} else {
				moveTowards(this.entity, mvPoint.x, mvPoint.y, PONY_SPEED_WALK, now);
				return true;
			}
		}
		return false;
	}
	private checkBoundary(now: number): boolean {
		if (this.entity && !this.checkIfInBoundary(this.entity.x, this.entity.y)) {
			stopMoving(this.entity, now);
			moveEntity(this.entity, this.lastX, this.lastY, this.serverMap);
			this.stuckCounter++;
			this.waypoints = [];
			this.target = undefined;
			return true;
		}
		return false;
	}
	private checkIfInBoundary(x: number, y: number): boolean {
		return this.boundaries ? this.boundaries && this.boundaries.some(b => pointInOrEdgeRect(x, y, b)) : true;
	}

	private followWayPoints(now: number) {
		const mvPoint = this.movePoint();
		if (!this.entity || !mvPoint)
			return;

		const distLastNow = distanceXY(this.lastX, this.lastY, this.entity.x, this.entity.y);
		if ((this.entity.wayPoints?.length || 0) <= 1 && !this.target) {
			stopMoving(this.entity, now);
			this.findNextWithWait(now);
			this.stuckCounter = 0;
		} else if (distLastNow < this.STUCK_DETECTION) {
			this.stuckCounter++;
			if (this.stuckCounter > this.UNSTUCK_AT) {
				this.pointOfInterested = undefined;
				this.nextPointOfInterest(now);
				this.stuckCounter = 0;
			} else {
				stopMoving(this.entity, now);
			}
			if (!this.entity || !mvPoint)
				return;
		}
		if (this.slowlyApproach(now))
			return;


		const dist = distance(mvPoint, this.entity);
		if (this.waypoints.length) {
			for (let i = 0; i < this.waypoints.length; i++) {
				const waypoint = this.waypoints[i];
				const dist = distance(this.entity, waypoint);
				if (dist < this.waypointDistance) {
					this.waypoints.splice(i, this.waypoints.length - i);
					if (this.waypoints.length === 0) {
						this.slowlyApproach(now);
					}
					break;
				}
			}
			if (this.waypoints.length) {
				const waypoint = last(this.waypoints)!;
				const speed = this.pointOfInterested ? PONY_SPEED_WALK :  dist > this.SPEEDUP_AT ? this.speed * 1.5 : this.speed;
				moveTowards(this.entity, waypoint.x, waypoint.y, clamp(speed, 0, PONY_SPEED_SPRINT), now);
				if (distLastNow < this.STUCK_DETECTION) {
					this.stuckCounter++;
				} else {
					this.stuckCounter = 0;
				}
				if (this.stuckCounter > this.UNSTUCK_AT) {
					fixPosition(this.entity, this.serverMap, waypoint.x, waypoint.y, false, false); // 🤫 waypoint skip
					this.stuckCounter = 0;
				}
			} else {
				if (distLastNow < this.STUCK_DETECTION) {
					this.stuckCounter++;
				}
				if (this.stuckCounter > this.UNSTUCK_AT) {
					this.target = undefined;
					this.pointOfInterested = undefined;
					this.nextPointOfInterest(now);

					this.stuckCounter = 0;
				}
			}
		} else {
			if (dist > this.UNSTUCK_RANGE) {
				if (distLastNow < this.STUCK_DETECTION) {
					this.stuckCounter++;
				} else {
					this.stuckCounter = 0;
				}
				if (this.stuckCounter > this.UNSTUCK_AT) {
					const points: Point[] = [];
					const a = PATH_FINDER_NODES_STEP;
					for (let x = this.entity.x - a; x < this.entity.x + a; x += a) {
						for (let y = this.entity.y - a; y < this.entity.y + a; y += a) {
							if (x !== this.entity.x && y !== this.entity.y) {
								points.push(point(x, y));
							}
						}
					}
					shuffle(points);
					for (const { x, y } of points) {
						if (!(isCollidingPathFinder(x, y, this.serverMap, false) || !this.checkIfInBoundary(x, y))) {
							fixPosition(this.entity, this.serverMap, x, y, false, false);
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
			const mvPoint = this.movePoint();
			if (mvPoint && this.entity) {
				const dist = distance(mvPoint, this.entity);
				if (dist > this.MOVE_DISTANCE) {
					const pathFinder = new PathFinder(this.serverMap, this.entity, mvPoint, this.spawnable.restrictedAreas, undefined, (x, y) => !this.checkIfInBoundary(x, y));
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
						moveTowards(this.entity, mvPoint.x, mvPoint.y, this.pointOfInterested || dist < this.MOVE_DISTANCE ? PONY_SPEED_WALK :  this.speed, now);
						this.target = undefined;
						this.findNextIfNeeded(now, true);
						if (!this.target) {
							this.nextPointOfInterest(now);
						}
						return;
					}
				}
			}
		}
		this.followWayPoints(now);
	}

	tick(delta: number, now: number) {
		if (this.suspended) {
			return;
		}
		timingStart('DeadlyChaseNPC.tick()');
		if (!this.entity || this.despawnIfNeeded()) {
			timingEnd();
			return;
		}

		if (this.dialogHandler) {
			this.dialogHandler.update(delta);
		}

		this.validateTarget(now);
		if (this.checkBoundary(now)) {
			timingEnd();
			return;
		}
		this.findNextIfNeeded(now);
		this.hurtPlayerIfInRange(now);
		this.walk(delta, now);
		if (this.isInValidArea(this.entity.x, this.entity.y)) {
			this.lastX = this.entity.x;
			this.lastY = this.entity.y;
		} else {
			moveEntity(this.entity, this.lastX, this.lastY, this.serverMap);
		}
		timingEnd();
	}
	activate(getPlayerCount: (serverMap: ServerMap) => number) {
		this.getPlayerCount = () => getPlayerCount(this.serverMap);
		this.deactivate();
		this._active = true;
	}
	deactivate() {
		this.removeNPCfromMap();
		this.clearTimeout();
		this._active = false;
	}
	protected get target() {
		return this._target;
	}
	protected set target(value: IClient | undefined) {
		if (value) {
			this.pointOfInterested = undefined;
			this.wait = 0;
		}
		this._target = value;
	}
	movePoint(): ServerEntity | Point | undefined {
		if (this.target?.pony && this.entity && this.entity.options?.hold) {
			const weapon = holdWeapons.get(this.entity.options.hold);
			if (weapon) {
				if (isMeleeWeapon(weapon)) {
					const bounds = getHitboxBoundsWorldCords(this.target.pony.x, this.target.pony.y, this.entity.state, weapon.entityType);
					if (bounds) {
						const offset = bounds.anchor.x - this.target.pony.x;
						const point0 = [this.target.pony.x + offset, this.target.pony.y, this.entity.x, this.entity.y];
						const point1 = [this.target.pony.x - offset, this.target.pony.y, this.entity.x, this.entity.y];

						const score = [
							[getCollisionScore(point0[0], point0[1], this.serverMap, this.isInValidAreaInvert, 2), point0],
							[getCollisionScore(point1[0], point1[1], this.serverMap, this.isInValidAreaInvert, 2), point1]
						].sort((a,b) => a[0] < b[0] ? 1 : -1);

						if (score[0][0] === score[1][0]) {
							const sample0 = distanceXY(point0[0], point0[1], point0[2], point0[3]);
							const sample1 = distanceXY(point1[0], point1[1], point1[2], point1[3]);
							if (sample0 < sample1) {
								return point(point0[0], this.target.pony.y);
							} else {
								return point(point1[0], this.target.pony.y);
							}
						} else {
							const safer = score[0][0] > score[1][0] ? score[0] : score[1];
							if ((safer[0] as number) <= 5) {
								return this.target?.pony;
							} else {
								const selector = safer[1] as number[];
								return point(selector[0], selector[1]);
							}
						}
					}
				}
			}
		}
		return this.pointOfInterested || this.target?.pony;
	}
	get running() {
		return this._running;
	}
	get active() {
		return this._active;
	}
	get killableNPC() {
		return this.entity;
	}
	suspend(now: number = Date.now()) {
		if (this.entity) {
			stopMoving(this.entity, now);
		}
		this.suspended = true;
	}
	resume() {
		this.suspended = false;
	}
}
