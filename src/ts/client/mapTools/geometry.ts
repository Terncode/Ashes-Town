import { Point, Rect } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import { clamp } from '../../common/utils';

interface MapSize {
	width: number;
	height: number;
}

export interface WallSection {
	x: number;
	y: number;
	length: number;
	horizontal: boolean;
}

const WALL_TURN_DISTANCE = 0.75;

export function isInsideMap({ x, y }: Point, { width, height }: MapSize) {
	return x >= 0 && y >= 0 && x < width && y < height;
}

export function isInsideRect({ x, y }: Point, area: Rect) {
	return x >= area.x && y >= area.y && x < area.x + area.w && y < area.y + area.h;
}

export function getTileArea(from: Point, to: Point, map: MapSize): Rect {
	const fromX = clamp(Math.floor(from.x), 0, map.width - 1);
	const fromY = clamp(Math.floor(from.y), 0, map.height - 1);
	const toX = clamp(Math.floor(to.x), 0, map.width - 1);
	const toY = clamp(Math.floor(to.y), 0, map.height - 1);
	return rect(Math.min(fromX, toX), Math.min(fromY, toY), Math.abs(fromX - toX) + 1, Math.abs(fromY - toY) + 1);
}

export function getBrushArea(center: Point, size: number): Rect {
	const offset = Math.floor((size - 1) / 2);
	return rect(Math.floor(center.x) - offset, Math.floor(center.y) - offset, size, size);
}

export function getStrokePoints(from: Point, to: Point): Point[] {
	const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))));
	const points: Point[] = [];
	for (let i = 1; i <= steps; i++) {
		points.push({ x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps });
	}
	return points;
}

export function getWallEdge(point: Point, map: MapSize): WallSection {
	const x = clamp(Math.floor(point.x), 0, map.width - 1);
	const y = clamp(Math.floor(point.y), 0, map.height - 1);
	const dx = clamp(point.x - x, 0, 1);
	const dy = clamp(point.y - y, 0, 1);
	const closest = Math.min(dx, 1 - dx, dy, 1 - dy);

	if (closest === dy) {
		return { x, y, length: 1, horizontal: true };
	} else if (closest === 1 - dy) {
		return { x, y: y + 1, length: 1, horizontal: true };
	} else if (closest === dx) {
		return { x, y, length: 1, horizontal: false };
	} else {
		return { x: x + 1, y, length: 1, horizontal: false };
	}
}

export function getWallSection(from: Point, to: Point, map: MapSize): WallSection {
	const edge = getWallEdge(from, map);
	const dx = Math.abs(to.x - from.x);
	const dy = Math.abs(to.y - from.y);
	const horizontal = Math.max(dx, dy) < WALL_TURN_DISTANCE ? edge.horizontal : dx >= dy;

	const start = horizontal ? from.x : from.y;
	const end = horizontal ? to.x : to.y;
	const last = (horizontal ? map.width : map.height) - 1;
	const startCell = clamp(Math.floor(start), 0, last);
	const endCell = clamp(Math.floor(end), 0, last);
	const cell = Math.min(startCell, endCell);
	const length = Math.abs(startCell - endCell) + 1;

	if (horizontal) {
		const y = edge.horizontal ? edge.y : clamp(Math.round(from.y), 0, map.height);
		return { x: cell, y, length, horizontal };
	} else {
		const x = edge.horizontal ? clamp(Math.round(from.x), 0, map.width) : edge.x;
		return { x, y: cell, length, horizontal };
	}
}

export function isSameWallSection(a: WallSection, b: WallSection) {
	return a.x === b.x && a.y === b.y && a.length === b.length && a.horizontal === b.horizontal;
}

export function wallSectionContains(section: WallSection, edge: WallSection) {
	if (section.horizontal !== edge.horizontal)
		return false;

	return section.horizontal ?
		(section.y === edge.y && edge.x >= section.x && edge.x < section.x + section.length) :
		(section.x === edge.x && edge.y >= section.y && edge.y < section.y + section.length);
}
