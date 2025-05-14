import { CreateEntityMethod, LocaleIndex, Point, Rect, WarpData, WarpPoint } from './interfaces/interfaces';
import { useLocale } from './localization';
import { goToMap, World } from '../server/world';
import { IClient, ServerMap } from '../server/serverInterfaces';
import { distance, randomPoint, removeItem } from './utils';
import { saySystem } from '../server/chat';
import { encodeIntractableInterface } from './encoders/interactableEncoder';
import { MapId } from './interfaces/adminInterfaces';

export interface Warp {
    from: WarpFrom[];
    to: WarpTo[];
}
export type WarpTo = (WarpCords | WarpLocation);

interface WarpBase {
    map: MapId;
    name: string | LocaleIndex;
    ref?: WarpFrom;
	disabled?: string | LocaleIndex;
}

interface WarpCords extends Rect, WarpBase {}
interface WarpLocation extends WarpBase {
    spawn: string;
}
export interface WarpFrom extends Point {
    map: ServerMap;
    trigger: CreateEntityMethod;
}

interface WarpDefinition {
    name: LocaleIndex | string;
    world: World;
    warps: Warp;
}

const definedWarps: WarpDefinition[] = [];

export function createWarp(warp: WarpDefinition) {
	const id = definedWarps.push(warp) - 1;

	for (const triggerPoint of warp.warps.from) {

		const triggerEntity = warp.world.addEntity(triggerPoint.trigger(triggerPoint.x, triggerPoint.y), triggerPoint.map);
		triggerEntity.trigger = (_, client) => {
			const warps: WarpData['warps'] = [];
			for (let i = 0; i < warp.warps.to.length; i++) {
				const warpPoint: WarpPoint = {
					id: i,
					name: useLocale(warp.warps.to[i].name, client.localization),
					selected: warp.warps.to[i].ref === triggerPoint,
				};
				if (warp.warps.to[i].disabled) {
					warpPoint.disabled = useLocale(warp.warps.to[i].disabled!, client.localization);
				}
				warps.push(warpPoint);
			}


			client.interactableInterface(encodeIntractableInterface({
				type: 'warp',
				data: {
					id,
					name: useLocale(warp.name, client.localization),
					warps,
				}
			}));
		};
		triggerEntity.preventSave = true;
	}

	return id;
}

export function createWarpFromPoint(map: ServerMap, x: number, y:number, entity: CreateEntityMethod): WarpFrom {
	return { map, x, y, trigger: entity };
}
export function createWarpToPoint(mapId: MapId, name: string | LocaleIndex, reactOrLocation: Rect | string): WarpTo {
	if (typeof reactOrLocation === 'string') {
		return { name, spawn: reactOrLocation, map:mapId };
	}
	return { ...reactOrLocation, map:mapId, name };
}

export function linkWarp(warpFrom: WarpFrom, warpTo: WarpTo) {
	warpTo.ref = warpFrom;
	return {from:warpFrom, to: warpTo };
}

export function warpInteraction(client: IClient, intractableId: number, id: number) {
	const warp = definedWarps[intractableId];
	const dist = 3;
	const un = 'Unavailable';
	if (!warp) {
		return saySystem(client, un);
	}

	const to = warp.warps.to[id];
	if (!to) {
		return saySystem(client, un);
	}
	if (to.disabled) {
		return saySystem(client, un);
	}

	const points = warp.warps.from.filter(w => w.map === client.map);
	if (!points.length) {
		return saySystem(client, un);
	}

	if (!points.some(w => distance(w, client.pony) < dist)) {
		return saySystem(client, un);
	}

	if (isLocationWarpTo(to)) {
		if (client.map.id !== to.map) {
			goToMap(warp.world, client, to.map, to.spawn);
		}
	} else {
		const map = warp.world.maps.find(m => m.id === to.map);
		if (map) {
			if (map !== client.map) {
				const { x, y } = randomPoint(to);
				warp.world.switchToMap(client, map, x, y);
			}
		} else {
			return saySystem(client, un);
		}
	}
}


function isLocationWarpTo(warp: WarpTo): warp is WarpLocation {
	return 'spawn' in warp;
}

export function destroyWarp(id: number) {
	const warp = definedWarps[id];
	if (warp) {
		removeItem(definedWarps, warp);
	}
}
