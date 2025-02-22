import { command } from './commandUtils';

export function createShouldNotBeCalledCommands() {
	return [
		command(['s', 'say'], '/s - say', '', shouldNotBeCalled),
		command(['c', 'ooc'], '/c - out of character text', '', shouldNotBeCalled),
		command(['p', 'party'], '/p - party chat', '', shouldNotBeCalled),
		command(['t', 'think'], '/t - thinking balloon', '', shouldNotBeCalled),
		command(['w', 'whisper'], '/w <name> - whisper to player', '', shouldNotBeCalled),
		command(['r', 'reply'], '/r - reply to whisper', '', shouldNotBeCalled),
		command(['shrug'], '/shrug - ¯\\_(ツ)_/¯', '', shouldNotBeCalled),
		command(['s1'], '', 'sup1', shouldNotBeCalled),
		command(['s2'], '', 'sup2', shouldNotBeCalled),
		command(['s3'], '', 'sup3', shouldNotBeCalled),
		command(['ss'], '/ss - supporter text', 'sup1', shouldNotBeCalled),
		command(['sit'], '/sit - sit down or stand up', '', shouldNotBeCalled),
		command(['lie', 'lay'], '/lie - lie down or sit up', '', shouldNotBeCalled),
		command(['fly'], '/fly - fly up or fly down', '', shouldNotBeCalled),
		command(['stand'], '/stand - stand up', '', shouldNotBeCalled),
		command(['open-wings', 'openwings', 'extend-wings', 'extendwings' ], '/open-wings - opens wings', '', shouldNotBeCalled),

	];
}


function shouldNotBeCalled() {
	throw new Error('Should not be called');
}
