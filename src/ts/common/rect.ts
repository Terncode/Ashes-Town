import { Rect, Point, Sprite } from './interfaces/interfaces';
import { intersect } from './utils';

export function rect(x: number, y: number, w: number, h: number): Rect {
	return { x, y, w, h };
}

export function centerPoint(rect: Rect): Point {
	return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

export function copyRect(dst: Rect, src: Rect) {
	dst.x = src.x;
	dst.y = src.y;
	dst.w = src.w;
	dst.h = src.h;
}

export function withBorder({ x, y, w, h }: Rect, border: number) {
	return rect(x - border, y - border, w + border * 2, h + border * 2);
}

export function withPadding({ x, y, w, h }: Rect, top: number, right: number, bottom: number, left: number) {
	return rect(x - top, y - left, w + left + right, h + top + bottom);
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
	return intersect(a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h);
}

export function addRect(a: Rect, b: Rect) {
	const x = Math.min(a.x, b.x);
	const y = Math.min(a.y, b.y);

	a.w = Math.max(a.x + a.w, b.x + b.w) - x;
	a.h = Math.max(a.y + a.h, b.y + b.h) - y;
	a.x = x;
	a.y = y;
}

export function addRects(a: Rect, b: Rect): Rect {
	const x = Math.min(a.x, b.x);
	const y = Math.min(a.y, b.y);

	return {
		x, y,
		w: Math.max(a.x + a.w, b.x + b.w) - x,
		h: Math.max(a.y + a.h, b.y + b.h) - y,
	};
}

export function addRectSprite(rect: Rect, sprite: Sprite | undefined) {
	if (sprite && sprite.w && sprite.h) {
		if (rect.w === 0 || rect.h === 0) {
			rect.x = sprite.ox;
			rect.y = sprite.oy;
			rect.w = sprite.w;
			rect.h = sprite.h;
		} else {
			const x = Math.min(rect.x, sprite.ox);
			const y = Math.min(rect.y, sprite.oy);
			rect.w = Math.max(rect.x + rect.w, sprite.ox + sprite.w) - x;
			rect.h = Math.max(rect.y + rect.h, sprite.oy + sprite.h) - y;
			rect.x = x;
			rect.y = y;
		}
	}
}
