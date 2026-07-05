import { DrawPonyOptions, NoDraw, PonyStateFlags, SwimType,
	HeadAnimation, Entity, Expression, PaletteSpriteBatch,
	EntityEffect, MuzzleFlash } from './interfaces/interfaces';
import { SHADOW_COLOR, blushColor } from './colors';
import { stand } from './ponyAnimations';

const defaultBlushColor = blushColor(0);

class PonyStateBase {
	animation = stand;
	animationFrame = 0;
	headAnimationFrame = 0;
	headTurned = false;
	headTilt = 0;
	headTurn = 0;
	blinkFrame = 0;
	wingFrameOverride = 0;
	wingFrameRightOverride = 0;
	blushColor = defaultBlushColor;
	flags = PonyStateFlags.None;
}

export class PonyState extends PonyStateBase {
	headEffects: EntityEffect = {
		hash: 0,
		effects: [],
	};
	bodyEffects: EntityEffect = {
		hash: 0,
		effects: [],
	};
	headX = 0;
	headAnimation: HeadAnimation | undefined = undefined;
	holding: Entity | undefined = undefined;
	holdingGun: Entity | undefined = undefined;
	muzzleFlashesMouth: MuzzleFlash[] = [];
	muzzleFlashesBattleSaddle: MuzzleFlash[] = [];
	expression: Expression | undefined = undefined;
	drawFaceExtra?: ((batch: PaletteSpriteBatch) => void) | undefined = undefined;
}

export function isStateEqual(a: PonyState, b: PonyState) {
	return a.animation === b.animation &&
		a.animationFrame === b.animationFrame &&
		a.headAnimation === b.headAnimation &&
		a.headAnimationFrame === b.headAnimationFrame &&
		a.headTurned === b.headTurned &&
		a.headTilt === b.headTilt &&
		a.headTurn === b.headTurn &&
		a.blinkFrame === b.blinkFrame &&
		a.blushColor === b.blushColor &&
		a.holding === b.holding &&
		a.holdingGun === b.holdingGun &&
		a.expression === b.expression &&
		a.headEffects.hash === b.headEffects.hash &&
		a.bodyEffects.hash === b.bodyEffects.hash &&
		a.drawFaceExtra === b.drawFaceExtra &&
		(a.wingFrameOverride) === (b.wingFrameOverride) &&
		(a.wingFrameRightOverride) === (b.wingFrameRightOverride) &&
		a.headX === b.headX &&
		a.flags === b.flags;
}

export function defaultDrawPonyOptions(): DrawPonyOptions {
	return {
		flipped: false,
		selected: false,
		shadow: false,
		extra: false,
		toy: 0,
		gun: 0,
		swimming: SwimType.None,
		bounce: false,
		shadowColor: SHADOW_COLOR,
		noEars: false,
		no: NoDraw.None,
		useAllHooves: false,
		gameTime: 0,
		size: 1,
	};
}
