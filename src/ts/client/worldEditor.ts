import { tileHeight, tileWidth } from '../common/constants';
import { Placable } from '../common/entities/entitiesCategories';
import { EntitiesEditorInfo, Entity, Point, RoleState, ServerFlags } from '../common/interfaces/interfaces';
import { toScreenY } from '../common/positionUtils';
import { point, removeItem } from '../common/utils';
import { hasFeatureFlag } from './clientUtils';
import { PonyTownGame } from './game';
import { UserInput } from './input/input';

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
	private _placeableEditorEntities: Placable[] = [];
	private entityTypeToName = new Map<number, string>();
	private entityNameToTypes = new Map<string, number[]>();
	private editorInfo: EntitiesEditorInfo = {
    	nameToTypes: [],
    	names: [],
    	typeToName: [],
	};

	constructor(private game: PonyTownGame) {
    	if (BETA || hasFeatureFlag('editor')) {
    		// editor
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
    	} catch (error) {
    		this.initialized = false;
    	}
    	return true;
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
