import { getAnyBounds, pickAnyEntities, pickEntities, pickEntitiesAroundPoint } from '../../common/bounds';
import { withAlphaFloat, colorToFloatArray } from '../../common/color';
import { GREEN, ORANGE, RED, WHITE } from '../../common/colors';
import { PONY_TYPE, tileHeight, tileWidth } from '../../common/constants';
import { createAnEntity, walls, wallTypesEntities } from '../../common/entities';
import { Placable } from '../../common/entities/entitiesCategories';
import { massiveLights } from '../../common/entities/entityConstants';
import { canPlaceFireEntity, getCampfireBoundary, isHidden, releaseEntity } from '../../common/entities/entityUtils';
import {
	Action, Camera, DrawOptions, Entity, EntityState, MapFlags, PaletteSpriteBatch, Point, Rect,
	RoleState, TileType, WallType, WorldMap
} from '../../common/interfaces/interfaces';
import { roundPositionX, roundPositionY, toScreenX, toScreenY } from '../../common/positionUtils';
import { drawTilePreview, getTile } from '../../common/tileUtils';
import { clamp, entityCRC, hasFlag, point } from '../../common/utils';
import { drawBoundsOutline, drawOutline } from '../../graphics/graphicsUtils';
import { hasFeatureFlag } from '../clientUtils';
import { PonyTownGame } from '../game';
import { UserInput } from '../input/input';
import { PointerTracker } from './pointerTracker';
import { TOUCH_DEADZONE } from '../input/touch';
import {
	getTileArea, getWallEdge, getWallSection, isInsideMap, isInsideRect, isSameWallSection,
	wallSectionContains, WallSection
} from './geometry';
import {
	fireObjects, getHeldMapTool, getNextVariant, getToolTiles, getToolWalls, hasVariants, houseObjects,
	isHouseObject, isMoveOnlyObject, MapTool, MapToolScope, rerollVariant
} from './mapToolItems';

type Target =
	{ type: 'tiles'; area: Rect; } |
	{ type: 'walls'; section: WallSection; remove: boolean; } |
	{ type: 'place'; x: number; y: number; } |
	{ type: 'entity'; entity: Entity; newType: number; };

interface CarriedObject {
	entity: Entity;
	objectType: number;
	clone: boolean;
	x: number;
	y: number;
}

export interface MapToolItem {
	name: string;
	entityType?: number;
	tileType?: TileType;
}

export interface MapToolState {
	tool: MapTool;
	item?: MapToolItem;
	hasItems: boolean;
	hasVariants: boolean;
	hasHistory: boolean;
	isTouch: boolean;
	isMovementLocked: boolean;
	canConfirm: boolean;
	canCancel: boolean;
}

const WHEEL_DELAY = 60;
const TOUCH_PICK_RANGE = 0.4;
const PREVIEW_TINT = colorToFloatArray(withAlphaFloat(WHITE, 0.75));
const INVALID_TINT = colorToFloatArray(withAlphaFloat(RED, 0.6));
const NO_TINT = colorToFloatArray(WHITE);
const WALL_OFFSET_Y = 3 / tileHeight;

export class MapTools {
	state: MapToolState | undefined = undefined;
	private tool = MapTool.None;
	private mode = MapTool.None;
	private scope = MapToolScope.None;
	private map: WorldMap | undefined = undefined;
	private target: Target | undefined = undefined;
	private carried: CarriedObject | undefined = undefined;
	private reverseVariant = false;
	private movementLocked = false;
	private usingTouch = false;
	private pressedAt: Point | undefined = undefined;
	private pressedAtScreen = point(0, 0);
	private dragging = false;
	private dragOffset = point(0, 0);
	private lastWheel = 0;
	private wheel = 0;
	private tileIndex = 0;
	private wallIndex = 0;
	private objectIndex = 0;
	private objectType = 0;
	private objectList: Placable[] | undefined = undefined;
	private ghosts = new Map<number, Entity | undefined>();
	private stateKey = '';

	constructor(private game: PonyTownGame) {
		game.input.addWalkDisabler(() => this.isActive && this.usingTouch && this.movementLocked);
		game.input.onPressed(UserInput.UNDO, () => this.undoRedo(false));
		game.input.onPressed(UserInput.REDO, () => this.undoRedo(true));
		game.input.onPressed(UserInput.NEXT_ENTITY_TYPE, () => this.nextVariant());
	}

	get isActive() {
		return this.tool !== MapTool.None;
	}

	update(pointer: PointerTracker, position: Point) {
		const { input } = this.game;
		const tool = getHeldMapTool(this.game.__player?.hold);
		const scope = this.getScope(tool);
		const activeTool = scope === MapToolScope.None ? MapTool.None : tool;
		const map = this.game.__map;

		if (this.map !== map) {
			this.releaseGhosts();
		}

		if (this.map !== map || this.tool !== activeTool || this.scope !== scope || this.usingTouch !== input.usingTouch) {
			this.map = map;
			this.tool = activeTool;
			this.scope = scope;
			this.usingTouch = input.usingTouch;
			this.cancel();
		}

		if (this.isActive) {
			this.validate();

			if (this.usingTouch) {
				this.updateTouch(pointer, position);
			} else {
				this.updateMouse(pointer, position);
			}

			this.updateWheel();
			this.prepareGhosts();
		}

		this.updateState();
	}

	confirm() {
		if (this.carried) {
			return this.dropCarried();
		}

		const target = this.target;

		if (!this.isActive || !target || !this.isTargetValid(target))
			return false;

		switch (target.type) {
			case 'tiles':
				this.placeTiles(target.area);
				break;
			case 'walls':
				this.placeWalls(target.section, target.remove);
				break;
			case 'place':
				this.placeObject(this.getSelectedObjectType(), target.x, target.y);
				this.objectType = rerollVariant(this.objectType);
				break;
			case 'entity':
				if (this.mode === MapTool.Remove) {
					this.removeObject(target.entity);
				} else {
					this.game.send(server => server.replaceEntity(target.entity.id, target.newType, 0));
				}
				break;
		}

		this.target = undefined;
		return true;
	}

	cancel() {
		const result = !!(this.carried || this.pressedAt || (this.usingTouch && this.target));
		this.target = undefined;
		this.carried = undefined;
		this.pressedAt = undefined;
		this.dragging = false;
		return result;
	}

	undoRedo(isRedo: boolean) {
		const flags = this.game.__map.flags;
		if (hasFlag(flags, MapFlags.EditableEntities | MapFlags.EditableTiles | MapFlags.EditableWalls) || this.isEditorActive) {
			this.game.send(server => server.undoRedo(isRedo));
		}
	}

	toggleMovementLock() {
		this.movementLocked = !this.movementLocked;
		this.pressedAt = undefined;
		this.dragging = false;
	}

	get items(): MapToolItem[] {
		switch (this.tool) {
			case MapTool.Tile:
				return getToolTiles(this.scope).map(tile => ({ name: tile.name, tileType: tile.type }));
			case MapTool.Wall:
				return getToolWalls(this.scope).map(wall => ({ name: wall.name, entityType: walls[wall.type]?.wallHShort.type }));
			case MapTool.Place:
				return this.getObjects().map(({ name, types }) => ({ name, entityType: types[0] }));
			default:
				return [];
		}
	}

	get selectedIndex() {
		switch (this.tool) {
			case MapTool.Tile:
				return this.tileIndex;
			case MapTool.Wall:
				return this.wallIndex;
			case MapTool.Place:
				this.getSelectedObjectType();
				return this.objectIndex;
			default:
				return -1;
		}
	}

	selectItem(index: number) {
		switch (this.tool) {
			case MapTool.Tile:
				this.tileIndex = index;
				break;
			case MapTool.Wall:
				this.wallIndex = index;
				break;
			case MapTool.Place: {
				const object = this.getObjects()[index];
				if (object) {
					this.objectIndex = index;
					this.objectType = object.types[0];
					if (this.scope === MapToolScope.Editor) {
						this.game.editor.type = object.name;
					}
				}
				break;
			}
		}
	}

	nextItem(reverse: boolean) {
		const count = this.items.length;
		if (count) {
			this.selectItem((this.selectedIndex + (reverse ? count - 1 : 1)) % count);
		}
	}

	nextVariant() {
		if (this.carried?.clone) {
			this.carried.objectType = getNextVariant(this.carried.objectType, false);
		} else if (this.tool === MapTool.Place) {
			const type = this.getSelectedObjectType();
			const types = this.getObjects()[this.objectIndex]?.types || [];
			this.objectType = types.length > 1 ? types[(types.indexOf(type) + 1) % types.length] : getNextVariant(type, false);
		} else if (this.target?.type === 'entity' && this.tool === MapTool.Recolor) {
			this.target.newType = getNextVariant(this.target.newType, false);
		}
	}

	draw(batch: PaletteSpriteBatch, camera: Camera, options: DrawOptions, setTint: (tint: Float32Array) => void) {
		const { carried, target } = this;

		if (!this.isActive)
			return;

		if (carried) {
			drawBoundsOutline(batch, carried.entity, getAnyBounds(carried.entity), withAlphaFloat(WHITE, 0.5));
			setTint(this.canDropCarried(carried) ? PREVIEW_TINT : INVALID_TINT);
			this.drawGhost(batch, options, carried.objectType, carried.x, carried.y);
			setTint(NO_TINT);
		} else if (target) {
			switch (target.type) {
				case 'tiles': {
					const { x, y, w, h } = target.area;
					setTint(PREVIEW_TINT);
					this.game.tileSets && drawTilePreview(
						batch, this.game.tileSets, this.game.__map, camera, target.area, this.selectedTile);
					setTint(NO_TINT);
					drawOutline(batch, WHITE, x * tileWidth, y * tileHeight, w * tileWidth, h * tileHeight);
					break;
				}
				case 'walls':
					this.drawWalls(batch, options, target.section, target.remove, setTint);
					break;
				case 'place':
					setTint(this.isTargetValid(target) ? PREVIEW_TINT : INVALID_TINT);
					this.drawGhost(batch, options, this.getSelectedObjectType(), target.x, target.y);
					setTint(NO_TINT);
					break;
				case 'entity': {
					const { entity, newType } = target;
					const isRemove = this.mode === MapTool.Remove;
					const isRecolor = this.mode === MapTool.Recolor;

					if (isRemove || isRecolor) {
						setTint(isRemove ? INVALID_TINT : PREVIEW_TINT);
						this.drawGhost(batch, options, isRemove ? entity.type : newType, entity.x, entity.y);
						setTint(NO_TINT);
					}

					drawBoundsOutline(batch, entity, getAnyBounds(entity), isRemove ? RED : (isRecolor ? ORANGE : GREEN));
					break;
				}
			}
		}
	}

	private drawWalls(
		batch: PaletteSpriteBatch, options: DrawOptions, section: WallSection, remove: boolean, setTint: (tint: Float32Array) => void
	) {
		const { x, y, length, horizontal } = section;

		if (!remove) {
			const wall = walls[this.selectedWall];
			const type = wall && (horizontal ? wall.wallHShort : wall.wallVShort).type;

			if (type) {
				setTint(PREVIEW_TINT);
				for (let i = 0; i < length; i++) {
					if (horizontal) {
						this.drawGhost(batch, options, type, x + i + 0.5, y + WALL_OFFSET_Y);
					} else {
						this.drawGhost(batch, options, type, x, y + i + 0.5);
					}
				}
				setTint(NO_TINT);
			}
		}

		const color = withAlphaFloat(remove ? RED : WHITE, 0.8);
		if (horizontal) {
			batch.drawRect(color, x * tileWidth, y * tileHeight - 1, length * tileWidth, 3);
		} else {
			batch.drawRect(color, x * tileWidth - 1, y * tileHeight, 3, length * tileHeight);
		}
	}

	private drawGhost(batch: PaletteSpriteBatch, options: DrawOptions, type: number, x: number, y: number) {
		const ghost = this.getGhost(type);

		if (ghost) {
			ghost.x = x;
			ghost.y = y;
			ghost.draw?.(batch, options);
		}
	}

	private getGhost(type: number) {
		if (type && !this.ghosts.has(type)) {
			let ghost: Entity | undefined = undefined;
			try {
				ghost = createAnEntity(type, 0, 0, 0, {}, this.game.paletteManager, this.game);
			} catch (e) {
				DEVELOPMENT && console.warn(`Cannot preview entity ${type}`, e);
			}
			this.ghosts.set(type, ghost);
		}
		return this.ghosts.get(type);
	}

	private releaseGhosts() {
		this.ghosts.forEach(ghost => ghost && releaseEntity(ghost));
		this.ghosts.clear();
	}

	private get isEditorActive() {
		return hasFeatureFlag('editor') && this.game.__mod >= RoleState.Admin && this.game.editor.active;
	}

	private getScope(tool: MapTool): MapToolScope {
		const { flags } = this.game.__map;

		switch (tool) {
			case MapTool.None:
				return MapToolScope.None;
			case MapTool.Tile:
				if (hasFlag(flags, MapFlags.EditableTiles)) return MapToolScope.House;
				break;
			case MapTool.Wall:
				if (hasFlag(flags, MapFlags.EditableWalls)) return MapToolScope.House;
				break;
			default:
				if (hasFlag(flags, MapFlags.EditableEntities)) return MapToolScope.House;
		}

		if (this.isEditorActive)
			return MapToolScope.Editor;

		const isFireTool = tool === MapTool.Place || tool === MapTool.Move || tool === MapTool.Remove;
		return isFireTool && hasFlag(flags, MapFlags.EditableEntitiesFire) ? MapToolScope.Fire : MapToolScope.None;
	}

	private validate() {
		const exists = (entity: Entity) => this.game.__map.__entitiesById.get(entity.id) === entity;

		if (this.carried && !exists(this.carried.entity)) {
			this.carried = undefined;
		}

		if (this.target?.type === 'entity' && !exists(this.target.entity)) {
			this.target = undefined;
		}
	}

	private prepareGhosts() {
		if (this.carried) {
			this.getGhost(this.carried.objectType);
		} else if (this.target?.type === 'walls') {
			const wall = walls[this.selectedWall];
			wall && this.getGhost(wall.wallHShort.type);
			wall && this.getGhost(wall.wallVShort.type);
		} else if (this.target?.type === 'place') {
			this.getGhost(this.getSelectedObjectType());
		} else if (this.target?.type === 'entity') {
			this.getGhost(this.target.newType);
		}
	}

	private updateState() {
		if (!this.isActive) {
			if (this.state) {
				this.stateKey = '';
				this.game.apply(() => this.state = undefined);
			}
			return;
		}

		const { carried, target } = this;
		const hasItems = this.tool === MapTool.Tile || this.tool === MapTool.Wall || this.tool === MapTool.Place;
		const previewType = this.tool === MapTool.Place ? this.getSelectedObjectType() :
			(carried ? carried.objectType : (target?.type === 'entity' ? target.newType : 0));
		const canConfirm = this.usingTouch && !!(carried ? this.canDropCarried(carried) : (target && this.isTargetValid(target)));
		const canCancel = this.usingTouch && !!(carried || target);
		const key = [
			this.tool, this.scope, this.selectedIndex, previewType, !!carried?.clone, this.usingTouch, this.movementLocked,
			canConfirm, canCancel, this.objectList?.length
		].join(',');

		if (this.stateKey === key)
			return;

		this.stateKey = key;
		const item = hasItems ? this.items[this.selectedIndex] : undefined;
		const canChangeVariant = this.tool === MapTool.Place || this.tool === MapTool.Recolor || !!carried?.clone;
		const types = this.tool === MapTool.Place ? this.getObjects()[this.objectIndex]?.types : undefined;

		this.game.apply(() => {
			this.state = {
				tool: this.tool,
				item: previewType ? { name: item?.name || '', entityType: previewType } : item,
				hasItems,
				hasVariants: canChangeVariant && (hasVariants(previewType) || !!types && types.length > 1),
				hasHistory: this.scope !== MapToolScope.Fire,
				isTouch: this.usingTouch,
				isMovementLocked: this.movementLocked,
				canConfirm,
				canCancel,
			};
		});
	}

	private updateWheel() {
		const { input } = this.game;
		const now = performance.now();

		if (!input.wheelY || input.shift || input.alt)
			return;

		this.wheel = Math.sign(input.wheelY) === Math.sign(this.wheel) ? this.wheel + input.wheelY : input.wheelY;

		if (Math.abs(this.wheel) >= 1 && (now - this.lastWheel) > WHEEL_DELAY) {
			this.nextItem(this.wheel < 0);
			this.wheel = 0;
			this.lastWheel = now;
		}
	}

	private updateMouse({ isPressed, isReleased }: PointerTracker, pointer: Point) {
		const { input } = this.game;

		if (input.wasPressed(UserInput.MOUSE_BUTTON_2) && (this.pressedAt || this.carried)) {
			this.cancel();
			return;
		}

		const tool = this.mode = this.getToolWithModifiers();

		if (isPressed) {
			this.pressedAt = pointer;

			if (tool === MapTool.Tile && input.shift) {
				this.pickTile(pointer);
				this.pressedAt = undefined;
			} else if (!this.carried && (tool === MapTool.Move || tool === MapTool.Clone)) {
				this.startCarrying(pointer, tool === MapTool.Clone);
				this.dragging = false;
				return;
			}
		}

		if (this.carried) {
			this.moveCarried(pointer.x + this.dragOffset.x, pointer.y + this.dragOffset.y);

			if (this.pressedAt && (toScreenX(pointer.x) !== toScreenX(this.pressedAt.x) || toScreenY(pointer.y) !== toScreenY(this.pressedAt.y))) {
				this.dragging = true;
			}

			if (isPressed) {
				this.dragging = true;
			} else if (isReleased && this.dragging) {
				this.dropCarried();
				this.pressedAt = undefined;
				this.dragging = false;
			}
			return;
		}

		if (isReleased) {
			if (this.pressedAt) {
				this.updateTarget(tool, this.pressedAt, pointer);
				this.confirm();
			}
			this.pressedAt = undefined;
		} else if (this.pressedAt) {
			this.updateTarget(tool, this.pressedAt, pointer);
		} else {
			this.updateTarget(tool, pointer, pointer);
		}
	}

	private updateTouch({ isDown, isPressed, position }: PointerTracker, pointer: Point) {
		this.mode = this.tool;

		if (isPressed && this.movementLocked) {
			this.pressedAt = pointer;
			this.pressedAtScreen = position;
			this.dragging = false;
		}

		if (isDown && this.pressedAt) {
			const distanceX = position.x - this.pressedAtScreen.x;
			const distanceY = position.y - this.pressedAtScreen.y;

			if (!this.dragging && Math.hypot(distanceX, distanceY) > TOUCH_DEADZONE) {
				this.dragging = true;
				this.startTouchDrag(this.pressedAt);
			}

			if (this.dragging) {
				this.updateTouchDrag(this.pressedAt, pointer);
			}
		} else if (!isDown) {
			this.pressedAt = undefined;
			this.dragging = false;
		}

		if (this.game.input.wasPressed(UserInput.TOUCH_CLICK)) {
			this.tap(pointer);
		}
	}

	private startTouchDrag(from: Point) {
		const { tool, target } = this;

		if (!this.carried && (tool === MapTool.Move || tool === MapTool.Clone)) {
			this.startCarrying(from, tool === MapTool.Clone);
		} else if (this.carried) {
			this.dragOffset = point(this.carried.x - from.x, this.carried.y - from.y);
		} else if (tool === MapTool.Place) {
			this.dragOffset = target?.type === 'place' ? point(target.x - from.x, target.y - from.y) : point(0, 0);
		}
	}

	private updateTouchDrag(from: Point, to: Point) {
		if (this.carried) {
			this.moveCarried(to.x + this.dragOffset.x, to.y + this.dragOffset.y);
		} else if (this.tool === MapTool.Place) {
			const position = point(to.x + this.dragOffset.x, to.y + this.dragOffset.y);
			this.updateTarget(this.tool, position, position);
		} else {
			this.updateTarget(this.tool, from, to);
		}
	}

	private tap(position: Point) {
		const { tool, target } = this;

		if (this.carried) {
			this.moveCarried(position.x, position.y);
			return;
		}

		if (tool === MapTool.Move || tool === MapTool.Clone) {
			this.startCarrying(position, tool === MapTool.Clone);
			return;
		}

		if (target?.type === 'tiles' && isInsideRect(position, target.area)) {
			this.confirm();
		} else if (target?.type === 'walls' && wallSectionContains(target.section, getWallEdge(position, this.game.__map))) {
			this.confirm();
		} else if (target?.type === 'entity' && this.pickObject(position) === target.entity) {
			this.confirm();
		} else {
			this.target = undefined;
			this.updateTarget(tool, position, position);
		}
	}

	private getToolWithModifiers() {
		const { input } = this.game;

		if ((this.tool === MapTool.Place || this.tool === MapTool.Remove) && this.scope !== MapToolScope.Fire) {
			if (input.ctrl) return MapTool.Move;
			if (input.shift) return MapTool.Clone;
		}

		return this.tool;
	}

	private updateTarget(tool: MapTool, from: Point, to: Point) {
		const map = this.game.__map;

		switch (tool) {
			case MapTool.Tile:
				this.target = isInsideMap(from, map) ? { type: 'tiles', area: getTileArea(from, to, map) } : undefined;
				break;
			case MapTool.Wall: {
				if (!isInsideMap(from, map)) {
					this.target = undefined;
					break;
				}
				const section = getWallSection(from, to, map);
				if (this.target?.type !== 'walls' || !isSameWallSection(this.target.section, section)) {
					const first = getWallEdge(from, map);
					this.target = { type: 'walls', section, remove: this.getWallAt(first) === this.selectedWall };
				}
				break;
			}
			case MapTool.Place:
				this.target = { type: 'place', x: roundPositionX(to.x), y: roundPositionY(to.y) };
				break;
			default: {
				const entity = this.pickObject(to);
				const reverse = !this.usingTouch && this.game.input.shift;
				if (!entity) {
					this.target = undefined;
				} else if (this.target?.type !== 'entity' || this.target.entity !== entity || this.reverseVariant !== reverse) {
					const newType = this.tool === MapTool.Recolor ? getNextVariant(entity.type, reverse) : entity.type;
					this.target = { type: 'entity', entity, newType };
				}
				this.reverseVariant = reverse;
			}
		}
	}

	private isTargetValid(target: Target) {
		switch (target.type) {
			case 'tiles':
			case 'walls':
				return true;
			case 'place':
				return this.canPlaceAt(this.getSelectedObjectType(), target.x, target.y);
			case 'entity':
				return this.mode === MapTool.Remove || target.newType !== target.entity.type;
		}
	}

	private get selectedTile(): TileType {
		const tiles = getToolTiles(this.scope);
		return tiles[clamp(this.tileIndex, 0, tiles.length - 1)].type;
	}

	private pickTile({ x, y }: Point) {
		const map = this.game.__map;
		if (isInsideMap(point(x, y), map)) {
			const type = getTile(map, x, y);
			const index = getToolTiles(this.scope).findIndex(tile => tile.type === type);
			if (index !== -1) {
				this.tileIndex = index;
			}
		}
	}

	private placeTiles({ x, y, w, h }: Rect) {
		const type = this.selectedTile;
		if (w === 1 && h === 1) {
			this.game.send(server => server.changeTile(x, y, type));
		} else {
			this.game.send(server => server.changeTileRegion(x, y, w, h, type));
		}
	}

	private get selectedWall(): WallType {
		const items = getToolWalls(this.scope);
		return items[clamp(this.wallIndex, 0, items.length - 1)].type;
	}

	private getWallAt({ x, y, horizontal }: WallSection): WallType {
		const wallX = horizontal ? x + 0.5 : x;
		const wallY = horizontal ? y + WALL_OFFSET_Y : y + 0.5;

		for (const entity of this.game.__map.__entities) {
			if (Math.abs(entity.x - wallX) < 0.1 && Math.abs(entity.y - wallY) < 0.1) {
				const wall = walls.find(w => w && (horizontal ? w.isXAxis(entity.type) : w.isYAxis(entity.type)));
				if (wall) {
					return wall.type;
				}
			}
		}

		return WallType.None;
	}

	private placeWalls({ x, y, length, horizontal }: WallSection, remove: boolean) {
		const type = remove ? WallType.None : this.selectedWall;
		if (length === 1) {
			this.game.send(server => server.setWall(x, y, horizontal, type));
		} else {
			const endX = horizontal ? x + length : x;
			const endY = horizontal ? y : y + length;
			this.game.send(server => server.setWalls(x, y, endX, endY, type));
		}
	}

	private getObjects(): Placable[] {
		switch (this.scope) {
			case MapToolScope.House:
				return houseObjects;
			case MapToolScope.Fire:
				return fireObjects;
			default:
				return this.game.editor.placeableEditorEntities;
		}
	}

	private getSelectedObjectType() {
		const objects = this.getObjects();

		if (this.objectList !== objects) {
			this.objectList = objects;
			this.objectIndex = 0;
			this.objectType = objects[0]?.types[0] || 0;
		}

		if (this.scope === MapToolScope.Editor && objects[this.objectIndex]?.name !== this.game.editor.type) {
			const index = objects.findIndex(({ name }) => name === this.game.editor.type);
			if (index !== -1) {
				this.objectIndex = index;
				this.objectType = objects[index].types[0];
			}
		}

		return this.objectType;
	}

	private canPlaceAt(type: number, x: number, y: number, ignore?: Entity) {
		const { __map: map, __player: player } = this.game;

		if (!type || !player)
			return false;

		if (this.scope === MapToolScope.Fire) {
			const ghost = this.getGhost(type);

			if (!ghost || !isInsideMap(point(x, y), map))
				return false;

			const boundary = getCampfireBoundary(ghost);
			const entities = map.__entities.filter(e => e !== ignore && e.x >= x + boundary.x && e.y >= y + boundary.y);
			let index = 0;
			return canPlaceFireEntity(point(x, y), player, boundary, map, () => entities[index++]);
		}

		return map.editableArea ? isInsideRect(point(x, y), map.editableArea) : isInsideMap(point(x, y), map);
	}

	private placeObject(type: number, x: number, y: number) {
		if (this.scope === MapToolScope.Fire) {
			this.game.send(server => server.actionParam(Action.PlaceFireEntity, { x, y, type }));
		} else {
			const flags = this.scope === MapToolScope.Editor ? this.game.editor.flags : 0;
			this.game.send(server => server.actionParam3(Action.PlaceEntity, { x, y, type, flags }));
		}
	}

	private removeObject({ id }: Entity) {
		if (this.scope === MapToolScope.Fire) {
			this.game.send(server => server.actionParam(Action.RemoveEntity, id));
		} else {
			this.game.send(server => server.actionParam3(Action.RemoveEntity, id));
		}
	}

	private moveObject({ id, z }: Entity, x: number, y: number) {
		if (this.scope === MapToolScope.Editor && hasFlag(this.game.__map.flags, MapFlags.EditableEntitiesFire)) {
			this.game.send(server => server.editorAction({ type: 'move', entities: [{ id, x, y, z: toScreenY(z) }] }));
		} else {
			this.game.send(server => server.actionParam3(Action.MoveEntity, { entityId: id, x, y }));
		}
	}

	private canEditObject(entity: Entity) {
		if (entity.id === 0 || entity.type === PONY_TYPE)
			return false;

		const isMove = this.mode === MapTool.Move;

		switch (this.scope) {
			case MapToolScope.House:
				return hasFlag(entity.state, EntityState.Editable) && isHouseObject(entity.type) &&
					(isMove || !isMoveOnlyObject(entity.type)) && (this.tool !== MapTool.Recolor || hasVariants(entity.type));
			case MapToolScope.Fire: {
				const crc = entity.options?.ownershipCRC;
				const accountId = this.game.__model.__account?.id;
				return !!crc && (this.game.__mod > RoleState.Op || (!!accountId && entityCRC(entity.id, entity.type, accountId) === crc));
			}
			default:
				return !wallTypesEntities.includes(entity.type) && !isHidden(entity) &&
					!(this.game.editor.ignoreGiantLights && massiveLights.has(entity.type)) &&
					(isMove || !isMoveOnlyObject(entity.type)) && (this.tool !== MapTool.Recolor || hasVariants(entity.type));
		}
	}

	private pickObject(position: Point): Entity | undefined {
		const map = this.game.__map;
		const picked = (this.scope === MapToolScope.Editor ? pickAnyEntities(map, position) : pickEntities(map, position, true, false, true))
			.filter(e => this.canEditObject(e));

		if (picked.length) {
			return picked.reduce((a, b) => (b.y + b.order) > (a.y + a.order) ? b : a);
		}

		if (this.usingTouch) {
			const distance = (e: Entity) => Math.hypot(e.x - position.x, e.y - position.y);
			const around = pickEntitiesAroundPoint(map.__entities, position, TOUCH_PICK_RANGE).filter(e => this.canEditObject(e));
			return around.length ? around.reduce((a, b) => distance(b) < distance(a) ? b : a) : undefined;
		}

		return undefined;
	}

	private startCarrying(position: Point, clone: boolean) {
		const entity = this.pickObject(position);
		this.target = undefined;

		if (entity) {
			this.carried = { entity, clone, objectType: entity.type, x: entity.x, y: entity.y };
			this.dragOffset = point(entity.x - position.x, entity.y - position.y);
		}
	}

	private moveCarried(x: number, y: number) {
		if (this.carried) {
			this.carried.x = roundPositionX(x);
			this.carried.y = roundPositionY(y);
		}
	}

	private canDropCarried({ entity, objectType, clone, x, y }: CarriedObject) {
		return this.canPlaceAt(objectType, x, y, clone ? undefined : entity);
	}

	private dropCarried() {
		const { carried } = this;

		if (!carried || !this.canDropCarried(carried))
			return false;

		if (carried.clone) {
			this.placeObject(carried.objectType, carried.x, carried.y);
		} else {
			this.moveObject(carried.entity, carried.x, carried.y);
		}

		this.carried = undefined;
		return true;
	}
}
