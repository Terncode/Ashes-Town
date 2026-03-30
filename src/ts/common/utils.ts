import { HttpErrorResponse } from '@angular/common/http';
import { lastValueFrom, Observable } from 'rxjs';
import { Point, Rect, Entity, Dict, AccountData, PrimitiveValues } from './interfaces/interfaces';
import { tileWidth, tileHeight, ROLES_ALLOW_JOINING_OFFLINE_SERVER } from './constants';
import { ACCESS_ERROR, NOT_FOUND_ERROR, OFFLINE_ERROR, PROTECTION_ERROR } from './errors';
import * as moment from 'moment';
import { Season, Holiday, SupporterDict, MapType } from './interfaces/commonInterfaces';

export const empty: Readonly<any> = Object.freeze({});
export const emptyArray: Readonly<any[]> = Object.freeze([]);

// enum

export function invalidEnum(value: never) {
	if (DEVELOPMENT) {
		throw new Error(`Invalid enum value: ${value}`);
	}
}

export function invalidEnumReturn<T>(value: never, ret: T): T {
	if (DEVELOPMENT && !TESTS) {
		throw new Error(`Invalid enum value: ${value}`);
	}

	return ret;
}

// date

export function fromDate(date: Date, duration: number): Date {
	date.setTime(date.getTime() + duration);
	return date;
}

export function fromNow(duration: number): Date {
	return fromDate(new Date(), duration);
}

export function compareDates(a?: Date, b?: Date) {
	return a ? (b ? a.getTime() - b.getTime() : 1) : (b ? -1 : 0);
}

export function maxDate(a?: Date, b?: Date) {
	return (compareDates(a, b) > 0 ? a : b) || a || b;
}

export function minDate(a?: Date, b?: Date) {
	return (compareDates(a, b) < 0 ? a : b) || a || b;
}

export function formatDuration(duration: number, ms = false) {
	const msValue =  Math.floor(duration % 1000);
	const s = Math.floor(duration / 1000) % 60;
	const m = Math.floor(duration / 60000) % 60;
	const h = Math.floor(duration / 3600000) % 24;
	const d = Math.floor(duration / 86400000);

	if (d > 0) {
		return h ? `${d}d ${h}h` : `${d}d`;
	} else if (h > 0) {
		return m ? `${h}h ${m}m` : `${h}h`;
	} else if (m > 0) {
		return s ? `${m}m ${s}s` : `${m}m`;
	} else if (s > 0) {
		return ms ? `${s}s ${msValue}ms` : `${s}s`;
	} else {
		return `${msValue}ms`;
	}
}

export function formatISODate(date: Date) {
	const year = date.getFullYear();
	const month = date.getMonth() + 1;
	const day = date.getDate();
	return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

export function parseISODate(value: string) {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	let day = 0;
	let month = 0;
	let year = 0;

	if (match) {
		year = parseInt(match[1], 10);
		month = parseInt(match[2], 10);
		day = parseInt(match[3], 10);
	}

	return { day, month, year };
}

export function createValidBirthDate(day: number, month: number, year: number) {
	const date = new Date(0);
	const currentYear = (new Date()).getFullYear();
	date.setFullYear(year, month - 1, day);

	if (
		date.getFullYear() === year && date.getMonth() === (month - 1) && date.getDate() === day &&
		year >= (currentYear - 120) && year < currentYear
	) {
		return date;
	} else {
		return undefined;
	}
}

// color

export function parseSpriteColor(str: string): number {
	return str === '0' ? 0 : (str.length === 6 ? (((parseInt(str, 16) << 8) | 0xff) >>> 0) : (parseInt(str, 16) >>> 0));
}

// numbers

export function clamp(value: number, min: number, max: number): number {
	return value > min ? (value < max ? value : max) : min;
}

export function sample<T>(array: T[]): T {
	return array[Math.floor(Math.random() * array.length)];
}

export function sampleSize<T>(array: T[], n: number): T[] {
	const length = array.length;
	n = n > length ? length : n;
	let index = -1;
	const lastIndex = length - 1;
	const result = array.slice();
	while (++index < n) {
	  const rand = index + Math.floor(Math.random() * (lastIndex - index + 1));
	  const value = result[rand];
	  result[rand] = result[index];
	  result[index] = value;
	}
	return result.slice(0, n);
}

type ObjectIterator<TObject, TResult> = (value: TObject[keyof TObject], key: string, collection: TObject) => TResult;
export function mapValues<T extends object, TResult>(obj: any, callback: ObjectIterator<T, TResult>) {
	const result: any = {};

	Object.keys(obj).forEach((key) => {
		result[key] = callback(obj[key], key, obj);
	});
	return result as TResult;
}

export function random(lower: number, upper = 1, floating = false) {
	if (lower > upper) {
	  const temp = lower;
	  lower = upper;
	  upper = temp;
	}
	if (floating) {
		return lower + Math.random() * (upper - lower);
	}
	return lower + Math.floor(Math.random() * (upper - lower + 1));
}


export function lerp(a: number, b: number, t: number) {
	return a + t * (b - a);
}

export function normalize(x: number, y: number): Point {
	const d = Math.sqrt(x * x + y * y);
	return { x: x / d, y: y / d };
}

export function computeCRC(colors: Uint32Array): number {
	let crc = 0;

	for (let i = 0; i < colors.length; i++) {
		crc ^= colors[i];

		for (let j = 0; j < 8; j++) {
			crc = (crc & 1) ? ((crc >>> 1) ^ 0x82f63b78) : (crc >>> 1);
		}
	}

	return crc >>> 0;
}

function pCRC(crc: number, p: number) {
	for (let j = 0; j < 32; j++) {
		if (crc & 1) {
			crc = (crc >>> 1) ^ p;
		} else {
			crc >>>= 1;
		}
	}
	return crc;
}

export function entityCRC(id: number, type: number, accountId: string) {
	const p = 0xEDB88320;
	let crc = 0;

	crc ^= id;
	crc = pCRC(crc, p);
	crc ^= type;
	crc = pCRC(crc, p);

	for (let i = 0; i < accountId.length; i++) {
		let charCode = accountId.charCodeAt(i);

		for (let j = 0; j < 8; j++) {
			if ((crc & 1) ^ (charCode & 1)) {
				crc = (crc >>> 1) ^ p;
			} else {
				crc >>>= 1;
			}
			charCode >>>= 1;
		}
	}

	return Math.abs(crc % 0xFFFF) || 1;
}

export function computeFriendsCRC(friends: string[]) {
	if (!friends.length) {
		return 0;
	}

	friends.sort();
	const data = new Uint32Array(friends.length * 3);

	for (let i = 0; i < friends.length; i++) {
		const id = friends[i];
		data[i * 3] = parseInt(id.substr(0, 8), 16);
		data[i * 3 + 1] = parseInt(id.substr(8, 8), 16);
		data[i * 3 + 2] = parseInt(id.substr(16, 8), 16);
	}

	return computeCRC(data);
}

export function lerpColor(a: number[] | Float32Array, b: number[] | Float32Array, t: number) {
	a[0] = t * b[0] + (1 - t) * a[0];
	a[1] = t * b[1] + (1 - t) * a[1];
	a[2] = t * b[2] + (1 - t) * a[2];
	a[3] = t * b[3] + (1 - t) * a[3];
}

// common

export function toInt(value: any): number {
	return value | 0;
}

export function dispose<T extends { dispose(): void; }>(obj: T | undefined): undefined {
	obj && obj.dispose();
	return undefined;
}


export function cloneDeep<T>(obj: T): T {
	if (obj === null || typeof obj !== 'object') {
	  return obj;
	}

	if (Array.isArray(obj)) {
	  const cloneArr: T[] = [];
	  for (const item of obj) {
			cloneArr.push(cloneDeep(item));
	  }
	  return cloneArr as T;
	}

	const cloneObj: any = {};
	for (const key in obj) {
	  if (Object.prototype.hasOwnProperty.call(obj, key)) {
			cloneObj[key] = cloneDeep(obj[key]);
	  }
	}
	return cloneObj as T;
}


// enums

export function hasFlag(value: number | undefined, flag: number): boolean {
	return (value! & flag) === flag;
}

export function setFlag(value: number | undefined, flag: number, on: boolean): number {
	return (value! & ~flag) | (on ? flag : 0);
}

export function hasAnyFlag(value: number | undefined | void, anyFlag: number): boolean {
	return (value! & anyFlag) !== 0;
}


export function flagsToString(value: number, flags: { value: number; name: string; }[], none = 'None') {
	return flags
		.filter(flag => hasFlag(value, flag.value))
		.map(flag => flag.name).join(' | ') || none;
}

// collections

export function includes<T>(array: T[] | undefined, item: T): boolean {
	return array !== undefined && array.indexOf(item) !== -1;
}

export function array<T>(size: number, defaultValue: T) {
	const result: T[] = [];

	for (let i = 0; i < size; i++) {
		result.push(defaultValue);
	}

	return result;
}

export function repeat<T>(count: number, ...values: T[]): T[] {
	const result: T[] = [];

	for (let i = 0; i < count; i++) {
		result.push(...values);
	}

	return result;
}

export function times<T>(count: number, action: (index: number) => T) {
	const result: T[] = [];

	for (let i = 0; i < count; i++) {
		result.push(action(i));
	}

	return result;
}

export function last<T>(array: T[]): T | undefined {
	return array.length > 0 ? array[array.length - 1] : undefined;
}

export function flatten<T>(arrays: T[][]): T[] {
	return ([] as T[]).concat(...arrays);
}

export function at<T>(items: T[], index: any): T | undefined {
	return items[clamp(index | 0, 0, items.length - 1)];
}

export function att<T>(items: T[] | null | undefined, index: any): T | undefined {
	return items ? items[clamp(index | 0, 0, items.length - 1)] : undefined;
}

export function findById<U, T extends { id: U }>(items: T[], id: U): T | undefined {
	for (let i = 0; i < items.length; i++) {
		if (items[i].id === id) {
			return items[i];
		}
	}

	return undefined;
}

export function findIndexById<U, T extends { id: U }>(items: T[], id: U): number {
	for (let i = 0; i < items.length; i++) {
		if (items[i].id === id) {
			return i;
		}
	}

	return -1;
}

export function removeItem<T>(items: T[], item: T): boolean {
	const index = items.indexOf(item);

	if (index !== -1) {
		items.splice(index, 1);
		return true;
	} else {
		return false;
	}
}

export function removeItemFast<T>(items: T[], item: T): boolean {
	const index = items.indexOf(item);

	if (index !== -1) {
		items[index] = items[items.length - 1];
		items.pop();
		return true;
	} else {
		return false;
	}
}

export function removeById<U, T extends { id: U }>(items: T[], id: U): T | undefined {
	const index = findIndexById(items, id);

	if (index !== -1) {
		const item = items[index];
		items.splice(index, 1);
		return item;
	} else {
		return undefined;
	}
}

export function uniqById<T>(array: T[], uniqueKey: (self: T) => PrimitiveValues) {
	const seen = new Set<PrimitiveValues>();
	return array.filter(item => {
		const id = uniqueKey(item);
	  const isDuplicate = seen.has(id);
	  seen.add(id);
	  return !isDuplicate;
	});
}

export function arraysEqual<T>(a: T[], b: T[]): boolean {
	if (a.length !== b.length) {
		return false;
	}

	for (let i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) {
			return false;
		}
	}

	return true;
}

export function pushUniq<T>(array: T[], item: T) {
	const index = array.indexOf(item);

	if (index === -1) {
		array.push(item);
		return array.length;
	} else {
		return index + 1;
	}
}

export function createPlainMap<T>(values: Dict<T>): Dict<T> {
	return Object.keys(values).reduce((obj: Dict<T>, key: string) => (obj[key] = values[key], obj), Object.create(null));
}

// rects / points

export function point(x: number, y: number): Point {
	return { x, y };
}

export function contains(x: number, y: number, bounds: Rect, point: Point, z = 0): boolean {
	const bx = bounds.x / tileWidth + x;
	const by = (bounds.y / tileHeight + y) - z / tileHeight;
	const bw = bounds.w / tileWidth;
	const bh = bounds.h / tileHeight;
	return point.x > bx && point.x < bx + bw && point.y > by && point.y < by + bh;
}

export function containsPoint(dx: number, dy: number, rect: Rect, px: number, py: number): boolean {
	return pointInXYWH(px, py, rect.x + dx, rect.y + dy, rect.w, rect.h);
}

export function containsPointWitBorder(dx: number, dy: number, rect: Rect, px: number, py: number, border: number): boolean {
	return pointInXYWH(px, py, rect.x + dx - border, rect.y + dy - border, rect.w + border * 2, rect.h + border * 2);
}

export function pointInRect(x: number, y: number, rect: Rect) {
	return x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h;
}

export function pointInOrEdgeRect(x: number, y: number, rect: Rect) {
	return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function pointInXYWH(px: number, py: number, rx: number, ry: number, rw: number, rh: number) {
	return px > rx && px < rx + rw && py > ry && py < ry + rh;
}

export function randomPoint({ x, y, w, h }: Rect): Point {
	return {
		x: x + w * Math.random(),
		y: y + h * Math.random(),
	};
}

export function lengthOfXY(dx: number, dy: number): number {
	return Math.sqrt(dx * dx + dy * dy);
}

export function distanceXY(ax: number, ay: number, bx: number, by: number): number {
	return lengthOfXY(ax - bx, ay - by);
}

export function distanceSquaredXY(ax: number, ay: number, bx: number, by: number): number {
	const dx = ax - bx;
	const dy = ay - by;
	return dx * dx + dy * dy;
}

export function distance(a: Point, b: Point): number {
	return distanceXY(a.x, a.y, b.x, b.y);
}

export function entitiesIntersect(a: Entity, b: Entity): boolean {
	const aBounds = a.rtBounds.bounds;
	const bBounds = b.rtBounds.bounds;

	if (!aBounds || !bBounds) {
		return false;
	}

	const ax = a.x * tileWidth + aBounds.x;
	const ay = a.y * tileHeight + aBounds.y;
	const bx = b.x * tileWidth + bBounds.x;
	const by = b.y * tileHeight + bBounds.y;

	return intersect(ax, ay, aBounds.w, aBounds.h, bx, by, bBounds.w, bBounds.h);
}

export function collidersIntersect(ax: number, ay: number, a: Rect, bx: number, by: number, b: Rect): boolean {
	const axmin = Math.floor((ax + a.x) * tileWidth) | 0;
	const axmax = Math.ceil((ax + a.x + a.w) * tileWidth) | 0;
	const aymin = Math.floor((ay + a.y) * tileHeight) | 0;
	const aymax = Math.ceil((ay + a.y + a.h) * tileHeight) | 0;

	const bxmin = Math.floor((bx + b.x) * tileWidth) | 0;
	const bxmax = Math.ceil((bx + b.x + b.w) * tileWidth) | 0;
	const bymin = Math.floor((by + b.y) * tileHeight) | 0;
	const bymax = Math.ceil((by + b.y + b.h) * tileHeight) | 0;

	return axmin < bxmax && axmax > bxmin && aymin < bymax && aymax > bymin;
}

export function boundsIntersect(
	ax: number, ay: number, a: Rect | undefined, bx: number, by: number, b: Rect | undefined
): boolean {
	return !!(a && b && intersect(
		ax * tileWidth + a.x, ay * tileHeight + a.y, a.w, a.h,
		bx * tileWidth + b.x, by * tileHeight + b.y, b.w, b.h));
}

export function intersect(
	ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number
): boolean {
	return ax <= (bx + bw) && (ax + aw) >= bx && ay <= (by + bh) && (ay + ah) >= by;
}

// requests

export type RequestError = Error & { status?: number; text?: string; };

export function createError(status: number, data: string | { error: string; }): Error {
	if (status > 500 && status < 600) {
		return new Error(PROTECTION_ERROR);
		// } else if (status === 400) {
		// 	return new Error('Bad Request');
	} else if (status === 403) {
		return new Error(ACCESS_ERROR);
	} else if (status === 404) {
		return new Error(NOT_FOUND_ERROR);
	} else if (typeof data === 'string') {
		return new Error(data || OFFLINE_ERROR);
	} else {
		return new Error((data && data.error) || OFFLINE_ERROR);
	}
}

export function delay(timeout: number) {
	return new Promise<void>(resolve => setTimeout(resolve, timeout));
}

export function observableToPromise<T>(observable: Observable<T>) {
	return lastValueFrom(observable)
		.catch(({ status, error }: HttpErrorResponse) => {
			const text = error && error.text;

			try {
				error = JSON.parse(error);
			} catch { }

			const e: RequestError = createError(status || 0, error);
			e.status = status;
			e.text = text;
			throw e;
		}) as Promise<T>;
}

// other

function setTransformDefault(element: HTMLElement | undefined, transform: string) {
	if (element) {
		element.style.transform = transform;
	}
}

function setTransformSafari(element: HTMLElement | undefined, transform: string) {
	if (element) {
		(element.style as any).webkitTransform = transform;
	}
}

export const setTransform = (typeof document !== 'undefined' && 'transform' in document.body.style) ?
	setTransformDefault : setTransformSafari;

export class ObjectCache<T> {
	private cache: T[] = [];
	constructor(private limit: number, private ctor: () => T) {
	}
	get(): T {
		return this.cache.pop() || this.ctor();
	}
	put(item: T) {
		if (this.cache.length < this.limit) {
			this.cache.push(item);
		}
	}
}

export function bitmask(data: Uint8Array, key: number) {
	if (key) {
		for (let i = 0; i < data.length; i++) {
			data[i] = data[i] ^ key;
		}
	}

	return data;
}

export function isCommand(text: string) {
	return /^\//.test(text);
}

export function processCommand(text: string) {
	text = text.substr(1);
	const space = text.indexOf(' ');
	const command = (space === -1 ? text : text.substr(0, space)).trim() as string | undefined;
	const args = space === -1 ? '' : text.substr(space + 1).trim();
	return { command, args };
}

export function parseSeason(value?: string): Season | undefined {
	if (!value) return undefined;
	switch (value.toLowerCase()) {
		case 'spring': return Season.Spring;
		case 'summer': return Season.Summer;
		case 'autumn': return Season.Autumn;
		case 'winter': return Season.Winter;
		default: return undefined;
	}
}

export function parseMapType(value: string): MapType {
	switch (value) {
		case 'island': return MapType.Island;
		case 'house': return MapType.House;
		case 'cave': return MapType.Cave;
		case 'stable': return MapType.Stable;
		case 'sewers': return MapType.Sewers;
		case 'saloon': return MapType.Saloon;
		case 'interior': return MapType.Interior;
	}
	return MapType.None;
}
export function parseHoliday(value?: string): Holiday | undefined {
	if (!value) return undefined;
	switch (value.toLowerCase()) {
		case 'none': return Holiday.None;
		case 'halloween': return Holiday.Halloween;
		case 'christmas': return Holiday.Christmas;
		case 'newyears': return Holiday.NewYears;
		case 'stpatricks': return Holiday.StPatricks;
		case 'easter': return Holiday.Easter;
		default: return undefined;
	}
}

// events

export type AnyEvent = MouseEvent | PointerEvent | TouchEvent;

export function isTouch(e: AnyEvent): e is TouchEvent {
	return /^touch/i.test(e.type);
}

export function getButton(e: AnyEvent): number {
	return ('button' in e) ? (e.button || 0) : 0;
}

export function getX(e: AnyEvent): number {
	return ('touches' in e && e.touches.length > 0) ? e.touches[0].pageX : (e as any).pageX;
}

export function getY(e: AnyEvent): number {
	return ('touches' in e && e.touches.length > 0) ? e.touches[0].pageY : (e as any).pageY;
}

export function isKeyEventInvalid(e: KeyboardEvent) {
	return e.target && /^(input|textarea|select)$/i.test((<any>e.target).tagName);
}

export function assignAndClean(target: {[key: string]: any}, source: {[key: string]: any}) {
	const keys = Object.keys(target);
	const keysToRemove: string[] = [];

	for (const key of keys) {
		if (source[key] === undefined) {
			keysToRemove.push(key);
		}
	}

	Object.assign(target, source);
	for (const key of keysToRemove) {
		delete target[key];
	}
}

export function toFixed(number: number, decimals: number) {
	return parseFloat(number.toFixed(decimals));
}

// hacky way to write clipboard
export function writeClipboard(text: string) {
	const el = document.createElement('textarea');
	el.value = text;
	el.setAttribute('readonly', '');
	el.style.position = 'absolute';
	el.style.left = '-9999px';
	el.style.bottom = '-9999px';
	document.body.appendChild(el);
	el.select();
	el.setSelectionRange(0, text.length);
	const result = document.execCommand('copy');
	document.body.removeChild(el);
	return result;
}

export function getTimer(time: string): string | undefined {
	if (!time || new Date(time).toString() === 'Invalid Date') {
		return time;
	}
	if ((new Date().getTime()) > (new Date(time).getTime())) {
		return '';
	}

	return `Expires ${moment(time).fromNow()}`;
}

/* istanbul ignore next */
export function attachDebugMethod(name: string, method: any) {
	if (DEVELOPMENT) {
		if (SERVER) {
			if (typeof global !== 'undefined') {
				(global as any)[name] = method;
			}
		} else {
			if (typeof window !== 'undefined') {
				(window as any)[name] = method;
			}
		}
	}
}

/* istanbul ignore next */
export function attachDebugMethodToDebugger(method: () => void, getName: string | (() => string)) {
	if (DEVELOPMENT) {
		if (!SERVER) {
			if (!(window as any).runtimeDebugger) {
				(window as any).runtimeDebugger = [];
			}

			const runtimeDebugger: {name: number, fn?: () => string}[] = (window as any).runtimeDebugger;
			const name: (() => string) = typeof getName === 'string' ? () => getName : getName;
			const ref = {
				name: name(),
				fn: () => {
					method();
					ref.name = name();
				},
			};
			runtimeDebugger.push(ref as any);

		}
	}
}


export function animateVariable(ctl: number, anm: number, multiply: number, lowCamp = 0.1) {
	const dis = (Math.max(ctl, anm) - Math.min(ctl, anm)) * 0.01 || 0;
	if (dis < lowCamp)
		return ctl;

	multiply *= dis;
	if (ctl > anm) {
		anm += multiply;
		if (ctl < anm) {
			return ctl;
		}
		return anm;
	} else if (ctl < anm) {
		anm -= multiply;
		if (ctl > anm) {
			return ctl;
		}
		return anm;
	}
	return ctl;
}

export function getXandYFromDegrees(degrees: number, radius: number) {
	const radians = degrees * (Math.PI / 180);
	const x = Math.cos(radians) * radius;
	const y = Math.sin(radians) * radius;
	return point(x, y);
}

export function isNullUndefined(value: any): value is null | undefined {
	return (value === null || value === undefined);
}

export function getSupData<T>(data: SupporterDict<T>, level?: number): T {
	if (level !== undefined && level !== null) {
		return data[level] || data.default;
	}
	return data.default;
}

export function isErrorAlike(errorQuestionMark: unknown): errorQuestionMark is { message: string, stack?: string } {
	if (errorQuestionMark && typeof errorQuestionMark === 'object') {
		return 'message' in errorQuestionMark || 'stack' in errorQuestionMark;
	}
	return false;
}

export function randomBoolean() {
	return Math.random() > 0.5;
}

// Mutates the array
export function shuffle<A = any>(array: A[]) {
	return array.sort(() => randomBoolean() ? 1 : -1);
}

// Does not mutate the array
export function shuffleSafe<A = any>(array: A[]) {
	return shuffle([...array]);
}

export function sortSafe<A = any>(array: A[], sort: (a: A, b: A) => number = (a,b) => a > b ? 1 : -1) {
	return [...array].sort(sort);
}

export function stoppableIterator<T>(array: T[], cb: (item: T) => boolean) {
	for (let i = 0; i < array.length; i++) {
		if (cb(array[i])) {
			break;
		}
	}
}

export function stoppableIterator2D<T>(array: T[][], cb: (item: T) => boolean) {
	for (let i = 0; i < array.length; i++) {
		for (let j = 0; j < array.length; j++) {
			if (cb(array[i][j])) {
				break;
			}
		}
	}
}

// This function mutates array
export function deduplicateInPlace<A = any>(array: A[]): A[] {
	const monitoringSet = new Set<A>();
	const removes: A[] = [];
	for (let index = 0; index < array.length; index++) {
		const element = array[index];
		if (monitoringSet.has(element)) {
			removes.push(element);
		}
		monitoringSet.add(element);
	}
	for (const remove of removes) {
		removeItem(array, remove);
	}
	return array;
}

export function getSignature(account: AccountData) {
	const d = new Date();
	const day = d.getDate();
	const month = d.toLocaleString('default', { month: 'short' });
	const year = d.getFullYear();
	return `- ${account.name} ${day}-${month}-${year}`;
}


export async function bruteUniqueName(prefix: string, suffix: string, doseExist: (proposedName: string) => boolean | Promise<boolean>) {
	let i = -1;
	while (true) {
		const name = i === -1 ? prefix : `${prefix}-${i}`;
		i++;
		const actualName = `${name}${suffix}`;
		if (!(await doseExist(actualName))) {
			return actualName;
		}
	}
}


export function createFSSafeName(name: string): string {
	return name.replace(/[^0-9a-zA-Z.-]/g, '').slice(0, 255);
}

export function findClosestWord(input: string, dictionary: string[]): string | null {
	let closestWord = null;
	let maxSimilarity = 0;

	for (const word of dictionary) {
		const similarity = calcSimilarity(input, word);
		if (similarity > maxSimilarity) {
			maxSimilarity = similarity;
			closestWord = word;
		}
	}

	return closestWord;
}

function calcSimilarity(a: string, b: string): number {
	const setA = new Set<string>(a.split(''));
	const setB = new Set<string>(b.split(''));

	const size = Array.from(setA).filter(char => setB.has(char)).length;
	const unionSize = setA.size + setB.size - size;

	return size / unionSize;
}

export function isEmptyBounds(bounds: Rect) {
	return bounds.x === 0 && bounds.y === 0 && bounds.w === 0 && bounds.h === 0;
}

export function sumArray<T>(array: T[], number: (item: T) => number ) {
	return array.reduce((sum, current) => sum + number(current), 0);
}

export function ensureArray<T>(item: T | T[]) {
	return Array.isArray(item) ? item: [item];
}

export function timeoutArrRemove<T>(
	array: T[], item: T, timeout: number, fast = true, onRemove: () => void
) {
	array.push(item);
	setTimeout(() => {
		if (fast) {
			removeItemFast(array, item);
		} else {
			removeItem(array, item);
		}
		onRemove?.();
	}, timeout);
}

export function isServerActuallyOffline(online: boolean, roles?: string[]) {
	return !(online || ROLES_ALLOW_JOINING_OFFLINE_SERVER.some(e => roles?.includes(e)));
}

export function missingFunction<T = any>(any: T, ..._args: any[]): T {
	return any;
}
