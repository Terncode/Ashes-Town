import { SECOND } from '../common/constants';
import { decodeExpression, encodeExpression } from '../common/encoders/expressionEncoder';
import { Expression, ExpressionExtra, Eye, Iris, Point, Pony } from '../common/interfaces/interfaces';
import { toScreenX, toScreenY } from '../common/positionUtils';
import { distanceXY, hasFlag, pushUniq, setFlag } from '../common/utils';
import { PonyTownGame } from './game';
import { getPonyEyesPosition } from './pony';
import { defaultExpression } from './ponyUtils';

const DOUBLE_TAP_TIME = 350;
const MOUSE_TAP_DISTANCE = 16;
const TOUCH_TAP_DISTANCE = 40;
const FACE_SIZE = 8;
const TOUCH_FACE_MARGIN = 16;

export const enum LookDirection {
	Forward = Iris.Forward,
	Up = Iris.Up,
	Down = Iris.Down,
	Left = Iris.Right,
	Right = Iris.Left,
	UpLeft = Iris.UpRight,
	UpRight = Iris.UpLeft,
	DownLeft = Left,
	DownRight = Right,
}

const directions = [
	LookDirection.Right, LookDirection.UpRight, LookDirection.Up, LookDirection.UpLeft,
	LookDirection.Left, LookDirection.DownLeft, LookDirection.Down, LookDirection.DownRight,
];

export function getLookDirection(dx: number, dy: number): LookDirection {
	const index = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4));
	return directions[(index + directions.length) % directions.length];
}

function hasVisibleIris(eye: Eye) {
	switch (eye) {
		case Eye.Neutral:
		case Eye.Neutral2:
		case Eye.Neutral3:
		case Eye.Neutral4:
		case Eye.Frown:
		case Eye.Frown2:
		case Eye.Frown3:
		case Eye.Sad:
		case Eye.Sad2:
		case Eye.Sad3:
		case Eye.Sad4:
		case Eye.Angry:
		case Eye.Angry2:
			return true;
		default:
			return false;
	}
}

function raiseEyelid(eye: Eye) {
	switch (eye) {
		case Eye.Neutral4: return Eye.Neutral3;
		case Eye.Frown3: return Eye.Frown2;
		case Eye.Sad3:
		case Eye.Sad4: return Eye.Sad2;
		case Eye.Angry2: return Eye.Angry;
		default: return eye;
	}
}

function lowerEyelid(eye: Eye) {
	switch (eye) {
		case Eye.Neutral3: return Eye.Neutral4;
		case Eye.Frown2: return Eye.Frown3;
		case Eye.Sad3: return Eye.Sad4;
		default: return eye;
	}
}

function lookWithEye(eye: Eye, iris: Iris, direction: LookDirection): [Eye, Iris] {
	if (!hasVisibleIris(eye))
		return [eye, iris];

	switch (direction) {
		case LookDirection.Forward:
			return [eye, iris === Iris.Shocked ? iris : Iris.Forward];
		case LookDirection.Up:
		case LookDirection.UpLeft:
		case LookDirection.UpRight:
			return [raiseEyelid(eye), direction as number];
		case LookDirection.Down:
			return [lowerEyelid(eye), direction as number];
		default:
			return [eye, direction as number];
	}
}

export function createLookExpression(expression: Expression, direction: LookDirection): Expression {
	if (hasFlag(expression.extra, ExpressionExtra.Zzz))
		return expression;

	const [left, leftIris] = lookWithEye(expression.left, expression.leftIris, direction);
	const [right, rightIris] = lookWithEye(expression.right, expression.rightIris, direction);
	return { ...expression, left, leftIris, right, rightIris };
}

function isSameFace(a: Expression | undefined, b: Expression) {
	return !!a && a.left === b.left && a.leftIris === b.leftIris && a.right === b.right && a.rightIris === b.rightIris &&
		a.muzzle === b.muzzle;
}

function getDefaultExpression({ __palettePonyInfo: info }: Pony): Expression {
	return {
		...defaultExpression,
		left: info?.eyeOpennessLeft || Eye.Neutral,
		right: info?.eyeOpennessRight || Eye.Neutral,
		muzzle: info?.muzzle || 0,
	};
}

export class LookController {
	private lastTap: (Point & { time: number; isLooking: boolean; }) | undefined = undefined;
	private pending: LookDirection | undefined = undefined;
	private base: number | undefined = undefined;
	private looks: number[] = [];
	private sent: number | undefined = undefined;
	private sentTime = 0;

	constructor(private game: PonyTownGame) {
	}

	update() {
		if (this.pending !== undefined) {
			this.look(this.pending);
		}
	}

	reset() {
		this.base = undefined;
		this.looks = [];
		this.sent = undefined;
		this.pending = undefined;
	}

	cancelTap() {
		this.lastTap = undefined;
	}

	tap({ x, y }: Point, position: Point) {
		if (this.game.settings.browser.disableTapToLook) {
			this.cancelTap();
			return;
		}

		const time = performance.now();
		const last = this.lastTap;
		const maxDistance = this.game.input.usingTouch ? TOUCH_TAP_DISTANCE : MOUSE_TAP_DISTANCE;
		const isLooking = !!last && (time - last.time) < DOUBLE_TAP_TIME &&
			(last.isLooking || distanceXY(x, y, last.x, last.y) < maxDistance);

		this.lastTap = { x, y, time, isLooking };

		if (isLooking) {
			this.lookAt(position);
		}
	}

	look(direction: LookDirection) {
		const player = this.game.__player;
		this.pending = undefined;

		if (!player || player.dead || !this.game.fullyLoaded)
			return;

		const current = this.getCurrent(player);
		const base = this.getBase(player);
		const baseExpression = decodeExpression(base);
		const expr = !baseExpression && direction === LookDirection.Forward ?
			base : encodeExpression(createLookExpression(baseExpression || getDefaultExpression(player), direction));

		if (expr === current)
			return;

		if (this.game.send(server => server.expression(expr) as any)) {
			if (this.base !== base) {
				this.base = base;
				this.looks = [player.expr];
			}

			pushUniq(this.looks, expr);
			this.setSent(expr);
		} else {
			this.pending = direction;
		}
	}

	toggleExtra(flag: ExpressionExtra) {
		const player = this.game.__player;

		if (!player || player.dead || !this.game.fullyLoaded)
			return;

		const current = this.getCurrent(player);
		const { extra } = decodeExpression(current) || defaultExpression;
		const withExtra = (expr: number) => {
			const face = getDefaultExpression(player);
			const changed = encodeExpression({ ...(decodeExpression(expr) || face), extra: setFlag(extra, flag, !hasFlag(extra, flag)) });
			return changed === encodeExpression(face) ? encodeExpression(undefined) : changed;
		};
		const base = withExtra(this.getBase(player));
		const expr = withExtra(current);

		if (this.game.send(server => server.expression(expr) as any)) {
			this.base = base;
			this.looks = [player.expr, current, expr];
			this.setSent(expr);
		}
	}

	private getCurrent(player: Pony) {
		return this.sent !== undefined && (performance.now() - this.sentTime) < SECOND ? this.sent : player.expr;
	}

	private setSent(expr: number) {
		this.sent = expr;
		this.sentTime = performance.now();
	}

	private lookAt(position: Point) {
		const player = this.game.__player!;
		const eyes = getPonyEyesPosition(player);
		const dx = toScreenX(position.x) - eyes.x;
		const dy = toScreenY(position.y) - eyes.y;
		const margin = this.game.input.usingTouch ? TOUCH_FACE_MARGIN / this.game.getPixelScale() : 0;
		const faceSize = FACE_SIZE * (player.size || 1) + margin;
		const isFace = Math.abs(dx) <= faceSize && Math.abs(dy) <= faceSize;
		this.look(isFace ? LookDirection.Forward : getLookDirection(dx, dy));
	}

	private getBase(player: Pony): number {
		const { expr } = player;

		if (this.base === undefined || expr === this.base || this.looks.includes(expr))
			return this.base ?? expr;

		const current = decodeExpression(expr);

		if (current && this.looks.some(look => isSameFace(decodeExpression(look), current))) {
			const base = decodeExpression(this.base) || getDefaultExpression(player);
			return encodeExpression({ ...base, extra: current.extra });
		}

		return expr;
	}
}
