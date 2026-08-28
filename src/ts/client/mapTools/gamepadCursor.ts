import { Camera, PaletteSpriteBatch, Point } from '../../common/interfaces/interfaces';
import { BLACK, WHITE } from '../../common/colors';
import { tileWidth } from '../../common/constants';
import { isFacingRight } from '../../common/entities/entityUtils';
import { toScreenX, toScreenY } from '../../common/positionUtils';
import { clamp, point } from '../../common/utils';
import { PonyTownGame } from '../game';
import { KeyString, UserInput } from '../input/input';
import { PointerTracker } from './pointerTracker';

const CURSOR_SPEED = 600;
const CURSOR_SIZE = 5;

export class GamepadCursor {
	private position: Point | undefined = undefined;
	private handledKeys = new Set<string>();

	constructor(private game: PonyTownGame, private pointer: PointerTracker) {
		game.input.gamepadHandler = (key, value) => this.handleKey(key, value);
	}

	get isActive() {
		return this.game.input.usingGamepad && (this.game.mapTools.isActive || this.game.editor.hasPreview);
	}

	update(delta: number) {
		if (!this.isActive) {
			this.position = undefined;
			return;
		}

		const { input, canvas } = this.game;
		const { x, y } = this.position || this.getStartingPosition();
		this.position = point(
			clamp(x + input.axis2X * CURSOR_SPEED * delta, 0, canvas ? canvas.clientWidth - 1 : 0),
			clamp(y + input.axis2Y * CURSOR_SPEED * delta, 0, canvas ? canvas.clientHeight - 1 : 0));
		input.setValue(UserInput.MOUSE_X, Math.floor(this.position.x));
		input.setValue(UserInput.MOUSE_Y, Math.floor(this.position.y));
	}

	draw(batch: PaletteSpriteBatch, camera: Camera) {
		if (this.position) {
			const scale = this.game.getPixelScale();
			const x = Math.floor(camera.x + this.position.x / scale);
			const y = Math.floor(camera.actualY + this.position.y / scale);
			batch.drawRect(BLACK, x - CURSOR_SIZE - 1, y - 1, CURSOR_SIZE * 2 + 3, 3);
			batch.drawRect(BLACK, x - 1, y - CURSOR_SIZE - 1, 3, CURSOR_SIZE * 2 + 3);
			batch.drawRect(WHITE, x - CURSOR_SIZE, y, CURSOR_SIZE * 2 + 1, 1);
			batch.drawRect(WHITE, x, y - CURSOR_SIZE, 1, CURSOR_SIZE * 2 + 1);
		}
	}

	private getStartingPosition() {
		const player = this.game.__player;
		const camera = this.game.camera.animator;
		const scale = this.game.getPixelScale();

		if (!player)
			return point(0, 0);

		const offset = tileWidth * (isFacingRight(player) ? 1.5 : -1.5);
		return point((toScreenX(player.x) + offset - camera.x) * scale, (toScreenY(player.y) - camera.actualY) * scale);
	}

	private handleKey(key: string, value: number) {
		if (!value) {
			if (key === KeyString.GAMEPAD_BUTTON_A && this.handledKeys.has(key)) {
				this.pointer.setDown(false);
			}
			return this.handledKeys.delete(key);
		}

		if (this.isActive && this.press(key)) {
			this.handledKeys.add(key);
			return true;
		}

		return false;
	}

	private press(key: string) {
		const { mapTools } = this.game;

		switch (key) {
			case KeyString.GAMEPAD_BUTTON_A:
				if (this.position) {
					this.pointer.setDown(true);
				}
				return true;
			case KeyString.GAMEPAD_BUTTON_B:
				return mapTools.cancel();
			case KeyString.GAMEPAD_BUTTON_Y:
				mapTools.nextVariant();
				return true;
			case KeyString.GAMEPAD_BUTTON_L1:
			case KeyString.GAMEPAD_BUTTON_L2:
				mapTools.nextItem(true);
				return true;
			case KeyString.GAMEPAD_BUTTON_R1:
			case KeyString.GAMEPAD_BUTTON_R2:
				mapTools.nextItem(false);
				return true;
			case KeyString.GAMEPAD_BUTTON_LEFT:
				mapTools.undoRedo(false);
				return true;
			case KeyString.GAMEPAD_BUTTON_RIGHT:
				mapTools.undoRedo(true);
				return true;
			default:
				return false;
		}
	}
}
