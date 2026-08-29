import { BLINK_FRAMES} from './ponyUtils';
import { stand, sneeze, meleeSwing } from '../common/ponyAnimations';
import {
	PaletteSpriteBatch, Pony, BodyAnimation, EntityState, SpriteBatch, ExpressionExtra,
	HeadAnimation, Palette, PaletteManager, DrawOptions, Rect, EntityFlags, IMap,
	Entity, DoAction, Muzzle, Expression, getEyeOpenness, Iris, EntityPlayerState,
	WorldMap, SwimType, HealthBar, WeaponDescriptionMelee, PalettePonyInfo, EntityBounds,
	WalkableState, EntityEffectLifetime,
	EntityEffect,
	MuzzleFlash, Point,
} from '../common/interfaces/interfaces';
import {
	clamp, cloneDeep, hasFlag, includes, point, pushUniq,  sample, setFlag, timeoutArrRemove
} from '../common/utils';
import { blinkFps, MAX_HEALTH, PONY_SPEED_TROT, PONY_TYPE, SECOND } from '../common/constants';
import { createAnEntity, boopSplashRight, boopSplashLeft, boopSplashSewerRight,
	boopSplashSewerLeft, boopSplashSwampRight, boopSplashSwampLeft,
	boopSplashRadioactiveRight, boopSplashRadioactiveLeft,
	entities} from '../common/entities';
import {
	createAnimationPlayer, isAnimationPlaying, drawAnimation, playAnimation,
	updateAnimation, playOneOfAnimations
} from '../common/animationPlayer';
import { blushColor, WHITE, MAGIC_ALPHA, HEARTS_COLOR, RED, GREEN } from '../common/colors';
import { encodeExpression, decodeExpression } from '../common/encoders/expressionEncoder';
import { toScreenX, toWorldX, toWorldY, toScreenYWithZ } from '../common/positionUtils';
import { drawPony, getPonyHeadPosition, createHeadTransform } from './ponyDraw';
import {
	isPonySitting, isPonyFlying, isPonyLying, isPonyStanding, isPonyLandedOrCanLand, isIdle,
	isIdleAnimation, isFacingRight, releaseEntity, canFly as canFly2, isPonyDrunkStanding,
	isPonyDrunkSitting, isPonyDrunk, hasHeadTurned, canPonyFly as canPonyFly2,
	releasePalettePonyInfo, addOrRemoveFromEntityList
} from '../common/entities/entityUtils';
import {
	getAnimation, getAnimationFrame, setAnimatorState, updateAnimator, createAnimator,
	AnimatorState, resetAnimatorState
} from '../common/animator';
import {
	trotting, flying, hovering, toBoopState, isFlyingUpOrDown,
	isFlyingDown, isSittingDown, isSittingUp, swinging,
	standing, sitting, lying, swimming, isSwimmingState,
	swimmingToFlying, toKissState, drunkStanding, drunkSitting, walking, jumping,
} from '../common/ponyStates';
import { decodePonyInfo } from '../common/compressPony';
import { defaultDrawPonyOptions, isStateEqual, PonyState } from '../common/ponyHelpers';
import {
	sneezeAnimation, holdPoofAnimation, heartsAnimation, tearsAnimation, cryAnimation,
	zzzAnimations, magicAnimation, confettiShootAnimation, drunkAnimation, presentOpenAnimation
} from './spriteAnimations';
import { rect } from '../common/rect';
import { hasDrawLight, hasLightSprite } from './draw';
import { ponyColliders, ponyCollidersBounds } from '../common/entities/mixins';
import { PonyTownGame } from './game';
import { playEffect } from './handlers';
import * as sprites from '../generated/sprites';
import { withAlpha } from '../common/color';
import { getTile, isSewerTile, isSwampTile } from '../common/tileUtils';
import { random } from '../lodash';
import { holdWeapons, isMeleeWeapon } from '../common/weapons';
import { MapType } from '../common/interfaces/commonInterfaces';
import { setPaletteManager } from '../common/paletteManager';
import { MELEE_SOUNDS } from '../common/sounds';
import { PONY_HEIGHT, PONY_WIDTH } from '../common/ponyBounds';
import { getBattleSaddleEntity } from '../common/battleSaddleMap';

const flyY = 15;
const lightExtentX = 100;
const lightExtentY = 70;
const emptyBounds = rect(0, 0, 0, 0);
Object.freeze(emptyBounds);

const bounds = rect(-PONY_WIDTH / 2, -PONY_HEIGHT, PONY_WIDTH, PONY_HEIGHT + 5);
const boundsFly = rect(bounds.x, bounds.y - flyY, bounds.w, bounds.h + flyY);
const lightBounds = makeLightBounds(bounds);
const lightBoundsFly = makeLightBounds(boundsFly);
const interactBounds = rect(-20, -50, 40, 50);
const interactBoundsFly = rect(interactBounds.x, interactBounds.y - flyY, interactBounds.w, interactBounds.h);
const defaultExpr = encodeExpression(undefined);
const EYES_X = 33;
const EYES_Y = 36.5;

export function createPony(
	id: number, state: EntityState, info: string | Uint8Array | undefined, defaultPalette: Palette,
	paletteManager: PaletteManager
): Pony {
	const refBounds: EntityBounds = {
		bounds,
		collidersBounds: ponyCollidersBounds,
		interactBounds: interactBounds,
		chatBounds: interactBounds,
		lightBounds: emptyBounds,
		lightSpriteBounds: emptyBounds,
	};

	const pony: Pony = {
		id,
		state,
		playerState: EntityPlayerState.None,
		type: PONY_TYPE,
		flags: EntityFlags.Movable | EntityFlags.CanCollide | EntityFlags.Interactive,
		walkableFlags: WalkableState.Unset,
		expr: defaultExpr,
		ponyState: new PonyState(),
		x: 0,
		y: 0,
		z: 0,
		vx: 0,
		vy: 0,
		depth: 0,
		info,
		order: 0,
		timestamp: 0,
		colliders: ponyColliders,

		selected: false,
		extra: false,
		toy: 0,
		swimming: false,
		ex: false, // extended data indicator, sent in extended option
		inTheAirDelay: 0,
		name: undefined,
		tag: undefined,
		site: undefined,
		modInfo: undefined,
		hold: 0,
		gun: 0,
		attackAnimation: 0,
		__palettePonyInfo: undefined,
		headAnimation: undefined,
		batch: undefined,
		discardBatch: false,
		breathTime: Math.random() * 5,
		headTime: Math.random() * 5,
		blinkTime: 0,
		wingOverrideTime: 0,
		nextBlink: Math.random() * 5,
		currentExpression: defaultExpr,
		footstepFrame: -1,
		drawingOptions: { ...defaultDrawPonyOptions(), shadow: true, bounce: false }, //bounce: BETA
		zzzEffect: createAnimationPlayer( defaultPalette ),
		cryEffect: createAnimationPlayer( defaultPalette ),
		sneezeEffect: createAnimationPlayer( defaultPalette ),
		holdPoofEffect: createAnimationPlayer( defaultPalette ),
		confettiShootEffect: createAnimationPlayer( defaultPalette ),
		heartsEffect: createAnimationPlayer( defaultPalette ),
		drunkEffect: createAnimationPlayer( defaultPalette ),
		magicEffect: createAnimationPlayer( paletteManager.addArray( sprites.magic2.palette ) ),
		animator: createAnimator<BodyAnimation>(),
		lastX: 0,
		lastY: 0,
		lastRight: false,
		lastState: new PonyState(),
		initialized: false,
		doAction: DoAction.None,
		bounds: refBounds,
		rtBounds: cloneDeep(refBounds),
		paletteManager,
		lastBoopSplash: 0,
		magicColor: 0,
		maxHealth: MAX_HEALTH,
		healthBar: {
			numbers: [],
			time: 100,
			diff: 0,
			health: MAX_HEALTH
		}
	};

	pony.ponyState.drawFaceExtra = batch => drawFaceExtra(batch, pony);

	return pony;
}


export function isPonyOnTheGround(pony: Pony) {
	return !isPonyFlying(pony) && !isFlyingUpOrDown(pony.animator.state);
}

export function getPaletteInfo(pony: Pony) {
	return ensurePonyInfoDecoded(pony);
}

export function releasePony(pony: Pony) {
	if (pony.ponyState && pony.ponyState.holding) {
		releaseEntity(pony.ponyState.holding);
	}

	releasePalettePonyInfo(pony);
}

export function canPonyFly<T>(pony: Pony, map: IMap<T>) {
	return !!pony.__palettePonyInfo && canPonyFly2(pony.__palettePonyInfo!) && canFly2(pony, map) && !isPonyDrunk(pony);
}

export function canPonyLie<T>(pony: Pony, map: IMap<T>) {
	return !isPonyLying(pony) && (isIdle(pony) || isSittingDown(pony.animator.state) || isFlyingDown(pony.animator.state)) &&
		isPonyLandedOrCanLand(pony, map);
}
export function canPonySit<T>(pony: Pony, map: IMap<T>) {
	return (!isPonySitting(pony) || !isPonyDrunkSitting(pony)) && (isIdle(pony) || isFlyingDown(pony.animator.state)) &&
		isPonyLandedOrCanLand(pony, map);
}
export function canPonyStand<T>(pony: Pony, map: IMap<T>) {
	return (!isPonyStanding(pony) || !isPonyDrunkStanding(pony)) && (isIdleAnimation(pony.ponyState.animation) || isSittingUp(pony.animator.state)) &&
		isPonyLandedOrCanLand(pony, map);
}
export function canPonyFlyUp<T>(pony: Pony, map: IMap<T>) {
	return !isPonyFlying(pony) && canPonyFly(pony, map) && !isFlyingUpOrDown(pony.animator.state);
}

export function updatePonyInfo<I>(pony: Pony, info: string | Uint8Array, map: IMap<I>, apply: () => void) {
	pony.info = info;
	pony.ponyState.wingFrameOverride = 0;
	pony.ponyState.wingFrameRightOverride = 0;

	if (pony.__palettePonyInfo !== undefined) {
		releasePalettePonyInfo(pony);
		ensurePonyInfoDecoded(pony);
		pony.discardBatch = true;

		if (isPonyFlying(pony) && !canPonyFly(pony, map)) {
			DEVELOPMENT && console.warn('Force land');
			pony.state = setFlag(pony.state, EntityState.PonyFlying, false);
			resetAnimatorState(pony.animator);
		}

		apply();
	}
}

export function isPonyBug(pony: Pony) {
	if (pony.info === undefined || pony.__palettePonyInfo === undefined) {
		return false;
	}
	const wingType = pony.__palettePonyInfo!.wings && pony.__palettePonyInfo!.wings!.type || 0;
	return wingType === 4;
}

export function ensurePonyInfoDecoded(pony: Pony) {
	if (pony.info && (pony.__palettePonyInfo === undefined)) {
		const palettePonyInfo = pony.__palettePonyInfo = decodePonyInfo(pony.info, pony.paletteManager);
		pony.info = null; // we don't need this after we decode info
		const wingType = palettePonyInfo.wings && palettePonyInfo.wings.type || 0;
		pony.animator.variant = wingType === 4 ? 'bug' : '';
		pony.ponyState.blushColor = blushColor(pony.__palettePonyInfo.coatPalette.colors[1]);
		pony.magicColor = withAlpha(pony.__palettePonyInfo.magicColorValue, MAGIC_ALPHA);
	}

	return pony.__palettePonyInfo!;
}

export function invalidatePalettesForPony(pony: Pony) {
	pony.discardBatch = true;
}

function getSplash(map: WorldMap, pony: Pony, right: boolean) {
	const tile = getTile(map, pony.x, pony.y);
	if (isSewerTile(tile)) {
		return right ? boopSplashSewerRight : boopSplashSewerLeft;
	} else if (isSwampTile(tile)) {
		const isCave = map.type === MapType.Cave;
		const splashRight = isCave ? boopSplashRadioactiveRight : boopSplashSwampRight;
		const splashLeft = isCave ? boopSplashRadioactiveLeft : boopSplashSwampLeft;
		return right ? splashRight : splashLeft;
	}
	return right ? boopSplashRight : boopSplashLeft;
}

export function doBoopPonyAction(game: PonyTownGame, pony: Pony) {
	doPonyAction(pony, DoAction.Boop);

	if (pony.swimming && pony.lastBoopSplash < performance.now()) {

		if (isFacingRight(pony)) {
			const splashRight = getSplash(game.__map, pony, true);
			playEffect(game, pony, splashRight.type);
		} else {
			const splashLeft = getSplash(game.__map, pony, false);
			playEffect(game, pony, splashLeft.type);
		}

		pony.lastBoopSplash = performance.now() + 800;
	}
}

export function doPonyAction(pony: Pony, action: DoAction) {
	pony.doAction = action;
}

export function setPonyExpression(pony: Pony, expr: number) {
	pony.expr = expr;
}

export function getPonyEyesPosition(pony: Pony): Point {
	const { x, y } = getPonyHeadPosition(pony.ponyState, 0, 0);
	const transform = createHeadTransform(undefined, x, y, pony.ponyState);
	const size = pony.size || 1;
	const eyesX = (transform[0] * EYES_X + transform[2] * EYES_Y + transform[4]) * size;
	const eyesY = (transform[1] * EYES_X + transform[3] * EYES_Y + transform[5]) * size;
	return point(toScreenX(pony.x) + (isFacingRight(pony) ? -eyesX : eyesX), toScreenYWithZ(pony.y, pony.z) + eyesY);
}

export function hasExtendedInfo(pony: Pony) {
	return pony.ex;
}

export function hasHeadAnimation(pony: Pony) {
	return pony.headAnimation !== undefined;
}

export function setHeadAnimation(pony: Pony, headAnimation: HeadAnimation | undefined) {
	if (pony.headAnimation !== headAnimation) {
		pony.headTime = 0;
		pony.headAnimation = headAnimation;
	}
}

export function setAnimationWithHeadTurn(
	pony: Pony, animation: HeadAnimation, startTime: number, turnTime: number) {
	if (pony.headAnimation !== animation) {
		pony.headTime = 0;
		pony.headAnimation = animation;

		const animateOnce = hasHeadTurned(pony);

		pony.discardBatch = true;
		setTimeout(() => {
			if (!animateOnce) {
				pony.state = pony.state ^ EntityState.HeadTurned;
			}
			setTimeout(() => {
				pony.state = pony.state ^ EntityState.HeadTurned;
				pony.discardBatch = true;
			}, turnTime);
		}, startTime);
	}
}

function createSwingEffect(weapon: WeaponDescriptionMelee, pony: Pony, paletteManager: PaletteManager) {
	const muzzleFlash = weapon.swingEffect;
	if (muzzleFlash) {
		const flashEntityRan = sample(muzzleFlash.entities)!;
		setPaletteManager(paletteManager);
		const flashEntity = flashEntityRan(0, 0);
		flashEntity.pickableX = muzzleFlash.offset.x;
		flashEntity.pickableY = muzzleFlash.offset.y;
		addBodyEffect(pony, flashEntity);
		return flashEntity;
	}
	return undefined;
}

function mkLifetimeEntity(entity: Entity): EntityEffectLifetime {
	return {
		entity,
		lifetime: performance.now(),
	};
}

export function addHeadEffect(pony: Pony, entity: Entity) {
	const effect = mkLifetimeEntity(entity);
	timeoutArrRemove(
		pony.ponyState.headEffects.effects, effect, entity.animationTime || SECOND, true, () => {
			releaseEntity(effect.entity);
			calculateHasOfEffects(pony.ponyState.headEffects);
		});
	calculateHasOfEffects(pony.ponyState.headEffects);
}

export function addBodyEffect(pony: Pony, entity: Entity) {
	const effect = mkLifetimeEntity(entity);
	timeoutArrRemove(
		pony.ponyState.bodyEffects.effects, effect, entity.animationTime || SECOND, true, () => {
			releaseEntity(effect.entity);
			calculateHasOfEffects(pony.ponyState.bodyEffects);
		});
	calculateHasOfEffects(pony.ponyState.bodyEffects);
}


export function executeSwingAction(game: PonyTownGame, pony: Pony, inner = false) {
	if (!inner && pony === game.__player)
		return;

	const weapon = holdWeapons.get(pony.hold);
	if (weapon) {
		if (isMeleeWeapon(weapon)) {
			if (pony === game.__player) {
				game.vibrate(100);
			}
			game.audioEngine?.entityNoise.playOnEntity(pony, sample(MELEE_SOUNDS)!);
			setAnimationWithHeadTurn(pony, meleeSwing, 0, SECOND / 24 * 3);
			createSwingEffect(weapon, pony, game.paletteManager);
		}
	}
}


export function drawPonyEntity(
	batch: PaletteSpriteBatch, pony: Pony, drawOptions: DrawOptions, map: WorldMap
) {
	if (pony.discardBatch && pony.batch !== undefined) {
		batch.releaseBatch(pony.batch);
		pony.batch = undefined;
		pony.discardBatch = false;
	}

	if (pony.batch !== undefined) {
		batch.patchBatchDepth(pony.batch);
		batch.drawBatch(pony.batch);
	} else if (pony.__palettePonyInfo !== undefined || pony.__palettePonyInfo !== undefined) {
		let swimming = false;

		if (isSwimmingState(pony.animator.state)) {
			if (pony.animator.state === swimmingToFlying) {
				swimming = pony.animator.time < 0.4;
			} else {
				swimming = true;
			}
		}

		const createBatch = pony.vx === 0 && pony.vy === 0 && !swimming;
		const right = isFacingRight(pony);

		if (createBatch) {
			batch.startBatch();
		}

		batch.save();
		transformBatch(batch, pony);


		const options = pony.drawingOptions;
		options.flipped = right;
		options.selected = pony.selected === true;
		options.extra = pony.extra;
		options.toy = pony.toy;
		options.size = pony.size;
		options.swimming = swimming ? getSwimType(map, pony) : SwimType.None;
		options.shadow = !pony.swimming;
		options.gameTime = drawOptions.gameTime + pony.id * 0.1;

		options.shadowColor = drawOptions.shadowColor;

		const ponyState = pony.ponyState;
		drawPony(batch, pony.__palettePonyInfo! || pony.__palettePonyInfo, ponyState, 0, 0, options);

		if (
			isAnimationPlaying(pony.zzzEffect) || isAnimationPlaying(pony.sneezeEffect) ||
			isAnimationPlaying(pony.holdPoofEffect) || isAnimationPlaying(pony.heartsEffect) ||
			isAnimationPlaying(pony.drunkEffect) || isAnimationPlaying(pony.magicEffect) ||
			isAnimationPlaying(pony.confettiShootEffect)
		) {
			const { x, y } = getPonyHeadPosition(pony.ponyState, 0, 0);
			const right = isFacingRight(pony);
			const flip = right ? !ponyState.headTurned : ponyState.headTurned;
			batch.multiplyTransform(createHeadTransform(undefined, x, y, ponyState));
			drawAnimation(batch, pony.zzzEffect, 0, 0, WHITE, flip);
			drawAnimation(batch, pony.sneezeEffect, 0, 0, WHITE, flip);
			drawAnimation(batch, pony.holdPoofEffect, 0, 0, WHITE, flip);
			drawAnimation(batch, pony.confettiShootEffect, 0, 0, WHITE, flip);
			drawAnimation(batch, pony.heartsEffect, 0, 0, HEARTS_COLOR, flip);
			drawAnimation(batch, pony.drunkEffect, 0, 0, WHITE, flip);

			if (pony.magicEffect.currentAnimation !== undefined) {
				drawAnimation(batch, pony.magicEffect, 0, 0, pony.magicColor, flip);
				const sprite = sprites.magic3.frames[pony.magicEffect.frame];
				sprite && batch.drawSprite(sprite, WHITE, pony.heartsEffect.palette, 0, 0);
			}
		}

		batch.restore();

		if (createBatch) {
			pony.batch = batch.finishBatch();
			pony.lastX = toScreenX(pony.x);
			pony.lastY = toScreenYWithZ(pony.y, pony.z);
			pony.lastRight = right;
			pony.zzzEffect.dirty = false;
			pony.cryEffect.dirty = false;
			pony.sneezeEffect.dirty = false;
			pony.holdPoofEffect.dirty = false;
			pony.confettiShootEffect.dirty = false;
			pony.heartsEffect.dirty = false;
			pony.drunkEffect.dirty = false;
			pony.magicEffect.dirty = false;
			Object.assign(pony.lastState, ponyState);
			pony.lastState.headEffects = {
				hash: ponyState.headEffects.hash,
				effects: [...ponyState.headEffects.effects]
			};
			pony.lastState.bodyEffects = {
				hash: ponyState.bodyEffects.hash,
				effects: [...ponyState.bodyEffects.effects]
			};
		}
	}
}

export function calculateHasOfEffects(effect: EntityEffect) {
	let hash = 0;
	for (let i = 0; i < effect.effects.length; i++) {
		hash += (effect.effects[i].entity.type + (entities.length * i)) % ~(1 << 31);
	}
	effect.hash = hash;
}

const magickLightSizes = [
	0, 1.02, // fade-in
	0.97, 0.94, 0.91, 0.94, 0.97, 1.00, // loop
	0.97, 0.94, 0.91, // fade-out
];

export function drawPonyEntityLight(batch: SpriteBatch, pony: Pony, options: DrawOptions) {
	const ponyState = pony.ponyState;
	const holding = ponyState.holding;
	const gunHolding = ponyState.holding;
	const drawHolding = holding !== undefined && holding.drawLight !== undefined;
	const drawHoldingGun = gunHolding !== undefined && gunHolding.drawLight !== undefined;
	const drawMagic = pony.magicEffect.currentAnimation !== undefined;
	const draw = drawHolding || drawMagic;

	if (draw) {
		batch.save();
		transformBatch(batch, pony);
		const { x, y } = getPonyHeadPosition(ponyState, 0, 0);
		batch.multiplyTransform(createHeadTransform(undefined, x, y, ponyState));

		if (drawHolding) {
			holding!.x = toWorldX(holding!.pickableX!);
			holding!.y = toWorldY(holding!.pickableY!);
			holding!.drawLight!(batch, options);
		}
		if (drawHoldingGun) {
			gunHolding!.x = toWorldX(gunHolding!.pickableX!);
			gunHolding!.y = toWorldY(gunHolding!.pickableY!);
			gunHolding!.drawLight!(batch, options);
		}

		if (drawMagic) {
			const size = 200 * (magickLightSizes[pony.magicEffect.frame] || 0);
			batch.drawImage(WHITE, -1, -1, 2, 2, 30 - size / 2, 27 - size / 2, size, size);
		}

		batch.restore();
	}
}

export function drawPonyEntityLightSprite(batch: SpriteBatch, pony: Pony, options: DrawOptions) {
	const ponyState = pony.ponyState;
	const holding = ponyState.holding;
	const holdingGun = ponyState.holdingGun;
	const drawHolding = holding !== undefined && holding.drawLightSprite !== undefined;
	const drawHoldingGun = holdingGun !== undefined && holdingGun.drawLightSprite !== undefined;
	// const drawMagic = pony.magicEffect.currentAnimation !== undefined;
	const draw = drawHolding; // || drawMagic;

	if (draw) {
		batch.save();
		transformBatch(batch, pony);
		const { x, y } = getPonyHeadPosition(ponyState, 0, 0);
		batch.multiplyTransform(createHeadTransform(undefined, x, y, ponyState));

		if (drawHolding) {
			holding!.x = toWorldX(holding!.pickableX!);
			holding!.y = toWorldY(holding!.pickableY!);
			holding!.drawLightSprite!(batch, options);
		}
		if (drawHoldingGun) {
			holdingGun!.x = toWorldX(holdingGun!.pickableX!);
			holdingGun!.y = toWorldY(holdingGun!.pickableY!);
			holdingGun!.drawLightSprite!(batch, options);
		}


		// if (drawMagic) {
		// 	const frame = pony.magicEffect.frame;
		// 	const sprite = sprites.magic2_light.frames[frame];
		// 	batch.drawSprite(sprite, WHITE, 0, 0);
		// }

		batch.restore();
	}
}

function getWalkType(speed: number) {
	// switch (speed) {
	// 	case PONY_SPEED_WALK:
	// 		return walking;
	// 	case PONY_SPEED_SPRINT:
	// 		return trotting;
	// }
	return PONY_SPEED_TROT <= speed ? trotting : walking;
}

export function flagsToState(
	state: EntityState, movingSpeed: number, isSwimming: boolean
): AnimatorState<BodyAnimation> {
	const ponyState = state & EntityState.PonyStateMask;
	if (isSwimming) {
		return swimming;
	} else if (movingSpeed) {
		if (ponyState === EntityState.PonyFlying) {
			return flying;
		} else {
			return getWalkType(movingSpeed);
		}
	} else {
		switch (ponyState) {
			case EntityState.PonyStanding: return standing;
			case EntityState.PonyWalking: return walking;
			case EntityState.PonyTrotting: return trotting;
			case EntityState.PonySprinting: return trotting;
			case EntityState.PonySitting: return sitting;
			case EntityState.PonyLying: return lying;
			case EntityState.PonyFlying: return hovering;
			case EntityState.PonyDrunkStanding: return drunkStanding;
			case EntityState.PonyDrunkSitting: return drunkSitting;
			case EntityState.PonyJumping: return jumping;
			default:
				throw new Error(`Invalid pony state (${ponyState})`);
		}
	}
}

export function updatePonyEntity(pony: Pony, delta: number, gameTime: number, safe: boolean) {
	// update state
	const state = pony.ponyState;
	const walking = Math.abs(pony.vx) > Math.abs(pony.vy) ? pony.vx : pony.vy ;

	const animationState = flagsToState(pony.state, Math.abs(walking), pony.swimming);

	if (pony.inTheAirDelay > 0) {
		pony.inTheAirDelay -= delta;
	}

	if (pony.doAction !== DoAction.None) {
		switch (pony.doAction) {
			case DoAction.Boop:
				setAnimatorState(pony.animator, toBoopState(animationState) || animationState);
				break;
			case DoAction.Swing:
				setAnimatorState(pony.animator, swinging);
				break;
			case DoAction.HoldPoof:
				playAnimation(pony.holdPoofEffect, holdPoofAnimation);
				break;
			case DoAction.PresentPoof:
				playAnimation(pony.holdPoofEffect, presentOpenAnimation);
				break;
			case DoAction.ConfettiShoot:
				playAnimation(pony.confettiShootEffect, confettiShootAnimation);
				break;
			case DoAction.Kiss:
				setAnimatorState(pony.animator, toKissState(animationState) || animationState);
				break;
			default:
				if (DEVELOPMENT) {
					console.error(`Invalid DoAction: ${pony.doAction}`);
				}
		}

		pony.doAction = DoAction.None;
	} else {
		setAnimatorState(pony.animator, animationState);
	}

	// head
	pony.headTime += delta;

	if (pony.headAnimation !== undefined) {
		const frame = Math.floor(pony.headTime * pony.headAnimation.fps);

		if (frame >= pony.headAnimation.frames.length && !pony.headAnimation.loop) {
			pony.headAnimation = undefined;
			state.headAnimationFrame = 0;
		} else {
			state.headAnimationFrame = frame % pony.headAnimation.frames.length;
		}
	}

	if (state.headAnimation !== pony.headAnimation) {
		state.headAnimation = pony.headAnimation;

		if (pony.headAnimation === sneeze) {
			playAnimation(pony.sneezeEffect, sneezeAnimation);
		}
	}

	// effects / expressions
	if (pony.currentExpression !== pony.expr) {
		updatePonyExpression(pony, pony.expr, safe);
	}

	if ((pony.state & EntityState.Magic) !== 0) {
		playAnimation(pony.magicEffect, magicAnimation);
	} else {
		playAnimation(pony.magicEffect, undefined);
	}

	updateAnimation(pony.zzzEffect, delta);
	updateAnimation(pony.cryEffect, delta);
	updateAnimation(pony.sneezeEffect, delta);
	updateAnimation(pony.holdPoofEffect, delta);
	updateAnimation(pony.confettiShootEffect, delta);
	updateAnimation(pony.heartsEffect, delta);
	updateAnimation(pony.drunkEffect, delta);
	updateAnimation(pony.magicEffect, delta);

	// holding
	const holdingUpdated =
		state.holding !== undefined &&
		state.holding.update !== undefined &&
		state.holding.update(delta, gameTime);

	const holdingGunUpdated =
		state.holdingGun !== undefined &&
		state.holdingGun.update !== undefined &&
		state.holdingGun.update(delta, gameTime);

	const headEffects = updateEffects(state.headEffects.effects, delta, gameTime);
	const bodyEffects = updateEffects(state.bodyEffects.effects, delta, gameTime);
	const updatedEffects = headEffects ||  bodyEffects;

	// blink
	pony.blinkTime += delta;

	if ((pony.blinkTime - pony.nextBlink) > 1) {
		pony.nextBlink = pony.blinkTime + Math.random() * 2 + 3;
	}

	// update animator
	updateAnimator(pony.animator, delta);

	// update state
	const blinkFrame = Math.floor((pony.blinkTime - pony.nextBlink) * blinkFps);
	state.blinkFrame = blinkFrame < BLINK_FRAMES.length ? BLINK_FRAMES[blinkFrame] : 1;
	state.headTurned = (pony.state & EntityState.HeadTurned) !== 0;

	state.animation = getAnimation(pony.animator) || stand;
	state.animationFrame = getAnimationFrame(pony.animator);

	// randomize animator time at startup
	if (!pony.initialized) {
		pony.initialized = true;
		updateAnimator(pony.animator, Math.random() * 2);
	}

	// discard batch if outdated
	if (pony.batch !== undefined) {
		const options = pony.drawingOptions;
		const right = isFacingRight(pony);

		if (
			holdingUpdated || updatedEffects || holdingGunUpdated ||
			toScreenX(pony.x) !== pony.lastX || toScreenYWithZ(pony.y, pony.z) !== pony.lastY ||
			pony.lastRight !== right || pony.zzzEffect.dirty || pony.cryEffect.dirty ||
			pony.sneezeEffect.dirty || pony.holdPoofEffect.dirty || pony.heartsEffect.dirty ||
			pony.magicEffect.dirty || pony.confettiShootEffect.dirty || pony.drunkEffect.dirty ||
			options.flipped !== right || options.selected !== pony.selected ||
			options.extra !== pony.extra || options.toy !== pony.toy ||
			options.toy !== pony.toy ||
			options.gun !== pony.gun ||
			state.muzzleFlashesMouth.length || state.muzzleFlashesBattleSaddle || pony.posAnimator?.x || pony.posAnimator?.y ||
			!isStateEqual(pony.lastState, state)
		) {
			pony.discardBatch = true;
		}
	}

	updateHeadX(pony.ponyState, delta);
	updateFlashes(pony.ponyState, delta, gameTime);
	// update bounds
	const flying = isPonyFlying(pony);
	const flyingUpOrDown = isFlyingUpOrDown(pony.animator.state);
	const flyingOrFlyingUpOrDown = flying || flyingUpOrDown;

	updateWingOverride(state, pony, flyingOrFlyingUpOrDown, pony.__palettePonyInfo, delta);

	pony.rtBounds.bounds = flyingOrFlyingUpOrDown ? boundsFly : bounds;
	if (!pony.npc) {
		pony.rtBounds.interactBounds = flying ? interactBoundsFly : interactBounds;
	}
	pony.rtBounds.lightBounds = flyingOrFlyingUpOrDown ? lightBoundsFly : lightBounds;
	pony.rtBounds.lightSpriteBounds = flyingOrFlyingUpOrDown ? lightBoundsFly : lightBounds;
}

function updateHeadX(state: PonyState, delta: number) {
	if (state.headX === 0)
		return;
	state.headX -= delta * 5;
	if (state.headX < 0) {
		state.headX = 0;
	}
}


function updateEffects(entities: EntityEffectLifetime[], delta: number, gameTime: number) {
	return entities
		.map(e => e.entity.update !== undefined && e.entity.update(delta, gameTime))
		.some(e => e);
}


function updateHold(pony: Pony, holdKey: 'hold' | 'gun', stateKey: 'holding' | 'holdingGun', createEntity: (id?: number) => Entity | undefined) {
	const ponyState = pony.ponyState;
	if (pony[holdKey] && pony[holdKey] !== 0) {
		if (ponyState[stateKey] === undefined) {
			ponyState[stateKey] = createEntity(pony[holdKey]);
		} else if (ponyState[stateKey]!.type !== pony[holdKey]) {
			releaseEntity(ponyState[stateKey]!);
			ponyState[stateKey] = createEntity(pony[holdKey]);
		}
	} else if (ponyState[stateKey] !== undefined) {
		releaseEntity(ponyState[stateKey]!);
		ponyState[stateKey] = undefined;
	}
}

export function updatePonyHold(pony: Pony, game: PonyTownGame) {
	const ponyState = pony.ponyState;
	const hadLight = hasDrawLight(pony);
	const hadLightSprite = hasLightSprite(pony);

	updateHold(pony, 'hold', 'holding', id => id && createAnEntity(id!, 0, 0, 0, {}, pony.paletteManager, game) || undefined);
	updateHold(pony, 'gun', 'holdingGun', id => id && createAnEntity(getBattleSaddleEntity(id)!.type, 0, 0, 0, {}, pony.paletteManager, game) || undefined);


	const hasLight = hasDrawLight(pony);
	const hasLightSprite1 = hasLightSprite(pony);

	game.weaponHandler.updateGunHold(pony, ponyState.holding);
	addOrRemoveFromEntityList(game.__map.__entitiesLight, pony, hadLight, hasLight);
	addOrRemoveFromEntityList(game.__map.__entitiesLightSprite, pony, hadLightSprite, hasLightSprite1);
}

function filterExpression(expression: Expression) {
	const extra = expression.extra;
	const blush = hasFlag(extra, ExpressionExtra.Blush);

	if (
		blush ||
		hasFlag(extra, ExpressionExtra.Hearts) ||
		hasFlag(extra, ExpressionExtra.Cry) ||
		(getEyeOpenness(expression.left) === 0) ||
		(getEyeOpenness(expression.right) === 0)
	) {
		if (expression.muzzle === Muzzle.SmilePant || expression.muzzle === Muzzle.NeutralPant) {
			expression.muzzle = Muzzle.Neutral;
		}
	}

	if (
		blush ||
		expression.muzzle === Muzzle.SmilePant ||
		expression.muzzle === Muzzle.NeutralPant
	) {
		if (expression.leftIris === Iris.Up || expression.rightIris === Iris.Up) {
			expression.leftIris = Iris.Forward;
			expression.rightIris = Iris.Forward;
		}

		if (expression.muzzle === Muzzle.SmilePant) {
			expression.muzzle = Muzzle.SmileOpen;
		} else if (expression.muzzle === Muzzle.NeutralPant) {
			expression.muzzle = Muzzle.NeutralOpen2;
		}
	}

	if (blush) {
		if (expression.muzzle === Muzzle.SmileOpen2) {
			expression.muzzle = Muzzle.SmileOpen;
		} else if (expression.muzzle === Muzzle.FrownOpen) {
			expression.muzzle = Muzzle.ConcernedOpen;
		} else if (expression.muzzle === Muzzle.NeutralOpen2) {
			expression.muzzle = Muzzle.Oh;
		}
	}
}

function updatePonyExpression(pony: Pony, expr: number, safe: boolean) {
	const expression = decodeExpression(expr);
	pony.currentExpression = pony.expr;
	pony.ponyState.expression = expression;

	if (expression && safe) {
		filterExpression(expression);
	}

	const extra = (expression && expression.extra) || 0;

	if (hasFlag(extra, ExpressionExtra.Cry)) {
		playAnimation(pony.cryEffect, cryAnimation);
	} else if (hasFlag(extra, ExpressionExtra.Tears)) {
		playAnimation(pony.cryEffect, tearsAnimation);
	} else {
		playAnimation(pony.cryEffect, undefined);
	}

	if (hasFlag(extra, ExpressionExtra.Zzz)) {
		playOneOfAnimations(pony.zzzEffect, zzzAnimations);
	} else {
		playAnimation(pony.zzzEffect, undefined);
	}

	if (hasFlag(extra, ExpressionExtra.Hearts)) {
		playAnimation(pony.heartsEffect, heartsAnimation);
	} else {
		playAnimation(pony.heartsEffect, undefined);
	}

	if (hasFlag(extra, ExpressionExtra.Drunk)) {
		playAnimation(pony.drunkEffect, drunkAnimation);
	} else {
		playAnimation(pony.drunkEffect, undefined);
	}
}

function transformBatch(batch: SpriteBatch | PaletteSpriteBatch, entity: Entity) {
	batch.translate(toScreenX(entity.x), toScreenYWithZ(entity.y, entity.z));
	batch.scale(isFacingRight(entity) ? -1 : 1, 1);
}

function makeLightBounds({ x, y, w, h }: Rect) {
	return rect(x - lightExtentX, y - lightExtentY, w + lightExtentX * 2, h + lightExtentY * 2);
}

function drawFaceExtra(batch: PaletteSpriteBatch, pony: Pony) {
	if (isAnimationPlaying(pony.cryEffect)) {
		const flip = isFacingRight(pony) ? !pony.ponyState.headTurned : pony.ponyState.headTurned;
		const maxY = isPonyLying(pony) ? 62 : (isPonySitting(pony) ? 65 : 0);
		drawAnimation(batch, pony.cryEffect, 0, 0, WHITE, flip, maxY);
	}
}

function getSwimType(map: WorldMap, pony: Pony) {
	const tile = getTile(map, pony.x, pony.y);
	if (isSewerTile(tile)) {
		return SwimType.Sewer;
	} else if (isSwampTile(tile)) {
		if (map.type === MapType.Cave) {
			return SwimType.Radioactive;
		} else {
			return SwimType.Swamp;
		}
	}

	return SwimType.Normal;
}

export function updateHealthBar(entity: Entity, game: PonyTownGame, health: number) {
	const healthBar: Partial<HealthBar> = entity.healthBar || {
		numbers: [],
	};

	const max = entity.maxHealth ?? MAX_HEALTH;
	const newHealth = health;
	const oldHealth = healthBar.health ?? max;
	healthBar.diff = newHealth < oldHealth ? newHealth - oldHealth : Math.abs(oldHealth - newHealth);
	if (healthBar.diff !== 0) {
		healthBar.numbers!.push({
			time: 0,
			color: oldHealth > newHealth ? RED : GREEN,
			value: oldHealth > newHealth ? healthBar.diff.toString() : `+${healthBar.diff}`,
			offset: random(0, 45),
		});
	}
	if (entity.healthBar && oldHealth === newHealth) return;
	// if (oldHealth > newHealth) {
	// 	game.audioEngine.playOnEntity('damage_sound', entity.id, 100);
	// }
	healthBar.time = 0;
	healthBar.health = health;
	entity.healthBar = healthBar as HealthBar;
	if (includes(game.__map.__entitiesDrawable, entity)) {
		pushUniq(game.__map.__entitiesWithHealth, entity);
	}
	if (entity === game.__player) {
		game.onHealthUpdate.next([oldHealth, newHealth]);
	}
}

const wingOpenDefaultPattern = [0, 11, 12, 3, 4, 5];
const wingsOpenTypeOverrides: { [key: number]: number[] } = {
	2: [0, 11, 12, 3, 13, 14], // bat
	4: [0, 6, 7, 8, 9], // bug
};

function updateWingOverride(state: PonyState, pony: Pony, flying: boolean,
	paletteInfo: PalettePonyInfo | undefined, delta: number) {
	if (paletteInfo && (paletteInfo.wings?.type || paletteInfo?.rightAlarAppendage)) {
		const wingLeftPattern = wingsOpenTypeOverrides[paletteInfo.wings?.type || 0] ||
			wingOpenDefaultPattern;
		const wingRightPattern = wingsOpenTypeOverrides[paletteInfo.rightAlarAppendage?.type || 0] ||
			wingOpenDefaultPattern;
		const shouldAnimate = (pony.state & EntityState.OpenedWings) !== 0 && !flying;
		if (shouldAnimate || state.wingFrameOverride || state.wingFrameRightOverride) {
			pony.wingOverrideTime += delta;
			if (pony.wingOverrideTime > 0.1) {
				pony.wingOverrideTime = 0;
				const frameInt = shouldAnimate ? 1 : -1;
				const index = wingLeftPattern.indexOf(state.wingFrameOverride);
				const actualFrame = clamp(index + frameInt, 0, wingLeftPattern.length - 1);
				state.wingFrameOverride = wingLeftPattern[actualFrame];

				const indexRight = wingRightPattern.indexOf(state.wingFrameRightOverride);
				const actualFrameRight = clamp(indexRight + frameInt, 0, wingRightPattern.length - 1);
				state.wingFrameRightOverride = wingRightPattern[actualFrameRight];
			}
		}
	}
}

function updateFlashes(state: PonyState, delta: number, gameTime: number) {
	if (!state.muzzleFlashesMouth.length && !state.muzzleFlashesBattleSaddle.length)
		return;
	const updateFlash = (flash: MuzzleFlash) => {
		if (flash.entity.update) {
			flash.entity.update(delta, gameTime);
		}
	};
	for (const flash of state.muzzleFlashesMouth) {
		updateFlash(flash);
	}
	for (const flash of state.muzzleFlashesBattleSaddle) {
		updateFlash(flash);
	}
}
