import { withAlphaFloat } from '../common/color';
import { CYAN, ORANGE, WHITE } from '../common/colors';
import { EDITOR_SELECTION_SENSITIVITY, tileHeight, tileWidth } from '../common/constants';
import { Placable } from '../common/entities/entitiesCategories';
import {
	Camera, EntitiesEditorInfo, Entity, PaletteSpriteBatch, Point, Rect, RoleState, ServerFlags
} from '../common/interfaces/interfaces';
import { toScreenX, toScreenY } from '../common/positionUtils';
import { isEntityInBounds } from '../common/bounds';
import { rect } from '../common/rect';
import { drawTilePreview } from '../common/tileUtils';
import { clamp, point, removeItem } from '../common/utils';
import { drawOutline } from '../graphics/graphicsUtils';
import { hasFeatureFlag } from './clientUtils';
import { PonyTownGame } from './game';
import { UserInput } from './input/input';
import { getBrushArea, getStrokePoints } from './mapTools/geometry';
import { getHeldMapTool, MapTool } from './mapTools/mapToolItems';
import { PointerTracker } from './mapTools/pointerTracker';
import {
	editorCloneEntities, editorDragEntities, editorDragPoints, editorMoveEntities, editorMovePoints,
	editorSelectEntities, editorSelectWaypointsPaths
} from './playerActions';

const MAX_BRUSH_SIZE = 250;
const WAY_POINT_PICK_RANGE = 0.25;

const enum PointerMode {
	None,
	Select,
	WayPoints,
	Paint,
}

interface PointDrag extends Point {
	draggingStart?: Point;
}


export class WorldEditor {
	public active = false;
	public type = 'stoneWall';
	public brushSize = 1;
	public tile = -1;
	public elevation = '';
	public special = '';
	public draggingEntities= false;
	public draggingStart = point(0, 0);
	public selectingEntities = false;
	public selectedEntities: Entity[] =[];
	public ignoreClientSide = true;
	public ignoreGiantLights = true;
	public customLight = false;
	public lightColor = 'ffffff';
	public selectedPoints: PointDrag[] = [];
	public wayPoints: PointDrag[][] = [[]];
	public editingWayPoints = false;
	public flags: ServerFlags= 0;
	private initialized = false;
	private mode = PointerMode.None;
	private pointer = point(0, 0);
	private pointerStart: Point | undefined = undefined;
	private isDown = false;
	private paintedAreas = new Set<string>();
	private _placeableEditorEntities: Placable[] = [];
	private entityTypeToName = new Map<number, string>();
	private entityNameToTypes = new Map<string, number[]>();
	private editorInfo: EntitiesEditorInfo = {
		nameToTypes: [],
		names: [],
		typeToName: [],
	};

	constructor(private game: PonyTownGame) {
		game.input.addWalkDisabler(() => game.input.usingTouch && this.mode !== PointerMode.None);
		game.input.onPressed(UserInput.EDITOR_BRUSH_INCREASE, this.applied(() => this.changeBrushSize(1)));
		game.input.onPressed(UserInput.EDITOR_BRUSH_DECREASE, this.applied(() => this.changeBrushSize(-1)));
		if (BETA || hasFeatureFlag('editor')) {
			game.input.onPressed(UserInput.EDITOR_UNDO, () => {
				if (game.__mod) {
					game.send(server => server.editorAction({ type: 'undo' }));
				}
			});
			game.input.onPressed(UserInput.EDITOR_DELETE, this.applied(() => {
				if (this.editingWayPoints && this.selectedPoints.length) {
					const wayPointsToRemove: {path: PointDrag[], selected: PointDrag}[] = [];
					for (const path of this.wayPoints) {
						for (const selected of this.selectedPoints) {
							wayPointsToRemove.push({path, selected});
						}
					}
					for (const remove of wayPointsToRemove) {
						removeItem(remove.path, remove.selected);
					}
					const emptyPaths = this.wayPoints.filter(w => !w.length);
					for (const emptyPath of emptyPaths) {
						removeItem(this.wayPoints, emptyPath);
					}
					this.selectedPoints = [];
				} else {
					const entities = this.selectedEntities.map(e => e.id);
					game.send(server => server.editorAction({ type: 'remove', entities }));
					this.selectedEntities.length = 0;
				}
			}));

			[
				{ key: UserInput.EDITOR_LEFT,	dx: -1 / tileWidth, dy: 0 },
				{ key: UserInput.EDITOR_RIGHT,	dx: 1 / tileWidth, 	dy: 0 },
				{ key: UserInput.EDITOR_UP, 	dx: 0,				dy: -1 / tileHeight },
				{ key: UserInput.EDITOR_DOWN, 	dx: 0,				dy: 1 / tileHeight },
			].forEach(({ key: ev, dx, dy }) => game.input.onPressed(ev, () => {
				this.selectedEntities.forEach(({ id, x, y, z }) => {
					game.send(server => server.editorAction({
						type: 'move',
						entities: [{ id, x: x + dx, y: y + dy, z: toScreenY(z) }],
					}));
				});
			}));
		}
	}

	async init() {
		if (this.initialized || this.game.__model.mod < RoleState.Mod)
			return false;
		this.initialized = true;
		try {
			const data = await this.game.__model.getEntities();
			data.typeToName.forEach(({ type, name }) => this.entityTypeToName.set(type, name));
			data.nameToTypes.forEach(({ types, name }) => this.entityNameToTypes.set(name, types));
			this.editorInfo = data;
		} catch (_) {
			this.initialized = false;
		}
		return true;
	}

	get hasPreview() {
		return this.mode !== PointerMode.None;
	}

	update({ isDown, isPressed, isReleased }: PointerTracker, pointer: Point) {
		const mode = this.getPointerMode();
		const previous = this.pointer;
		this.isDown = isDown;

		if (this.mode !== mode) {
			this.mode = mode;
			this.pointerStart = undefined;
			this.draggingEntities = false;
		}

		this.pointer = pointer;

		if (mode === PointerMode.None)
			return false;

		if (isPressed) {
			this.pointerStart = pointer;
			this.paintedAreas.clear();
		}

		if (this.pointerStart) {
			if (mode === PointerMode.Paint) {
				this.paint(isPressed ? pointer : previous, pointer);
			} else {
				if (isPressed) {
					this.startDragging(pointer);
				}
				this.updateSelection(this.pointerStart, isDown);
			}
		}

		if (isReleased) {
			this.pointerStart = undefined;
		}

		return true;
	}

	draw(batch: PaletteSpriteBatch, camera: Camera) {
		const { game, pointer } = this;

		if (this.mode === PointerMode.Paint) {
			const { x, y, w, h } = getBrushArea(pointer, this.brushSize);
			const isVisible = !game.input.usingTouch || this.isDown;

			if (isVisible) {
				game.tileSets && drawTilePreview(batch, game.tileSets, game.__map, camera, rect(x, y, w, h), this.tile);
				drawOutline(batch, WHITE, x * tileWidth, y * tileHeight, w * tileWidth, h * tileHeight);
			}
			return;
		}

		if (this.mode === PointerMode.WayPoints) {
			for (const path of this.wayPoints) {
				for (const p of path) {
					const color = this.selectedPoints.includes(p) ? ORANGE : CYAN;
					batch.drawRect(color, toScreenX(p.x) - 2, toScreenY(p.y) - 2, 4, 4);
				}
			}
		}

		if (this.pointerStart && !this.draggingEntities && this.isDragged(this.pointerStart)) {
			const { x, y, w, h } = this.getSelectionRect(this.pointerStart);
			drawOutline(
				batch, withAlphaFloat(WHITE, 0.8), toScreenX(x), toScreenY(y),
				Math.round(w * tileWidth), Math.round(h * tileHeight));
		}
	}

	private getPointerMode() {
		if (!this.active || this.game.__mod < RoleState.Mod || !hasFeatureFlag('editor')) {
			return PointerMode.None;
		} else if (this.editingWayPoints) {
			return PointerMode.WayPoints;
		} else if (this.selectingEntities) {
			return PointerMode.Select;
		} else if (this.tile !== -1 && getHeldMapTool(this.game.__player?.hold) === MapTool.None) {
			return PointerMode.Paint;
		} else {
			return PointerMode.None;
		}
	}

	private changeBrushSize(change: number) {
		this.brushSize = clamp(this.brushSize + change, 1, MAX_BRUSH_SIZE);
	}

	private paint(from: Point, to: Point) {
		const { __map: map } = this.game;

		for (const p of getStrokePoints(from, to)) {
			const area = getBrushArea(p, this.brushSize);
			const key = `${area.x},${area.y}`;

			if (!this.paintedAreas.has(key) && area.x < map.width && area.y < map.height && area.x + area.w > 0 && area.y + area.h > 0) {
				this.paintedAreas.add(key);
				this.game.send(server => server.editorAction({
					type: 'tile', x: area.x, y: area.y, tile: this.tile, size: this.brushSize,
				}));
			}
		}
	}

	private startDragging(pointer: Point) {
		const { input } = this.game;

		if (input.shift || input.ctrl)
			return;

		if (this.mode === PointerMode.WayPoints) {
			if (this.selectedPoints.some(p => Math.hypot(p.x - pointer.x, p.y - pointer.y) < WAY_POINT_PICK_RANGE)) {
				editorMovePoints(this.game, pointer);
			}
		} else if (this.selectedEntities.some(e => isEntityInBounds(e, pointer.x, pointer.y, 0))) {
			if (input.alt) {
				editorCloneEntities(this.game);
			}
			editorMoveEntities(this.game, pointer);
		}
	}

	private updateSelection(start: Point, isDown: boolean) {
		const { input } = this.game;
		const isDragged = this.isDragged(start);

		if (this.draggingEntities && (isDown || isDragged)) {
			if (isDragged) {
				if (this.mode === PointerMode.WayPoints) {
					editorDragPoints(this.game, this.pointer, isDown);
				} else {
					editorDragEntities(this.game, this.pointer, isDown);
				}
			}
		} else if (!isDown) {
			this.draggingEntities = false;
			const area = isDragged ? this.getSelectionRect(start) : rect(start.x, start.y, 0, 0);

			if (this.mode === PointerMode.WayPoints) {
				this.game.apply(() => editorSelectWaypointsPaths(this.game, area, input.ctrl));
			} else {
				editorSelectEntities(this.game, area, input.shift, input.ctrl);
			}
		}
	}

	private isDragged(start: Point) {
		return Math.abs(toScreenX(this.pointer.x) - toScreenX(start.x)) > EDITOR_SELECTION_SENSITIVITY ||
			Math.abs(toScreenY(this.pointer.y) - toScreenY(start.y)) > EDITOR_SELECTION_SENSITIVITY;
	}

	private getSelectionRect(start: Point): Rect {
		const x = Math.min(start.x, this.pointer.x);
		const y = Math.min(start.y, this.pointer.y);
		return rect(x, y, Math.abs(start.x - this.pointer.x), Math.abs(start.y - this.pointer.y));
	}

	private applied(func: () => void) {
		return () => this.game.apply(func);
	}

	getEntityNames() {
		return this.editorInfo.names;
	}

	getEntityTypes() {
		return this.editorInfo.typeToName;
	}

	getEntityTypesFromName(name: string) {
		return this.entityNameToTypes.get(name);
	}

	getEntityNameFromType(type: number) {
		return this.entityTypeToName.get(type);
	}

	get placeableEditorEntities() {
		if (this._placeableEditorEntities.length) {
			return this._placeableEditorEntities;
		} else {
			this._placeableEditorEntities = this.getEditorEntities();
		}
		return this._placeableEditorEntities;
	}

	getEditorEntities(): Placable[] {
		const placable: Placable[] = [];
		this.getEntityNames().forEach(name => {
			const types = this.getEntityTypesFromName(name);
			if (types && types.length > 0) {
				placable.push({name, types: types});
			}
		});
		return placable;
	}
}
