import { Point } from '@angular/cdk/drag-drop';
import { isEntityColliding } from '../../common/collision';
import { SECOND } from '../../common/constants';
import { createAnEntity, emptyOptions, snowballHeld, snowballHeld2 } from '../../common/entities';
import { isFacingRight, isPony } from '../../common/entities/entityUtils';
import { Pony } from '../../common/interfaces/interfaces';
import { setPaletteManager } from '../../common/paletteManager';
import { hitByItem, throwItem } from '../../common/ponyAnimations';
import { toWorldX, toWorldY } from '../../common/positionUtils';
import { PonyTownGame } from '../game';
import { setAnimationWithHeadTurn, updatePonyHold } from '../pony';
import { removeEntity, addEntity } from '../worldMap';
import { distance, ensureArray, point } from '../../common/utils';
import { getRegionGlobal, getRegionsAroundRegion } from '../../common/region';
import { isEntityInBoundsPoint } from '../../common/bounds';

interface IThrowableDef {
    pos: Point;
    lifetime: number;
    speed: number;
    arc: [number, number]
    disintegration?: IThrowableDisintegration;
}

interface IThrowableDisintegration {
    ground: number[];
    wall: number[];
    chr: number[];
}

const throwableEffect = new Map<number, IThrowableDef>();

class CreateThrowable {
	private types: number[];
	private x = 0;
	private y = 0;
	private lifetime = 1;
	private speed = 1;
	private arc: [number, number] = [1, 1];
	private effect: IThrowableDisintegration = {
		chr: [],
		ground: [],
		wall: []
	};

	constructor( types: number | number[]) {
		this.types = ensureArray(types);
	}
	setX(x: number) {
		this.x = x;
		return this;
	}
	setY(y: number) {
		this.y = y;
		return this;
	}
	setLifetime(time: number) {
		this.lifetime = time;
		return this;
	}
	setSpeed(time: number) {
		this.speed = time;
		return this;
	}
	setArc(arc: number, multiplayer: number) {
		this.arc[0] = arc;
		this.arc[1] = multiplayer;
		return this;
	}
	setEffectDisintegrateGround(effect: number | number[]) {
		this.effect.ground = ensureArray(effect);
		return this;
	}
	setEffectDisintegrateChr(effect: number | number[]) {
		this.effect.chr = ensureArray(effect);
		return this;
	}
	setEffectDisintegrateWall(effect: number | number[]) {
		this.effect.wall = ensureArray(effect);
		return this;
	}
	public register() {
		const template: IThrowableDef =  {
			pos: point(this.x, this.y),
			lifetime: this.lifetime,
			speed: this.speed,
			arc: this.arc,
			disintegration: this.effect
		};
		for (const type of this.types) {
			throwableEffect.set(type, template);
		}
		return template;
	}
}

new CreateThrowable([snowballHeld.type, snowballHeld2.type])
	.setX(13)
	.setY(30)
	.setLifetime(0.75)
	.setSpeed(4)
	.setArc(5, 3)
	.register();

export function executeSnowballThrow(game: PonyTownGame, pony: Pony) {
	const hold = pony.hold;

	if (hold) {
		const def = throwableEffect.get(hold);
		if (!def)
			return;

		const timeout = SECOND / 16;
		setAnimationWithHeadTurn(pony, throwItem, timeout, 400);
		let lifetime = def.lifetime;
		let age = 0;
		setTimeout(() => {
            pony.hold = 0;
            updatePonyHold(pony, game);
			// handle here if player looses connection or loses item the animation should not play
			const right = isFacingRight(pony);
			const yOffset = toWorldX(def.pos.x);
			const y = pony.y - toWorldY(def.pos.y);
			const x = pony.x + (right ? yOffset : -yOffset);
			const throwable = createAnEntity(hold, 0, x, y, emptyOptions, game.paletteManager, game);
			throwable.update = delta => {
				let target: Pony | undefined = undefined;
				age += delta;
				const sin = Math.sin((age * def.arc[0]) + def.arc[1]);
				throwable.x += (right ? delta : -delta) * def.speed;
				throwable.y = y + sin;
				const region = getRegionGlobal(game.__map, throwable.x, throwable.y);
				if (region) {
					getRegionsAroundRegion(region, game.__map, region => {
						for (let i = 0; i < region.entities.length; i++) {
							const entity = region.entities[i];
							if (entity !== pony && isPony(entity)) {
								if (isEntityInBoundsPoint(throwable, entity, 1)) {
									if (!target ||
                                        distance(entity, throwable) < distance(target, throwable))
									{
										target = entity;
										return true;
									}
								}
							}
						}
						return false;
					});
				}
				if (target) {
                    animateThrowHit(target);
					removeEntity(game.__map, throwable);
				} else {
					if (isEntityColliding(throwable.x, throwable.y, game.__map, true) && false) {
						removeEntity(game.__map, throwable);
					} else {
						if (age > lifetime) {
							removeEntity(game.__map, throwable);
						}
					}
				}
			};
			setPaletteManager(game.paletteManager);
			addEntity(game.__map, throwable);

		}, timeout + 400);
		//console.log(hold, throwable);
	}
	// const weapon = holdWeapons.get(pony.hold);
	// if (weapon) {
	// 	if (isMeleeWeapon(weapon)) {
	// 		if (pony === game.__player) {
	// 			game.vibrate(100);
	// 		}
	// 		game.audioEngine?.entityNoise.playOnEntity(pony, sample(MELEE_SOUNDS)!);
	// 		setSwingAnimation(pony);
	// 		createSwingEffect(weapon, pony, game.paletteManager);
	// 	}
	// }
}

function animateThrowHit(pony: Pony) {
    setAnimationWithHeadTurn(pony, hitByItem, 0, 400);
}
