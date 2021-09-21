import { PonyTownGame } from './game';

interface PlayEffectOptions {
	duration: number;
	strongMagnitude: number;
	weakMagnitude: number;
}
interface GamepadVibrate extends Gamepad {
	vibrationActuator?: {
		playEffect: (effect: 'dual-rumble', options: PlayEffectOptions) => Promise<void>;
	};
}

export function vibrate(game: PonyTownGame, duration: number) {
	if (!game.settings.browser.vibrate)
		return;

	if (!!navigator.vibrate) {
		navigator.vibrate(duration);
	}

	for (const gamepad of navigator.getGamepads()) {
		if (gamepad) {
			playEffect(gamepad, duration);
		}
	}
}

async function playEffect(gamepad: GamepadVibrate, duration: number) {
	return new Promise<void>(resolve => {
		if (!gamepad.vibrationActuator)
			return;

		gamepad.vibrationActuator.playEffect('dual-rumble', {
			duration,
			strongMagnitude: 1,
			weakMagnitude: 1
		}).catch((err: any) => console.log(err))
		.finally(() => resolve());
	});
}
