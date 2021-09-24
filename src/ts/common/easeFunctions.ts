import { clamp } from './utils';

export function easeInCirc(percent: number): number {
	percent = clamp(percent, 0, 1);
	return Math.sqrt(1 - Math.pow(percent - 1, 2));
}

export function easeOutSine(percent: number): number {
	return Math.sin((percent * Math.PI) / 2);
}

export function linear(percent: number): number {
	return percent;
}

export const ease = {
	easeInCirc,
	easeOutSine,
	linear,
};

export type EaseStrings = keyof typeof ease;
