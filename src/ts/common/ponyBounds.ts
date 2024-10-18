import { PONY_WIDTH, PONY_HEIGHT } from '../client/ponyUtils';
import { Rect } from './interfaces/interfaces';
import { rect } from './rect';

const flyY = 15;
const lightExtentX = 100;
const lightExtentY = 70;
export const emptyBounds = rect(0, 0, 0, 0);
export const ponyBounds = rect(-PONY_WIDTH / 2, -PONY_HEIGHT, PONY_WIDTH, PONY_HEIGHT + 5);
export const boundsFly = rect(ponyBounds.x, ponyBounds.y - flyY, ponyBounds.w, ponyBounds.h + flyY);
export const lightBounds = makeLightBounds(ponyBounds);
export const lightBoundsFly = makeLightBounds(boundsFly);
export const interactBounds = rect(-20, -50, 40, 50);
export const interactBoundsFly = rect(interactBounds.x, interactBounds.y - flyY, interactBounds.w, interactBounds.h);
Object.freeze(emptyBounds);

function makeLightBounds({ x, y, w, h }: Rect) {
	return rect(x - lightExtentX, y - lightExtentY, w + lightExtentX * 2, h + lightExtentY * 2);
}
