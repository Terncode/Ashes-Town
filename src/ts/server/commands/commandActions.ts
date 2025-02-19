import { isDrunk } from '../../common/entities/entityUtils';
import { parseExpression } from '../../common/expressionUtils';
import { Action } from '../../common/interfaces/interfaces';
import { saySystem } from '../chat';
import { execAction, exprLock, getDrunkenness, playerBlush, setEntityExpression } from '../playerUtils';
import { World } from '../world';
import { command } from './commandUtils';

export function createActionCommands(world: World) {
	return [
		command(['turn'], '/turn - turn head', '', ({ world }, client, _, __, ___, settings) => {
			execAction(client, Action.TurnHead, settings, world);
		}),
		command(['boop', ')'], '/boop or /) - a boop', '', ({ }, client, message, _, __, settings) => {
			const expression = parseExpression(message, true);

			if (expression) {
				setEntityExpression(client.pony, expression, 800);
			}

			execAction(client, Action.Boop, settings, world);
		}),
		command(['drop'], '/drop - drop held item', '', ({ }, client, _, __, ___, settings) => {
			execAction(client, Action.Drop, settings, world);
		}),
		command(['remove', 'rrr', 'rm'], '/remove - remove held item', '', ({ }, client, _, __, ___, settings) => {
			execAction(client, Action.Remove, settings, world);
		}),
		command(['droptoy'], '/droptoy - drop held toy', '', ({ }, client, _, __, ___, settings) => {
			execAction(client, Action.DropToy, settings, world);
		}),
		command(['blush'], '', '', ({ }, client, message) => {
			if (exprLock(client) && isDrunk(getDrunkenness(client))) {
				saySystem(client, 'Unable to use this command while drunk');
				return;
			}
			playerBlush(client.pony, message);
		}),
		// actions
		action(['yawn'], Action.Yawn),
		action(['laugh', 'lol', 'haha', 'хаха', 'jaja'], Action.Laugh),
		action(['sneeze', 'achoo'], Action.Sneeze),
		action(['excite', 'tada'], Action.Excite),
		action(['nod', 'yes', 'da'], Action.Nod),
		action(['magic'], Action.Magic),
		action(['kiss'], Action.Kiss),

	];
}

function action(names: string[], action: Action) {
	return command(names, '', '', ({ world }, client, _, __, ___, settings) => {
		if (exprLock(client) && isDrunk(getDrunkenness(client))) {
			saySystem(client, 'Unable to use this action while drunk');
			return;
		}
		execAction(client, action, settings, world);
	});
}
