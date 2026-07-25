import { isCommand, processCommand, hasFlag, includes, point, pushUniq, removeItem, pointInXYWH } from '../common/utils';
import { canPonyLie, canPonyFlyUp, canPonyStand, canPonySit, doBoopPonyAction, executeSwingAction } from './pony';
import { PonyTownGame } from './game';
import {
	setPonyState, canBoop, isPonyLying, isPonyFlying, isPonyStanding, isPonySitting, getInteractBounds,
	isFacingRight, closestEntity, entityInRange, isPonyDrunkStanding, isPonyDrunkSitting, isPonyDrunk, isPony, canExtendWingsOnGround, getHitboxBounds, closestEntities
} from '../common/entities/entityUtils';
import { EntityState, Action, Pony, ChatType, EntityFlags, Point, Rect, MapFlags, Entity } from '../common/interfaces/interfaces';
import { FLY_DELAY, MAX_HITS, } from '../common/constants';
import { randomString } from '../common/stringUtils';
import { centerPoint } from '../common/rect';
import { pointToWorld, roundPositionX, roundPositionY, toScreenY, toWorldX, toWorldY } from '../common/positionUtils';
import { massiveLights } from '../common/entities/entityConstants';
import { pickAnyEntities, pickEntitiesByRect } from '../common/bounds';
import { holdWeapons } from '../common/weapons';
import { gunHoldWeapons } from '../common/weapons/weaponCommon';

export function handleActionCommand(message: string, game: PonyTownGame): boolean {
	if (isCommand(message)) {
		const { command = '' } = processCommand(message);
		const player = game.__player;

		if (DEVELOPMENT) {
			if (command === 'spammessages') {
				let i = 0;
				setInterval(() => game.send(server => server.say(0, randomString(5) + ` #${i++}`, ChatType.Say)), 100);
				return true;
			}
		}

		switch (command.toLowerCase()) {
			case 'testerrorreporting':
				throw new Error('test error');
			case 'disablepixelratio':
				game.togglePixelRatio();
				return true;
			case 'lie':
			case 'lay':
				if (player) {
					if (isPonyLying(player)) {
						sitAction(player, game);
					} else {
						lieAction(player, game);
					}
				}
				return true;
			case 'sit':
				if (player) {
					if (isPonyFlying(player)) {
						standAction(player, game);
					} else {
						sitAction(player, game);
					}
				}
				return true;
			case 'extendwings':
			case 'extend-wings':
			case 'open-wings':
			case 'openwings':
				if (player) {
					if (canExtendWingsOnGround(player.__palettePonyInfo)) {
						game.send(server => server.action(Action.OpenWings));
					}
				}
				return true;
			case 'stand':
				if (player) {
					standAction(player, game);
				}
				return true;
			case 'fly':
				if (player) {
					if (isPonyFlying(player)) {
						standAction(player, game);
					} else if (!isPonyDrunk(player)) {
						flyAction(player, game);
					}
				}
				return true;
		}
	}

	return false;
}

export function upAction(game: PonyTownGame) {
	const player = game.__player;

	if (player) {
		if (isPonyLying(player)) {
			sitAction(player, game);
		} else if (isPonySitting(player) || isPonyDrunkSitting(player)) {
			standAction(player, game);
		} else if (isPonyStanding(player) && !isPonyDrunk(player)) {
			flyAction(player, game);
		}
	}
}

export function downAction(game: PonyTownGame) {
	const player = game.__player;
	if (player) {
		if (isPonySitting(player) || isPonyDrunkSitting(player)) {
			lieAction(player, game);
		} else if (isPonyStanding(player) || isPonyDrunkStanding(player)) {
			sitAction(player, game);
		} else if (isPonyFlying(player)) {
			standAction(player, game);
		}
	}
}

export function sitAction(player: Pony, game: PonyTownGame) {
	if (canPonySit(player, game.__map) && game.send(server => server.action(Action.Sit))) {
		if (isPonyDrunk(player)) {
			player.state = setPonyState(player.state, EntityState.PonyDrunkSitting);
			game.stateOverride = EntityState.PonyDrunkSitting;
		} else {
			player.state = setPonyState(player.state, EntityState.PonySitting);
			game.stateOverride = EntityState.PonySitting;
		}
		game.onActionsUpdate.next();
	}
}

export function standAction(player: Pony, game: PonyTownGame) {
	if (game.frozen)
		return;
	if (canPonyStand(player, game.__map) && game.send(server => server.action(Action.Stand))) {
		if (isPonyDrunk(player)) {
			player.state = setPonyState(player.state, EntityState.PonyDrunkStanding);
			game.stateOverride = EntityState.PonyDrunkStanding;
		} else {
			player.state = setPonyState(player.state, EntityState.PonyStanding);
			game.stateOverride = EntityState.PonyStanding;
		}
		game.onActionsUpdate.next();
	}
}

export function lieAction(player: Pony, game: PonyTownGame) {
	if (game.frozen)
		return;
	if (canPonyLie(player, game.__map) && game.send(server => server.action(Action.Lie))) {
		player.state = setPonyState(player.state, EntityState.PonyLying);
		game.stateOverride = EntityState.PonyLying;
		game.onActionsUpdate.next();
	}
}

export function flyAction(player: Pony, game: PonyTownGame) {
	if (game.frozen)
		return;
	if (canPonyFlyUp(player, game.__map) && !hasFlag(game.__map.flags, MapFlags.NoFly) && game.send(server => server.action(Action.Fly))) {
		player.state = setPonyState(player.state, EntityState.PonyFlying);
		player.inTheAirDelay = FLY_DELAY;
		game.stateOverride = EntityState.PonyFlying;
		game.onActionsUpdate.next();
	}
}

export function boopAction(game: PonyTownGame) {
	if (game.__player && canBoop(game.__player) && game.send(server => server.action(Action.Boop))) {
		doBoopPonyAction(game, game.__player);
	}
}

export function turnHeadAction(game: PonyTownGame) {
	if (!game.__player) {
		return;
	}

	if (game.__player.animator.state) {
		const disabledFrames = game.__player.animator.state.animation.disableHeadTurnFrames;
		if (disabledFrames > 0) {
			const disabledTime = disabledFrames / game.__player.animator.state.animation.fps;
			if (disabledTime >= game.__player.animator.time) {
				return;
			}
		}
	}

	if (game.send(server => server.action(Action.TurnHead))) {
		game.__player.state = game.__player.state ^ EntityState.HeadTurned;
		game.headTurnedOverride = hasFlag(game.__player.state, EntityState.HeadTurned);
		game.onActionsUpdate.next();
	}
}

export function interact(game: PonyTownGame, shift: boolean) {
	const player = game.__player;

	if (player) {
		const bounds = getInteractBounds(player);
		const entities = pickEntitiesByRect(game.__map, bounds, false, false).filter(e => {
			if (!isPony(e)) return true;
			return e.npc;
		});
		const center = centerPoint(bounds);
		center.x += (bounds.w / 4) * (isFacingRight(player) ? -1 : 1);
		const entity = closestEntity(pointToWorld(center), entities);

		if (entity && entityInRange(entity, player)) {
			game.send(server => server.interact(entity.id, shift));
		} else if (player.ponyState.holding && hasFlag(player.ponyState.holding.flags, EntityFlags.Usable)) {
			game.send(server => server.use());
		}
	}
}

export function attack(game: PonyTownGame) {
	if (game.__player && !game.__player.dead) {
		const holdWeapon = game.__player.hold ? gunHoldWeapons.get(game.__player.hold) : undefined;
		if (holdWeapon && game.weaponHandler) {
			game.weaponHandler.shootClient(true);
			return true;
		}
	}
	if (hasFlag(game.__map.flags, MapFlags.EnableAttack) && game.__player && !game.__player.dead && game.__player.hold) {
		const weapon = holdWeapons.get(game.__player.hold);
		if (weapon) {
			const now = Date.now();
			if (now - game.lastShoot > weapon.specifications.rate) {

				const bounds = getHitboxBounds(game.__player.x, game.__player.y, game.__player.state, game.__player.hold);
				let entities: Entity[] | undefined;
				if (bounds) {
					const x = toWorldX(bounds.hitbox.x);
					const y = toWorldY(bounds.hitbox.y);
					const w = toWorldX(bounds.hitbox.w);
					const h = toWorldY(bounds.hitbox.h);
					const validEntities = game.__map.__entities.filter(e => {
						return e !== game.__player && e.healthBar && pointInXYWH(e.x, e.y, x, y, w, h) && (isPony(e) ? e.npc || game.__party?.members.some(m => !m.pending && m.id === e.id) : true);
					});
					entities = closestEntities(pointToWorld(bounds.anchor), validEntities);
					entities.length = MAX_HITS;
					entities = entities.filter(e => e);
				}
				executeSwingAction(game, game.__player, true);
				game.lastShoot = now;
				game.send(s => s.actionParam(Action.Shoot, entities && entities.length ? entities.map(e => e.id) : null));
				return true;
			}
		}
	}
	return false;
}

export function attackStop(game: PonyTownGame) {
	if (game.__player && !game.__player.dead) {
		const holdWeapon = game.__player.hold ? gunHoldWeapons.get(game.__player.hold) : undefined;
		if (holdWeapon && game.weaponHandler) {
			game.weaponHandler.shootClient(false);
			return true;
		}
	}
	if (hasFlag(game.__map.flags, MapFlags.EnableAttack) && game.__player && !game.__player.dead && game.__player.hold) {
		const weapon = holdWeapons.get(game.__player.hold);
		if (weapon) {
			const now = Date.now();
			if (now - game.lastShoot > weapon.specifications.rate) {
				executeSwingAction(game, game.__player, false);
				game.lastShoot = now;
				return true;
			}
		}
	}
	return false;
}

function applyAdditionalFilterToEntities(game: PonyTownGame, original: Entity[]) {
	let mut = [...original];
	if (game.editor.ignoreClientSide) {
		mut = mut.filter(e => e.id !== 0);
	}
	if (game.editor.ignoreGiantLights) {
		mut = mut.filter(e => !massiveLights.has(e.type));
	}
	return mut;
}

export function editorSelectEntities(game: PonyTownGame, rect: Rect, shift: boolean, ctrl: boolean) {
	const x = rect.x;
	const y = rect.y;
	const xw = rect.x + rect.w;
	const yh = rect.y + rect.h;
	game.apply(() => {
		const selected = game.__map.__entities.filter(e => e.x > x && e.y - e.z > y && e.x < xw && e.y - e.z < yh);
		let entities = applyAdditionalFilterToEntities(game, selected);

		if (!shift) {
			if (!entities.length) {
				const pickedEntities = applyAdditionalFilterToEntities(game, pickAnyEntities(game.__map, rect));
				let entity = pickedEntities[0];
				if (game.editor.selectedEntities.length === 1) {
					entity = pickedEntities[Math.max((pickedEntities.indexOf(game.editor.selectedEntities[0]!) + 1) % pickedEntities.length, 0)];
				}
				if (entity) {
					entities = [entity];
				}
			}
			if (ctrl) {
				for (const entity of entities) {
					if (game.editor.selectedEntities.includes(entity)) {
						removeItem(game.editor.selectedEntities, entity);
					} else {
						pushUniq(game.editor.selectedEntities, entity);
					}
				}
			} else {
				game.editor.selectedEntities = entities;
			}
			return;
		}

		if (shift) {
			const entity = entities.filter(e => !includes(game.editor.selectedEntities, e))[0];
			entity && game.editor.selectedEntities.push(entity);
		} else {
			const index = entities.findIndex(e => includes(game.editor.selectedEntities, e));
			const entity = entities[(index + 1) % entities.length];
			game.editor.selectedEntities = entity ? [entity] : [];
		}
	});
}

export function editorDragEntities(game: PonyTownGame, hover: Point, buttonPressed: boolean) {
	if (buttonPressed) {
		const dx = hover.x - game.editor.draggingStart.x;
		const dy = hover.y - game.editor.draggingStart.y;

		game.editor.selectedEntities.forEach(e => {
			e.x = roundPositionX(e.draggingStart!.x + dx);
			e.y = roundPositionY(e.draggingStart!.y + dy);
		});
	} else {
		game.apply(() => game.editor.draggingEntities = false);
		game.send(server => server.editorAction({
			type: 'move',
			entities: game.editor.selectedEntities.map(({ id, x, y, z }) => ({ id, x, y, z: toScreenY(z) })),
		}));
	}
}

export function editorMoveEntities(game: PonyTownGame, hover: Point) {
	game.editor.draggingEntities = true;
	game.editor.draggingStart = hover;
	game.editor.selectedEntities.forEach(e => e.draggingStart = point(e.x, e.y));
}

export function editorSelectWaypointsPaths(game: PonyTownGame, rect: Rect, ctrl: boolean) {
	const x = rect.x;
	const y = rect.y;
	const xw = rect.x + rect.w;
	const yh = rect.y + rect.h;

	const selectedPoints: Point[] = [];
	for (const point of game.editor.wayPoints) {
		let selected = point.filter(p => p.x > x && p.y > y && p.x < xw && p.y < yh);
		if (!selected.length) {
			const offset = 0.25;
			const x = rect.x - offset;
			const y = rect.y - offset;
			const xw = rect.x + offset;
			const yh = rect.y + offset;
			const p = point.filter(p => p.x > x && p.y > y && p.x < xw && p.y < yh)[0];
			if (p) {
				selectedPoints.push(p);
			}
		}
		selected.forEach(p => selectedPoints.push(p));
	}
	if (ctrl) {
		selectedPoints.forEach(p => {
			if (game.editor.selectedPoints.includes(p)) {
				removeItem(game.editor.selectedPoints, p);
			} else {
				pushUniq(game.editor.selectedPoints, p);
			}
		});
	} else {
		game.editor.selectedPoints = selectedPoints;
	}
}

export function editorCloneEntities(game: PonyTownGame) {
	for (const entity of game.editor.selectedEntities) {
		const clone: any = {};

		for (const [key, prop] of Object.entries(entity)) {
			if (key === 'type' || key === 'x' || key === 'y' || key === 'id') continue;
			if (typeof prop !== 'function') {
				clone[key] = prop;
			}
		}
		game.send(s => {
			s.editorAction({ type: 'clone', typeNumber: entity.type, x: entity.x, y: entity.y, props: clone});
		});
		console.log(`${entity.type} ${entity.x.toFixed(2)}, ${entity.y.toFixed(2)}`);
	}
}

export function editorDragPoints(game: PonyTownGame, hover: Point, buttonPressed: boolean) {
	if (buttonPressed) {
		const dx = hover.x - game.editor.draggingStart.x;
		const dy = hover.y - game.editor.draggingStart.y;

		game.editor.selectedPoints.forEach(e => {
			e.x = parseFloat(roundPositionX(e.draggingStart!.x + dx).toFixed(2));
			e.y = parseFloat(roundPositionY(e.draggingStart!.y + dy).toFixed(2));
		});
	} else {
		game.apply(() => game.editor.draggingEntities = false);
	}
}

export function editorMovePoints(game: PonyTownGame, hover: Point) {
	game.editor.draggingEntities = true;
	game.editor.draggingStart = hover;
	game.editor.selectedPoints.forEach(e => e.draggingStart = point(e.x, e.y));
}
