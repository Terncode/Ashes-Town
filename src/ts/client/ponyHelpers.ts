import { BrowserSettings, DrawPonyOptions, EntityWorldState, Holiday, NoDraw, PonyObject, PonyState, PonyStateFlags, Season, SwimType } from '../common/interfaces';
import { SHADOW_COLOR, blushColor } from '../common/colors';
import { stand } from './ponyAnimations';
import { createAnEntity } from '../common/entities';
import { mockPaletteManager } from '../common/ponyInfo';
import { empty } from '../common/utils';

const defaultBlushColor = blushColor(0);

export function defaultPonyState(): PonyState {
	return {
		animation: stand,
		animationFrame: 0,
		headAnimation: undefined,
		headAnimationFrame: 0,
		headTurned: false,
		headTilt: 0,
		headTurn: 0,
		blinkFrame: 0,
		blushColor: defaultBlushColor,
		holding: undefined,
		expression: undefined,
		drawFaceExtra: undefined,
		muzzleFlashesMouth: [],
		flags: PonyStateFlags.None,
	};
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
		a.expression === b.expression &&
		a.muzzleFlashesMouth.length === b.muzzleFlashesMouth.length && // find better way to compare array
		a.drawFaceExtra === b.drawFaceExtra &&
		a.flags === b.flags;
}

export function defaultDrawPonyOptions(): DrawPonyOptions {
	return {
		flipped: false,
		selected: false,
		shadow: false,
		extra: false,
		toy: 0,
		swimming: SwimType.None,
		bounce: false,
		shadowColor: SHADOW_COLOR,
		noEars: false,
		no: NoDraw.None,
		useAllHooves: false,
		gameTime: 0,
	};
}

const mockWorldState: EntityWorldState = { season: Season.Spring, holiday: Holiday.None };

export function updateStateHeld(state: PonyState, browser: BrowserSettings, pony?: PonyObject, serverId?: string) {
	const charRenderHeld = browser.charRenderHeld === undefined ? true : browser.charRenderHeld;

	if (serverId && pony && pony.states && pony.states[serverId]) {
		const ponyState = pony.states[serverId];
		if(charRenderHeld) {
			if (state.holding?.type !== ponyState?.hold) {
				state.holding = ponyState?.hold ? createAnEntity(ponyState.hold, 0, 0, 0, empty, mockPaletteManager, mockWorldState) : undefined;
			}
		} else {
			state.holding = undefined;
		}
	} else {
		state.holding = undefined;
	}
}
