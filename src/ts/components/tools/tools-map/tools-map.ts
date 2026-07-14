import { Component, OnInit, ElementRef, ViewChild, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { disableImageSmoothing, createCanvas } from '../../../common/canvasUtils';
import { tileHeight, tileWidth, REGION_SIZE } from '../../../common/constants';
import { faHome } from '../../../client/icons';
import { updateMap, createWorldMap, setRegion, setTile } from '../../../client/worldMap';
import {
	DrawOptions, defaultDrawOptions, EntityFlags, Entity, WorldMap, MapFlags, Point
} from '../../../common/interfaces/interfaces';
import { drawCanvas } from '../../../graphics/contextSpriteBatch';
import { paletteSpriteSheet } from '../../../generated/sprites';
import { createRegion } from '../../../common/region';
import { deserializeTilesFromString } from '../../../common/compress';
import { createTileSets, getTile } from '../../../common/tileUtils';
import { createCamera } from '../../../common/camera';
import { isCritter } from '../../../common/entities/entityUtils';
import {
	createAnEntity, cloud, pony, apple, apple2, orange, orange2, candy, gift1, gift2, appleGreen, appleGreen2, sewersVoidDev, stableDoor
} from '../../../common/entities';
//import { drawMap } from '../../../client/draw';
import { includes, observableToPromise, hasFlag, point } from '../../../common/utils';
import { getShadowColor, HOUR_LENGTH, createLightData } from '../../../common/timeUtils';
import { StorageService } from '../../services/storageService';
import { getTileColor } from '../../../common/colors';
import { colorToCSS } from '../../../common/color';
import { saveCanvas } from '../../../client/saveAs';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { Season, MapType, Holiday } from '../../../common/interfaces/commonInterfaces';
import { mockPaletteManager } from '../../../common/paletteManager';

export interface ToolsMapOtherInfo {
	season: Season;
	entities: { type: number; x: number; y: number; order: number; id: number; }[];
}

export interface ToolsMapInfo {
	width: number;
	height: number;
	defaultTile: number;
	tiles?: string;
	type: MapType;
	info: ToolsMapOtherInfo;
}

@Component({
	selector: 'tools-map',
	templateUrl: 'tools-map.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ToolsMap implements OnInit {
	readonly homeIcon = faHome;
	lastMouseDown?: Point;
	@ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;
	@ViewChild('container', { static: true }) container!: ElementRef<HTMLDivElement>;
	maps: string[] = [];
	selectedMap = 'main';
	grid = false;
	private map?: WorldMap;
	private info?: ToolsMapOtherInfo;
	constructor(private http: HttpClient, private storage: StorageService) { }
	get scale() {
		return this.storage.getInt('tools-map-scale') || 1;
	}
	set scale(value) {
		this.storage.setInt('tools-map-scale', value);
	}
	get type() {
		return this.storage.getItem('tools-map-type') || 'regular';
	}
	set type(value) {
		this.storage.setItem('tools-map-type', value);
	}
	async ngOnInit() {
		await loadAndInitSpriteSheets();
		await this.fetchList();
		await this.fetch();
	}
	setType(type: string) {
		this.type = type;
		this.redraw();
	}
	async fetchList() {
		this.maps = await observableToPromise(this.http.get<string[]>('/api-tools/maps'));
	}
	fetch() {
		this.http.get<ToolsMapInfo>('/api-tools/map', { params: { map: this.selectedMap } }).subscribe(map => {
			this.info = map.info;

			const regionsX = map.width / REGION_SIZE;
			const regionsY = map.height / REGION_SIZE;
			const { type, defaultTile } = map;

			this.map = createWorldMap({ type, flags: MapFlags.None, defaultTile, regionsX, regionsY, tileChangeRange: 0, minimap: {name: 'main', regionsX: 0, regionsY: 0}});
			const tiles = deserializeTilesFromString(map.tiles!);

			for (let y = 0, i = 0; y < regionsX; y++) {
				for (let x = 0; x < regionsX; x++ , i++) {
					setRegion(this.map, x, y, createRegion(x, y));
				}
			}

			for (let y = 0, i = 0; y < map.height; y++) {
				for (let x = 0; x < map.width; x++ , i++) {
					setTile(this.map, x, y, tiles[i]);
				}
			}

			this.redraw();
		});
	}
	selectMap(map: string) {
		this.selectedMap = map;
		this.fetch();
	}
	redraw() {
		this.draw();
	}
	png() {
		saveCanvas(this.canvas.nativeElement, 'map.png');
	}
	@HostListener('window:mouseup') 
	mouseUp() {
		this.lastMouseDown = undefined;
	}
	mouseDown(mouseEvent: MouseEvent) {
		this.lastMouseDown = point(mouseEvent.pageX, mouseEvent.pageY);
	}
	moveMouse(mouseEvent: MouseEvent) {
		if (this.lastMouseDown) {
			const { x, y } = this.lastMouseDown;
			const xx = mouseEvent.pageX - x;
			const yy = mouseEvent.pageY - y;
			this.lastMouseDown.x = mouseEvent.pageX;
			this.lastMouseDown.y = mouseEvent.pageY;
			const div = this.container.nativeElement;
			div.scrollLeft -= xx;
			div.scrollTop -= yy;
		}
	}
	private draw() {
		if (this.map && this.info) {
			if (this.type === 'regular') {
				drawTheMap(this.canvas.nativeElement, this.map, this.info, this.scale, this.grid);
			} else if (this.type === 'minimap') {
				drawMinimap(this.canvas.nativeElement, this.map, this.info, this.scale);
			}
		}
	}
}

function drawTheMap(canvas: HTMLCanvasElement, map: WorldMap, info: ToolsMapOtherInfo, scale: number, grid: boolean) {
	const mapCanvas = drawCanvas(map.width * tileWidth, map.height * tileHeight, paletteSpriteSheet, 0x222222ff, batch => {
		const camera = createCamera();
		camera.w = map.width * tileWidth;
		camera.h = map.height * tileHeight;

		const tileSets = createTileSets(mockPaletteManager, info.season, map.type);
		const lightData = createLightData(info.season, Holiday.None);

		const drawOptions: DrawOptions = {
			...defaultDrawOptions,
			shadowColor: getShadowColor(lightData, HOUR_LENGTH * 12),
			season: info.season
		};
		drawOptions.__debug.tileGrid = grid;

		const ignoreTypes = [
			cloud, pony, apple, apple2, appleGreen, appleGreen2, orange, orange2, candy, gift1, gift2, sewersVoidDev
		].map(e => e.type);


		const shouldDraw = (e: Entity) => {
			return !hasFlag(e.flags, EntityFlags.Debug) && !isCritter(e) && !includes(ignoreTypes, e.type);
		};

		map.__entitiesDrawable = info.entities
			.map(({ type, id, x, y }) => createAnEntity(type, id, x, y, {}, mockPaletteManager, { season: info.season, holiday: 0 }))
			.filter(shouldDraw);

		const children = map.__entitiesDrawable.filter(e => e.children);
		children.forEach(parent => parent.children!.forEach(child => map.__entitiesDrawable.push(child)))
		
		// Time offset for entities
		// shiftTime.set(DESIRED_ENTITY.type, TIME_SHIFT);
		const shiftTime = new Map<number, number>();
		shiftTime.set(stableDoor.type, 1); // We want closed doors

		for (const entity of map.__entitiesDrawable) {
			if (entity.update) {
				const time = shiftTime.get(entity.type);
				if (time) {
					entity.update(time, drawOptions.gameTime);
				}
			}
		}
		updateMap(map, 0);
		tileSets;
		batch;
		//drawMap(batch, map, camera, {} as any, drawOptions, tileSets, []);
	});
	canvas.width = Math.floor(mapCanvas.width / scale);
	canvas.height = Math.floor(mapCanvas.height / scale);
	const context = canvas.getContext('2d')!;
	// disableImageSmoothing(context);
	context.scale(1 / scale, 1 / scale);
	context.drawImage(mapCanvas, 0, 0);
}

function drawMinimap(canvas: HTMLCanvasElement, map: WorldMap, info: ToolsMapOtherInfo, scale: number) {
	const tileWidth = 1;
	const tileHeight = 1;

	const mapCanvas = createCanvas(map.width * tileWidth, map.height * tileHeight);
	const mapContext = mapCanvas.getContext('2d')!;

	updateMap(map, 0);

	for (let x = 0; x < map.width; x++) {
		for (let y = 0; y < map.height; y++) {
			const tile = getTile(map, x, y);
			const color = getTileColor(tile, info.season);
			mapContext.fillStyle = colorToCSS(color);
			mapContext.fillRect(x, y, 1, 1);
		}
	}

	map.__entities = info.entities
		.map(({ type, id, x, y }) => createAnEntity(type, id, x, y, {}, mockPaletteManager, { season: info.season, holiday: 0 }));

	for (let i = 1; i <= 2; i++) {
		for (const e of map.__entities) {
			if (e.minimap && e.minimap.order === i) {
				const { color, rect } = e.minimap;
				mapContext.fillStyle = colorToCSS(color);
				mapContext.fillRect(Math.round(e.x + rect.x), Math.round(e.y + rect.y), rect.w, rect.h);
			}
		}
	}

	canvas.width = mapCanvas.width * scale;
	canvas.height = mapCanvas.height * scale;
	const context = canvas.getContext('2d')!;
	context.save();

	if (scale >= 1) {
		disableImageSmoothing(context);
	}

	context.scale(scale, scale);
	context.drawImage(mapCanvas, 0, 0);
	context.restore();
}
