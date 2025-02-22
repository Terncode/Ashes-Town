
import { isDrunk } from '../../common/entities/entityUtils';
import { expression, parseExpression } from '../../common/expressionUtils';
import { Expression, Eye, Muzzle } from '../../common/interfaces/interfaces';
import { saySystem } from '../chat';
import {
	togglePlayerLove, togglePlayerDrunk, togglePlayerSleep, togglePlayerCry,
	exprLock,
	getDrunkenness,
	setEntityExpression
} from '../playerUtils';
import { command } from './commandUtils';

export function createExpressionCommands() {
	return [
		command(['love', '<3'], '', '', ({ }, client, message) => togglePlayerLove(client, message)),
		command(['bubbles'], '', '', ({ }, client, message) => togglePlayerDrunk(client, message)),
		command(['sleep', 'zzz'], '', '', ({ }, client, message) => togglePlayerSleep(client, message)),
		command(['cry'], '', '', ({ }, client, message) => togglePlayerCry(client, message)),

		// expressions
		emote(['smile', 'happy'], expression(Eye.Neutral, Eye.Neutral, Muzzle.Smile)),
		emote(['frown'], expression(Eye.Neutral, Eye.Neutral, Muzzle.Frown)),
		emote(['angry'], expression(Eye.Angry, Eye.Angry, Muzzle.Frown)),
		emote(['sad'], expression(Eye.Sad, Eye.Sad, Muzzle.Frown)),
		emote(['thinking'], expression(Eye.Neutral, Eye.Frown2, Muzzle.Concerned)),

		command(['e'], '/e - set permanent expression', '', ({ }, client, message) => {
			if (exprLock(client) && isDrunk(getDrunkenness(client))) {
				saySystem(client, 'Unable to use this command while drunk');
				return;
			}
			client.pony.exprPermanent = parseExpression(message, true);
			setEntityExpression(client.pony, undefined, 0);
		}),

	];
}


function emote(names: string[], expr: Expression, timeout?: number, cancellable?: boolean) {
	return command(names, '', '', ({ }, client) => {
		if (exprLock(client) && isDrunk(getDrunkenness(client))) {
			saySystem(client, 'Unable to use this command while drunk');
			return;
		}
		setEntityExpression(client.pony, expr, timeout, cancellable);
	});
}
