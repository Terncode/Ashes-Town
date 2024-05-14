import { mixBounds } from '../mixins';
import { registerMix, n } from '../register';

//bounds - prevents objects from spawning
export const dummy1x1 = registerMix(n('dummy1x1'), mixBounds(0, 0, 32 * 1, 24 * 1));
export const dummy1x2 = registerMix(n('dummy1x2'), mixBounds(0, 0, 32 * 1, 24 * 2));
export const dummy1x3 = registerMix(n('dummy1x3'), mixBounds(0, 0, 32 * 1, 24 * 3));
export const dummy1x4 = registerMix(n('dummy1x4'), mixBounds(0, 0, 32 * 1, 24 * 4));

export const dummy2x1 = registerMix(n('dummy2x1'), mixBounds(0, 0, 32 * 2, 24 * 1));
export const dummy2x2 = registerMix(n('dummy2x2'), mixBounds(0, 0, 32 * 2, 24 * 2));
export const dummy2x3 = registerMix(n('dummy2x3'), mixBounds(0, 0, 32 * 2, 24 * 3));
export const dummy2x4 = registerMix(n('dummy2x4'), mixBounds(0, 0, 32 * 2, 24 * 4));

export const dummy3x1 = registerMix(n('dummy3x1'), mixBounds(0, 0, 32 * 3, 24 * 1));
export const dummy3x2 = registerMix(n('dummy3x2'), mixBounds(0, 0, 32 * 3, 24 * 2));
export const dummy3x3 = registerMix(n('dummy3x3'), mixBounds(0, 0, 32 * 3, 24 * 3));
export const dummy3x4 = registerMix(n('dummy3x4'), mixBounds(0, 0, 32 * 3, 24 * 4));

export const dummy4x1 = registerMix(n('dummy4x1'), mixBounds(0, 0, 32 * 4, 24 * 1));
export const dummy4x2 = registerMix(n('dummy4x2'), mixBounds(0, 0, 32 * 4, 24 * 2));
export const dummy4x3 = registerMix(n('dummy4x3'), mixBounds(0, 0, 32 * 4, 24 * 3));
export const dummy4x4 = registerMix(n('dummy4x4'), mixBounds(0, 0, 32 * 4, 24 * 4));
