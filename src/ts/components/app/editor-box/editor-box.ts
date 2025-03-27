import { Component, ElementRef, NgZone, OnInit, ViewChild } from '@angular/core';
import { debounce, noop, uniq } from 'lodash';
import { faEdit, faCog, faDrawPolygon, faTrash, emptyIcon, faCheck, faBezierCurve, faStar, faTimes, faSmog, faLightbulb, faSync, faClipboard } from '../../../client/icons';
import { PonyTownGame, engines } from '../../../client/game';
import { StorageService } from '../../services/storageService';
import { Model } from '../../services/model';
import { getAlpha, withAlpha, colorToHexRGB, parseColor } from '../../../common/color';
import { BLACK } from '../../../common/colors';
import { Entity, Engine, EngineInfo, DebugFlags, tileTypeNames, EntityTypeName, Action, WorldMapFileData, ChatType, EntityState, Pony } from '../../../common/interfaces/interfaces';
import { Point } from '../../../tools/types';
import { placeEntitiesTool } from '../../../common/entities';
import { cloneDeep, hasFlag, includes, pushUniq, removeItem, setFlag, toFixed, writeClipboard } from '../../../common/utils';
import * as moment from 'moment';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customPrompt } from '../../../client/popups/prompt';
import { customConfirm } from '../../../client/popups/confirm';
import { isAdmin } from '../../../common/accountUtils';
import { SECOND } from '../../../common/constants';
import { roundPositionX, roundPositionY, toScreenX, toScreenY, toWorldX, toWorldY } from '../../../common/positionUtils';

@Component({
	selector: 'editor-box',
	styleUrls: ['editor-box.scss'],
	templateUrl: 'editor-box.pug',
})
export class EditorBox implements OnInit {
	@ViewChild('entitiesContainer', { static: false }) entitiesScrollerRef!: ElementRef<HTMLDivElement>;
	readonly editorFav = 'editor-fav';
	readonly dev = DEVELOPMENT;
	readonly cogIcon = faCog;
	readonly star = faStar;
	readonly editIcon = faEdit;
	readonly selectIcon = faDrawPolygon;
	readonly deleteIcon = faTrash;
	readonly clearIcon = faTimes;
	readonly checkIcon = faCheck;
	readonly clipboardIcon = faClipboard;
	readonly syncIcon = faSync;
	readonly emptyIcon = emptyIcon;
	readonly clientEntitiesIcon = faSmog;
	readonly lightIcon = faLightbulb;
	readonly wayPointsIcon = faBezierCurve;
	readonly wayPointLiveRefresh = faSync;
	readonly tiles = ['---', ...tileTypeNames];
	readonly engines = engines;
	private entitySearcher = '';
	readonly showFields: (keyof DebugFlags)[] = ['id', 'bounds', 'collider', 'cover', 'interact', 'trigger'];
	readonly editorDisplayWidth = 128;
	private showEditor = false;
	private filteredEntities: EntityTypeName[] = [];
	worldMaps: WorldMapFileData[] = [];
	editorCache: WorldMapFileData[] = [];
	editorEntities: EntityTypeName[] = [];
	liveWayPointsTimeout?: NodeJS.Timeout;
	showFav = false;
	showEntitiesBar = false;
	constructor(
		public model: Model,
		private game: PonyTownGame,
		private storage: StorageService,
		private zone: NgZone,
		private modalService: BsModalService
	) {
		this.game.editor.type = this.storage.getItem('editor-entity-type') || '';
		this.entitySearcher = this.storage.getItem('editor-entity-searcher') || '';
		this.showEditor = this.storage.getBoolean('show-editor');
		this.game.editor.active = this.showEditor;
		this.game.mapEditing.setupMap();
	}
	ngOnInit () {
		this.mapEntities();
	}

	mapEntities() {
		if (this.showEditor && !this.editorEntities.length) {
			this.game.editor.init().then(() => {
				this.editorEntities = this.game.editor.getEntityNames()
					.slice()
					.sort((a, b) => a < b ? -1 : 1)
					.map(e => {
						const type = this.game.editor.getEntityTypesFromName(e);
						const a = {type: type ? type[0] : undefined, name: e };
						return a;
					}).filter(e => e.type) as EntityTypeName[];
				this.filteredEntities = this.editorEntities.slice();
				this.filterEntities();
			});
		}
	}
	get editor() {
		return this.game.editor;
	}
	get hasElevation() {
		return this.game.engine === Engine.LayeredTiles;
	}
	get editorElevation() {
		return this.game.editor.elevation;
	}
	get editorSpecial() {
		return this.game.editor.special;
	}
	filterEntities = debounce(() => {
		this.filteredEntities = this.editorEntities.filter(e => e.name.toLowerCase().includes(this.entitySearcher.toLowerCase()));
		if (this.showFav) {
			const array = this.storage.getJSON<string[]>(this.editorFav, []);
			this.filteredEntities = this.filteredEntities.filter(e => includes(array, e.name));
		}

		if (this.entitiesScrollerRef) {
			this.entitiesScrollerRef.nativeElement.scrollLeft = 0;
		}
	}, 100);
	get editorEntity() {
		if (this.showEntitiesBar) {
			return this.entitySearcher;
		} else {
			return this.game.editor.type;
		}
	}
	set editorEntity(value: string) {
		if (this.showEntitiesBar) {
			this.entitySearcher = value;
			this.storage.setItem('editor-entity-searcher', value);
			this.filterEntities();
		} else {
			this.game.editor.type = value;
			this.storage.setItem('editor-entity-type', value);
		}
	}
	get editorTile() {
		return this.game.editor.tile;
	}
	set editorTile(value: number) {
		this.game.editor.tile = value;
	}
	get hasEditor() {
		return this.model.mod > 1 && this.showEditor;
	}
	get oneEntity() {
		return this.editor.selectedEntities[0];
	}
	get singleEntity() {
		return this.editor.selectedEntities.length === 1;
	}
	get hasSelectedEntities() {
		return this.editor.selectedEntities.length > 0;
	}
	get isPonyEntityPickable() {
		const pony = this.editor.selectedEntities[0] as Pony;
		return pony?.ponyState?.holding?.pickableX !== undefined && pony?.ponyState?.holding?.pickableY !== undefined;
	}
	get isDrawable() {
		const entity = this.editor.selectedEntities[0] as Entity;
		return DEVELOPMENT && entity?.drawableX !== undefined && entity?.drawableY !== undefined;
	}
	get isLightEntity() {
		return this.editor.selectedEntities.some(e => !!e.drawLight);
	}
	get isLightSpriteEntity() {
		return this.editor.selectedEntities.some(e => !!e.drawLightSprite);
	}
	get selectingEntities() {
		return this.game.editor.selectingEntities;
	}
	set selectingEntities(value) {
		this.game.editor.selectingEntities = value;
	}
	get ignoreClientSide() {
		return !this.game.editor.ignoreClientSide;
	}
	set ignoreClientSide(value: boolean) {
		this.game.editor.ignoreClientSide = !value;
	}
	get ignoreGiantLights() {
		return !this.game.editor.ignoreGiantLights;
	}
	set ignoreGiantLights(value: boolean) {
		this.game.editor.ignoreGiantLights = !value;
	}
	get editingWayPoints() {
		return this.game.editor.editingWayPoints;
	}
	set editingWayPoints(value) {
		this.game.editor.editingWayPoints = value;
	}
	get hasEntitiesWayPoints() {
		return this.editor.selectedPoints.length > 0;
	}
	get selectedWayPoints() {
		const selected: Point[][] = [];
		for (const points of this.game.editor.wayPoints) {
			if (!selected.includes(points)) {
				for (const selectedPoints of this.game.editor.selectedPoints) {
					if (points.includes(selectedPoints)) {
						selected.push(points);
						break;
					}
				}
			}
		}
		return selected;
	}

	get shadowOpacity() {
		return getAlpha(this.game.shadowColor);
	}
	set shadowOpacity(value) {
		this.game.shadowColor = withAlpha(this.game.shadowColor, value);
	}
	private getEntityName(type: number) {
		return this.game.editor.getEntityNameFromType(type);
	}
	private getEntityValue<T>(map: (entity: Entity) => T) {
		const entity = this.editor.selectedEntities[0] as any;
		return map(entity);
	}
	get entityName() {
		const entities = this.editor.selectedEntities;
		const types: {parent: boolean, type: number}[] = [];
		for (const {parent, type} of entities) {
			if (parent) {
				types.push({parent: true, type: parent.type});
			} else {
				types.push({parent: false, type});
			}
		}
		const names = uniq(types.map(obj => `${this.getEntityName(obj.type)}${obj.parent ? '(child)' : ''}`));
		return types.length === 1 ? `${names} [${entities[0].id}]` : names;
	}
	get entity() {
		return this.editor.selectedEntities.length === 1 ? this.editor.selectedEntities[0] : undefined;
	}

	get entityLightColor() {
		return colorToHexRGB(this.getEntityValue(e => e && e.lightColor || BLACK));
	}
	set entityLightColor(value) {
		this.editor.selectedEntities.forEach(e => e.lightColor = parseColor(value));
	}
	get entityLightSpriteColor() {
		const entity = this.editor.selectedEntities[0];
		return colorToHexRGB(entity && entity.lightSpriteColor || BLACK);
	}
	set entityLightSpriteColor(value) {
		this.editor.selectedEntities.forEach(e => e.lightSpriteColor = parseColor(value));
	}
	get entityLightSpriteX() {
		const entity = this.editor.selectedEntities[0];
		return entity && entity.lightSpriteX || 0;
	}
	set entityLightSpriteX(value) {
		this.editor.selectedEntities.forEach(e => e.lightSpriteX = value);
	}
	get entityLightSpriteY() {
		const entity = this.editor.selectedEntities[0];
		return entity && entity.lightSpriteY || 0;
	}
	set entityLightSpriteY(value) {
		this.editor.selectedEntities.forEach(e => e.lightSpriteY = value);
	}
	get entityLightScale() {
		return this.editor.selectedEntities.length ? this.editor.selectedEntities[0].lightScaleAdjust : 1;
	}
	set entityLightScale(value) {
		this.editor.selectedEntities.forEach(e => e.lightScaleAdjust = value);
	}
	get ponyPickableX() {
		const pony = this.editor.selectedEntities[0] as Pony;
		return pony.ponyState?.holding?.pickableX;
	}
	set ponyPickableX(value) {
		const pony = this.editor.selectedEntities[0] as Pony;
		pony.ponyState!.holding!.pickableX = value;
		pony.batch = undefined;
	}
	get ponyPickableY() {
		const pony = this.editor.selectedEntities[0] as Pony;
		return pony.ponyState?.holding?.pickableY;
	}
	set ponyPickableY(value) {
		const pony = this.editor.selectedEntities[0] as Pony;
		pony.ponyState!.holding!.pickableY = value;
		pony.batch = undefined;
	}
	copyPickable() {
		const text = `${this.ponyPickableX}, ${this.ponyPickableY}` ;
		if (writeClipboard(text)) {
			this.game.showSystemMessage(`Copied "${text}"`);
		} else {
			this.game.showSystemMessage(`Failed to copy "${text}"`);
		}
	}
	get drawableX() {
		const entity = this.editor.selectedEntities[0];
		return entity && entity.drawableX || 0;
	}
	set drawableX(value) {
		this.editor.selectedEntities.forEach(e => e.drawableX = value);
	}
	get drawableY() {
		const entity = this.editor.selectedEntities[0];
		return entity && entity.drawableY || 0;
	}
	set drawableY(value) {
		this.editor.selectedEntities.forEach(e => e.drawableY = value);
	}
	copyDrawable() {
		const text = `${this.drawableX}, ${this.drawableY}` ;
		if (writeClipboard(text)) {
			this.game.showSystemMessage(`Copied "${text}"`);
		} else {
			this.game.showSystemMessage(`Failed to copy "${text}"`);
		}
	}
	get entityX() {
		return this.oneEntity.x;
	}
	set entityX(value) {
		this.oneEntity.x = value;
		const { id, x, y, z } = this.oneEntity;
		this.game.send(server => server.editorAction({
			type: 'move',
			entities: [{ id, x, y, z: toScreenY(z) }],
		}));
	}
	get entityY() {
		return this.oneEntity.y;
	}
	set entityY(value) {
		this.oneEntity.y = value;
		const { id, x, y, z } = this.oneEntity;
		this.game.send(server => server.editorAction({
			type: 'move',
			entities: [{ id, x, y, z: toScreenY(z) }],
		}));
	}
	get entityZ() {
		return toScreenY(this.oneEntity.z);
	}
	set entityZ(value) {
		this.oneEntity.z = toWorldY(value);
		const { id, x, y } = this.oneEntity;
		this.game.send(server => server.editorAction({
			type: 'move',
			entities: [{ id, x, y, z: value }],
		}));
	}
	copyCords(screen: boolean) {
		const text = screen ? `${toScreenX(this.entityX)}, ${toScreenY(this.entityY)}` : `${this.entityX.toFixed(3)}, ${this.entityY.toFixed(3)}`;
		if (writeClipboard(text)) {
			this.game.showSystemMessage(`Copied ${text}`);
		} else {
			this.game.showSystemMessage(`Failed to copy ${text}`);
		}
	}
	get entityScreenX() {
		return toScreenX(this.entityX);
	}
	set entityScreenX(value) {
		this.entityX = roundPositionX(toWorldX(value));
	}
	get entityScreenY() {
		return toScreenY(this.entityY);
	}
	set entityScreenY(value: number) {
		this.entityY = roundPositionY(toWorldY(value));
	}
	toFixed(n: number, v: number) {
		return toFixed(n, v);
	}
	get flipped() {
		return hasFlag(this.oneEntity.state, EntityState.FacingRight);
	}
	set flipped(value) {
		this.oneEntity.state = setFlag(this.oneEntity.state, EntityState.FacingRight, value);
		this.game.send(server => server.editorAction({
			type: 'state',
			id: this.oneEntity.id,
			state: this.oneEntity.state,
		}));
	}
	get overrideZ() {
		return !hasFlag(this.oneEntity.state, EntityState.OverrideZ);
	}
	set overrideZ(value) {
		this.oneEntity.state = setFlag(this.oneEntity.state, EntityState.OverrideZ, value);
		this.game.send(server => server.editorAction({
			type: 'state',
			id: this.oneEntity.id,
			state: this.oneEntity.state,
		}));
	}
	get hasColliders() {
		return DEVELOPMENT && this.editor.selectedEntities.length === 1 && this.editor.selectedEntities[0].colliders?.length;
	}
	get colliders() {
		const col = [...this.editor.selectedEntities[0].colliders!];
		col.length = Math.min(col.length, 5);
		return col;
	}


	private ref: any;
	getColliderValue(index: number, key: number) {
		const entity = this.editor.selectedEntities[0]! as any;
		if (this.ref !== entity.colliders!) {
			this.ref = entity.colliders! = cloneDeep(entity.colliders);
		}
		return entity.colliders![index][key];
	}
	setColliderValue(index: number, key: string, value: any) {
		const entity = this.editor.selectedEntities[0]! as any;
		if (entity.colliders![index][key] === value) {
			return;
		}
		entity.colliders![index][key] = value;
		const region = this.game.__map.__regions.find(e => e?.entities.find(e => e === entity));
		if (region) {
			const regions = this.game.__map.__regions;
			const index = regions.indexOf(region);
			[
				regions[index - 1 - this.game.__map.regionsX],
				regions[index - this.game.__map.regionsX],
				regions[index + 1 - this.game.__map.regionsX],
				regions[index - 1],
				regions[index],
				regions[index + 1],
				regions[index - 1 + this.game.__map.regionsX],
				regions[index + this.game.__map.regionsX],
				regions[index + 1 + this.game.__map.regionsX],
			].filter(e => e).forEach(r => r!.colliderDirty = true);
		}
	}
	copyCollider(index: number) {
		const {x, y, w, h, tall,exact} = this.editor.selectedEntities[0]!.colliders![index];
		const text = `${x},${y}, ${w}, ${h}, ${tall}, ${exact}`;
		if (writeClipboard(text)) {
			this.game.showSystemMessage(`Copied "${text}"`);
		} else {
			this.game.showSystemMessage(`Failed to copy "${text}"`);
		}
	}
	isWayPointSelected(point: Point) {
		return this.game.editor.selectedPoints.includes(point);
	}
	editorClear() {
		this.game.send(server => server.editorAction({ type: 'clear' }));
	}
	clearLocalStorage() {
		this.storage.clear();
	}
	setEngine(engine: EngineInfo) {
		this.game.engine = engine.engine;
	}
	isActiveEngine(engine: EngineInfo) {
		return this.game.engine === engine.engine;
	}
	toggleEditor() {
		this.zone.run(() => {
			this.showEditor = !this.showEditor;
			this.mapEntities();
			this.game.editor.active = this.showEditor;
			this.game.mapEditing.setupMap();
			this.selectingEntities = false;
			this.editingWayPoints = false;
			this.clearLiveWayPointsTimeout();
			this.storage.setBoolean('show-editor', this.showEditor);
		});
	}
	toggleSelecting() {
		this.selectingEntities = !this.selectingEntities;
		this.editingWayPoints = false;
		if (!this.selectingEntities) {
			this.game.editor.ignoreClientSide = true;
			this.game.editor.ignoreGiantLights = true;
		}

		if (this.editor.selectedPoints.length) {
			this.editor.selectedPoints.length = 0;
		}
	}
	toggleIgnoreClientEntities() {
		this.game.editor.ignoreClientSide = !this.game.editor.ignoreClientSide;
		if (!this.game.editor.ignoreClientSide) {
			this.selectingEntities = true;
		}
	}
	toggleGiantLightsEntities() {
		this.game.editor.ignoreGiantLights = !this.game.editor.ignoreGiantLights;
		if (!this.game.editor.ignoreGiantLights) {
			this.selectingEntities = true;
		}
	}
	private generateSimilarWaypoints(original: Point[][], diff: Point[][]) {
		const newPath: Point[][] = [];
		const cache = new Map<Point[], string>();
		for (const path of original) {
			const stringified = cache.get(path) || JSON.stringify(path);
			cache.set(path, stringified);
			const found = diff.find(p => {
				const diffStr = cache.get(p) || JSON.stringify(p);
				cache.set(path, diffStr);
				return diffStr === stringified;
			});
			if (found) {
				const index = diff.indexOf(found);
				const p = diff[index];
				removeItem(diff, p);
				newPath.push(path);
			}
		}
		for (const leftOvers of diff) {
			newPath.push(leftOvers);
		}
		return newPath;
	}

	toggleWapPoints() {
		this.editingWayPoints = !this.editingWayPoints;
		this.selectingEntities = false;
		this.clearLiveWayPointsTimeout();

		if (this.editingWayPoints && !this.game.editor.wayPoints[0].length) {
			this.game.send(async s => {
				this.game.editor.wayPoints = (await s.changeWayPoints());
			});
		}
		if (!this.selectingEntities) {
			this.editor.selectedEntities.length = 0;
		}
	}
	liveWapPoints() {
		if (this.liveWayPointsTimeout) {
			this.clearLiveWayPointsTimeout();
		} else {
			if (!this.editingWayPoints) {
				this.toggleWapPoints();
			}
			this.liveWayPointsTimeout = setInterval(() => {
				this.game.send(async s => {
					const path = await s.changeWayPoints();
					if (path.length > 2) {
						this.game.editor.wayPoints = this.generateSimilarWaypoints(this.game.editor.wayPoints, path.filter(e => e.length > 2 ));
					}
				});
			}, 100);
		}
	}
	listEntities(screen: boolean) {
		this.game.send(server => server.editorAction({ type: 'list', screen }));
	}
	deleteEntities() {
		const entities = this.editor.selectedEntities.map(e => e.id);
		this.game.send(server => server.editorAction({ type: 'remove', entities }));
		this.editor.selectedEntities.length = 0;
	}
	clearEntities() {
		this.editor.selectedEntities = [];
	}
	clearLiveWayPointsTimeout() {
		if (this.liveWayPointsTimeout) {
			clearInterval(this.liveWayPointsTimeout);
			this.liveWayPointsTimeout = undefined;
		}
	}
	showEntitiesInfo() {
		console.log(this.editor.selectedEntities);
	}
	generatePaths(points: Point[]) {
		const stringified = points.map(p => `	point(${p.x}, ${p.y}),`).join('\n');
		console.log(`[\n${stringified}\n];`);
	}
	toggleShow(field: keyof DebugFlags) {
		this.game.__debug.showHelpers = true;
		(this.game.__debug as any)[field] = !this.isShow(field);
		this.game.saveDebug();
	}
	isShow(field: keyof DebugFlags) {
		return !!this.game.__debug[field];
	}
	get entities() {
		return this.filteredEntities.slice(this.entitiesListIndex, this.entitiesListIndex + this.visibleEntities);
	}
	entitiesWheelScroll(event: WheelEvent, div: HTMLDivElement) {
		div.scrollLeft += event.deltaY;
	}
	getVirtualScrollStyle(start: boolean) {
		const width = start ? this.entitiesVirtualScroll.start : this.entitiesVirtualScroll.end;
		return { width: `${width}px`, background: 'yellow' };
	}
	entityClick(entity: EntityTypeName) {
		this.game.editor.type = entity.name;
		if (this.game.__player!.hold !== placeEntitiesTool.type) {
			this.game.send(server => {
				server.action(Action.SwitchToPlaceTool);
			});
		}
		this.game.mapEditing.changePlaceEntityByType(entity.type, false);
		this.game.showSystemMessage(entity.name);
	}
	isFav({ name }: EntityTypeName) {
		return includes(this.storage.getJSON<string[]>(this.editorFav, []), name);
	}
	setFav({ name }: EntityTypeName) {
		const array = this.storage.getJSON<string[]>(this.editorFav, []);
		if (includes(array, name)) {
			removeItem(array, name);
		} else {
			pushUniq(array, name);
		}
		this.storage.setJSON(this.editorFav, array);
		if (this.showFav) {
			this.filterEntities();
		}
	}
	get visibleEntities() {
		if (this.entitiesScrollerRef) {
			const scroller = this.entitiesScrollerRef.nativeElement;
			const { width } = scroller.getBoundingClientRect();
			return Math.ceil(width / this.editorDisplayWidth) + 1;
		}
		return 10;
	}
	get entitiesListIndex() {
		if (this.entitiesScrollerRef) {
			const scroller = this.entitiesScrollerRef.nativeElement;
			const left = scroller.scrollLeft;
			return Math.floor(left / this.editorDisplayWidth);
		}
		return 0;
	}
	get entitiesVirtualScroll() {
		if (this.entitiesScrollerRef) {
			const totalScroll = this.editorDisplayWidth * this.filteredEntities.length;
			const { width } = this.entitiesScrollerRef.nativeElement.getBoundingClientRect();
			const start = this.entitiesListIndex * this.editorDisplayWidth;
			const items = this.visibleEntities;
			const end = this.visibleEntities < this.filteredEntities.length ? totalScroll - start - (items * this.editorDisplayWidth) : width - (this.filteredEntities.length * this.editorDisplayWidth);
			return { start, end };
		}
		return { start: 0, end: 0 };
	}
	getDate(date: Date) {
		return moment(date).fromNow();
	}
	refreshMaps(force: boolean) {
		if (!this.worldMaps.length || force) {
			this.model.getWorldMaps().then(worldMaps => {
				this.worldMaps = worldMaps;
				this.worldMaps.sort((a, b) => new Date(a.date) < new Date(b.date) ? 1 : -1);
			}).catch(noop);
		}
	}
	async clearMap() {
		if (BETA || MAPDEV) {
			if (await customConfirm(this.modalService, `Are you sure you clear the map?\nUnsaved changes won't be saved!`)) {
				this.game.send(s => s.say(0, `/admin.clearmap`, ChatType.Say));
			}
		}
	}
	async saveMap() {
		if (BETA || MAPDEV) {
			const fileName = await customPrompt(this.modalService, 'File name');
			if (fileName) {
				this.game.send(s => s.say(0, `/admin.savemap ${fileName}`, ChatType.Say));
				setTimeout(() => this.refreshMaps(true), SECOND);
			}
		}
	}
	async loadMap(map: WorldMapFileData) {
		if (BETA || MAPDEV) {
			if (await customConfirm(this.modalService, `Are you sure you want to load "${map.fileName}"`)) {
				this.game.send(s => s.say(0, `/admin.loadmap ${map.fileName}`, ChatType.Say));
			}
		}
	}
	refreshEditorCache(force: boolean) {
		if (BETA || MAPDEV) {
			if (!this.editorCache.length || force) {
				this.model.getCacheMaps().then(editorCache => {
					this.editorCache = editorCache;
					this.editorCache.sort((a, b) => new Date(a.date) < new Date(b.date) ? 1 : -1);
				}).catch(noop);
			}
		}
	}
	async clearEditorCache() {
		if (BETA || MAPDEV) {
			if (await customConfirm(this.modalService, `Are you sure you clear editor cache?\nUnsaved changes won't be saved!`)) {
				this.game.send(s => s.say(0, `/admin.cleareditorcache`, ChatType.Say));
			}
		}
	}
	get canLoadMaps() {
		return this.model.__account && isAdmin(this.model.__account);
	}
	async saveEditorCache() {
		if (BETA || MAPDEV) {
			const fileName = await customPrompt(this.modalService, 'File name');
			if (fileName) {
				this.game.send(s => s.say(0, `/admin.saveeditorcache ${fileName}`, ChatType.Say));
				setTimeout(() => this.refreshEditorCache(true), SECOND);
			}
		}
	}

	async loadEditorCache(map: WorldMapFileData) {
		if (BETA || MAPDEV) {
			if (await customConfirm(this.modalService, `Are you sure you want to load "${map.fileName}"`)) {
				this.game.send(s => s.say(0, `/admin.loadeditorcache ${map.fileName} --clear`, ChatType.Say));
			}
		}
	}
}
