import { setPonyState, isFacingRight, hasHeadTurned, isFlying, isLyingState, isMoving, isSittingState } from '../../common/entityUtils';
import { moveTowards, setEntityAnimation, updateEntityOptions, updateEntityState, updateEntityVelocity } from '../entityUtils';
import { EntityState, Expression, ExpressionExtra, Eye, Iris, MessageType, Muzzle, WeaponDescription } from '../../common/interfaces';
import { IClient, NPC, ServerEntity, ServerMap } from '../serverInterfaces';
import { cancelEntityExpression, holdGun, playerSleep, setEntityExpression, unholdGun } from '../playerUtils';
import { MAX_HEALTH, PONY_SPEED_SPRINT, PONY_SPEED_TROT, PONY_SPEED_WALK, SECOND } from '../../common/constants';
import { clamp, random, sample } from 'lodash';
import { World } from '../world';
import { createNpc } from '../mapUtils';
import { saySystem, sayToAll } from '../chat';
import { distance, distanceXY, point, setFlag } from '../../common/utils';
import { updatePosition } from '../../common/collision';
import { battleSaddleWeapons } from '../../common/weapons/weaponCommon';
import { battleSaddleAssaultRifle } from '../../common/battleSaddleMap';
import { poof } from '../../common/entities';
import { moveEntity } from '../serverMap';

// THIS IS EXPERIMENTAL FUNCTION DO NOT ATTEMPT TO USE IT IN PROD
export function createExperimentalAINpc(x: number, y: number, name: string, info: string, serverMap: ServerMap, world: World, stopAttackingRange: number, noAi: boolean, sleeping: boolean) {
	if (!BETA) throw new Error('Experimental NPC AI is not allowed in production');
	const npc = createNpc(x, y, name, info, entity => entity);

	if (sleeping) {
		updateEntityState(npc, setPonyState(npc.state, EntityState.PonyLying));
		playerSleep(npc);
	}

	const emptySet = new Set;
	const npcSay = (msg: string) => {
		sayToAll(npc, msg, msg, MessageType.NPCRed, {});
	};

	const findClosestClient = () => {
		const clients: IClient[] = [];
		serverMap.regions.forEach(r => r.clients.forEach(c => (npc as ServerEntity).client !== c && clients.push(c)));
		const sorted = clients.sort((a, b) => distance(a.pony, npc) > distance(b.pony, npc) ? 1 : -1);
		return sorted[0];
	};

	let following: IClient | undefined;
	let dying = false;

	let lastX = -1;
	let lastY = -1;
	let stuckCounter = 0;

	let respawn = (killExpression = false) => {
		if (dying) return;
		dying = true;
		if (noAi) {
			health.set(100);
			return;
		}
		following = undefined;
		updateEntityVelocity(npc, 0, 0, Date.now());
		updateEntityState(npc, setFlag(npc.state, EntityState.Magic, false));
		setEntityAnimation(npc, EntityState.PonyStanding);
		if (killExpression) {
			const e: Expression = {
				left: Eye.X,
				leftIris: Iris.Shocked,
				right: Eye.X,
				rightIris: Iris.Shocked,
				muzzle: Muzzle.Neutral,
				extra: ExpressionExtra.None,
			};
			setEntityExpression(npc, e);
			npcSay('AAAAAAA');
		} else {
			const e: Expression = {
				left: Eye.Neutral,
				leftIris: Iris.Forward,
				right: Eye.Neutral,
				rightIris: Iris.Forward,
				muzzle: Muzzle.Neutral,
				extra: ExpressionExtra.None,
			};
			setEntityExpression(npc, e);
		}
		unholdGun(npc);
		setTimeout(() => {
			world.removeEntity(npc, serverMap);
			setTimeout(() => {
				lastX = -1;
				lastY = -1;
				npc.x = x;
				npc.y = y;
				stuckCounter = 0;
				npc.timestamp =  Date.now();
				health.set(100);
				updateEntityState(npc, setPonyState(npc.state, EntityState.PonyLying));
				playerSleep(npc);
				world.addEntity(npc, serverMap);
				dying = false;
			}, SECOND);
		}, SECOND);
	};
	const weaponType = battleSaddleAssaultRifle.type;
	const weapon = battleSaddleWeapons.get(battleSaddleAssaultRifle.type);
	if (!weapon) throw new Error('Weapon does not exist');
	const xy = point(x, y);
	let shoot = Date.now();
	npc.serverUpdate = (delta) => {
		if (dying) return;
		updatePosition(npc, delta, serverMap);

		if (!following) return;
		if (following.dead || following.offline || following.map !== serverMap) {
			following = undefined;
			respawn();
			return;
		}

		const pony = following.pony;
		let iris: Iris = Iris.Forward;
		if (distance(npc, xy) > stopAttackingRange || distance(pony, xy) > stopAttackingRange) {
			saySystem(following, 'AI: Escape detected! Respawning NPC');
			following = undefined;
			respawn();
			return;
		}

		const distX = Math.max(npc.x, pony.x) - Math.min(npc.x, pony.x);
		const distY = Math.max(npc.y, pony.y) - Math.min(npc.y, pony.y);

		if (distY > 10) {
			if (npc.y > pony.y) {
				iris = Iris.Up;
			} else {
				iris = Iris.Down;
			}
		} else {
			if (npc.x > pony.x) {
				iris = Iris.Right;
			} else {
				iris = Iris.Left;
			}
		}

		if (distY < 1) {
			const now = Date.now();
			if (now - shoot > weapon.specifications.fireRate) {
				summonBullet((npc as ServerEntity).client as IClient, world, weapon, false);
				shoot = now;
			}
		}

		const e: Expression = {
			left: Eye.Angry,
			leftIris: iris,
			right: Eye.Angry,
			rightIris: iris,
			muzzle: Muzzle.Frown,
			extra: ExpressionExtra.None,
		};

		const h = health.get();
		if (h < 60 && Math.random() > 0.60) {
			health.set(clamp(h + random(1, 2), 0, 100));
			updateEntityState(npc, setFlag(npc.state, EntityState.Magic, true));
		} else if (h >= 60) {
			updateEntityState(npc, setFlag(npc.state, EntityState.Magic, false));
		}

		const offsetX = 2;
		const offsetY = 1;
		const walkX = npc.x > pony.x ? pony.x + offsetX : pony.x - offsetX;
		const walkY = pony.y - offsetY;

		const right = isFacingRight(npc);
		if (distX < offsetX + 0.2 && distY < 1 && npc.y - pony.y < 0 ) {
			if ((npc.x > pony.x && right) || (npc.x < pony.x && !right)) {
				updateEntityState(npc, npc.state ^ EntityState.FacingRight);
			}

			moveTowards(npc, walkX, walkY, 0, Date.now());
			setEntityAnimation(npc, EntityState.PonyStanding);
		} else {
			if (distX > 7 || distY > 7) {
				moveTowards(npc, walkX, walkY, PONY_SPEED_SPRINT, Date.now());
				setEntityAnimation(npc, EntityState.PonySprinting);
			} else if (distX > 4 || distY > 4) {
				moveTowards(npc, walkX, walkY, PONY_SPEED_TROT, Date.now());
				setEntityAnimation(npc, EntityState.PonyTrotting);
			} else {
				moveTowards(npc, walkX, walkY, PONY_SPEED_WALK, Date.now());
				setEntityAnimation(npc, EntityState.PonyWalking);
			}
		}

		setEntityExpression(npc, e);

		if (distanceXY(lastX, lastY, npc.x, npc.y) < 0.1 && distance(npc, pony) > 5) {
			stuckCounter++;
		} else {
			stuckCounter = 0;
		}
		if (stuckCounter > 10) {
			updateEntityState(npc, setFlag(npc.state, EntityState.Magic, true));
			setTimeout(() => {
				if (dying) return;
				const p = world.addEntity(poof(npc.x, npc.y), serverMap);
				moveEntity(npc, pony.x, pony.y, serverMap);
				updateEntityState(npc, setFlag(npc.state, EntityState.Magic, false));
				setTimeout(() => {
					if (dying) {
						stuckCounter = 0;
					}
					world.removeEntity(p, serverMap);
				}, SECOND);
			}, SECOND);
			stuckCounter = Number.MIN_SAFE_INTEGER;
		}

		lastX = npc.x;
		lastY = npc.y;

		const head = hasHeadTurned(npc);
		if (pony.x > npc.x) {
			if (right) {
				if (head) {
					updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
				}
			} else {
				if (!head) {
					updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
				}
			}
		} else {
			if (!right) {
				if (head) {
					updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
				}
			} else {
				if (!head) {
					updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
				}
			}
		}
	};

	const health = createNpcHealthHandler(npc, () => {
		// on hurt
		if (noAi) {
			return;
		}
		if (dying) return;

		const closest = findClosestClient();
		if (!closest) return;

		if (!following) {
			npcSay(sample(['Auch', 'huh?', 'f***', 'What the hay', 'BRING IT ON!'])!);
			holdGun(npc, weaponType);
			cancelEntityExpression(npc);
			following = closest;
			saySystem(following, 'AI: player locked');
		} else {
			if (Math.random() > 0.9) {
				npcSay(sample([
					'Your aim sucks',
					'Your entire life has been a mathematical error',
					'You should learn how to hold your gun properly',
					'You know the rules are so do I',
					'You are dead',
					'BLOOD FOR THE BLOOD GOD',
				])!);
			}
		}
	}, () => {
		// on Kill
		if (noAi) {
			setTimeout(() => {
				health.set(100);
			});
		} else {
			respawn(true);
		}
	});

	(npc as ServerEntity).client = {
		ignores: emptySet,
		hides: emptySet,
		permaHides: emptySet,
		pony: npc as ServerEntity,
		map: serverMap,
		health,
		firearmState: {
			sync: () => {},
			state: {
				reloading: false,
				rapidShooting: false,
			}
		}
	} as IClient;
	//serverMap.
	world.addEntity(npc, serverMap);

}


function createNpcHealthHandler(npc: NPC, onHurt: () => void,  onKill: () => void): IClient['health'] {
	let health = 100;
	//let healthDamageTaken: number | undefined = 0;
	const getHealth = () => health || MAX_HEALTH;
	const ref = {
		get: getHealth,
		set: (value: number) => {
			const now = Date.now();
			//healthDamageTaken = now;
			ref.lastUpdate = now;
			const lastHealth = health;
			health = clamp(value, 0, 100);

			if (health <= 0) {
				updateEntityOptions(npc, { health: 1});
				onKill();
			} else {
				if (health < lastHealth) {
					onHurt();
				}
				updateEntityOptions(npc, { health });
			}
			return health;
		},
		lastTakenDamage: 0,
		lastUpdate: 0,
	};
	return ref;
}


// from we weapon service
function summonBullet(client: IClient, world: World, desc: WeaponDescription, isMouth: boolean) {
	const map = client.map;
	const pony = client.pony;
	let flipped = isFacingRight(pony);
	const isHeadTurned = isMouth && hasHeadTurned(pony);
	const bulletEntity = createBullet(desc, flipped, isHeadTurned);
	const ponyWidth = 1.5;
	let offset = 0;

	if (isMouth && isHeadTurned) {
		flipped = !flipped;
	}

	if (isFlying(pony)) {
		offset = random(-0.6, -0.7, true);
	} else if (isSittingState(pony.state)) {
		offset = 0.25;
	} else if (isLyingState(pony.state)) {
		offset = 0.5;
	} else if (isMoving(pony)) {
		offset = random(-0.1, 0.1, true);
	}
	let x = bulletEntity.x += flipped ? pony.x : pony.x - ponyWidth;
	const y = bulletEntity.y += pony.y + offset;
	bulletEntity.vx = flipped ? desc.bullet.speed : -desc.bullet.speed;

	world.bulletController.addMovingBullet(bulletEntity, point(x, y), desc, map, pony, client.party);
}

function createBullet(weapon: WeaponDescription, flipped: boolean, headFlipped: boolean) {
	flipped = headFlipped ? !flipped : flipped;

	const bulletEntityRan = sample(weapon.bullet.entity)!;
	const bulletEntityMethod = flipped ? bulletEntityRan.mirrored : bulletEntityRan;
	const bullet = bulletEntityMethod(weapon.barrel.x, weapon.barrel.y);
	return bullet;
}
