import { tileHeight, tileWidth } from '../common/constants';
import { Entity, Point, ServerFlags } from '../common/interfaces';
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

    constructor(private game: PonyTownGame) {
    	if (BETA || hasFeatureFlag('editor')) {
    		// editor
    		game.input.onPressed(UserInput.EDITOR_UNDO, () => {
    			if (game.mod) {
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
    			this.selectedEntities.forEach(({ id, x, y }) => {
    				game.send(server => server.editorAction({
    					type: 'move',
    					entities: [{ id, x: x + dx, y: y + dy }],
    				}));
    			});
    		}));
    	}
    }
    private applied(func: () => void) {
    	return () => this.game.apply(func);
    }
}
