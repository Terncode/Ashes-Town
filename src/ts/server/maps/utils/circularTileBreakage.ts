import { SECOND } from '../../../common/constants';
import { CreateEntityMethod, TileType } from '../../../common/interfaces';
import { getTile } from '../../../common/tileUtils';
import { delay, getXandYFromDegrees, last, shuffle } from '../../../common/utils';
import { ServerMap } from '../../serverInterfaces';
import { getTileKey, isTileLocked, setTile } from '../../serverMap';
import { World } from '../../world';
import { effectEntity } from './mapUtils';

interface TileLocation {
	x: number;
	y: number;
	tile: TileType;
}

export interface TileBreakageAnimator {
	at: number;
	delay: number;
}

export type TileBreakageInRadiusSpecification = {
	[K in TileType]?: {
		effect?: {
            entity: CreateEntityMethod;
            timeout?: number;
        };
		replacerTile: TileType
	}
}


export class CircularTileBreakageInRadius {
    private precision = 5;
    private affectedTiles: TileLocation[][];
    private restoreMemory: TileLocation[] = [];

    constructor(private x: number, private y: number,
        private degrees: number, private def: TileBreakageInRadiusSpecification,
        private map: ServerMap, private world: World, private tileBreakageAnimator: TileBreakageAnimator = { at: 5, delay: 50 }) {
    	this.affectedTiles = this.createAffectedTiles();
    }

    private createAffectedTiles() {
    	const memory = new Set<number>();
    	const circles: TileLocation[][] = [[]];
    	for (let i = 0; i < this.degrees; i += 0.5) {
    		if (this.tileBreakageAnimator.at % i) {
    			circles.push([]);
    		}
    		let lastArray = last(circles)!;
    		for (let j = 0; j < 360; j += this.precision) {
    			const result = getXandYFromDegrees(j, i);
    			const xx = Math.round(this.x + result.x);
    			const yy = Math.round(this.y + result.y);
    			const key = getTileKey(xx, yy, this.map);
    			if (memory.has(key))
    				continue;
    			memory.add(key);

    			const tile = getTile(this.map, xx, yy);
    			lastArray.push({ x:xx, y:yy, tile });
    		}
    	}
    	return circles;
    }
    getAffectedTiles() {
    	return this.affectedTiles;
    }

    async breakTiles() {
    	for (const circle of this.affectedTiles) {
    		for (const {x, y} of circle) {
    			if (isTileLocked(this.map, x, y)) {
    				continue;
    			}
    			const tile = getTile(this.map, x, y);
    			const replacer = this.def[tile];
        		if (replacer) {
    			    if (replacer.effect) {
    			        const r = replacer.effect.entity(x, y);
    			        effectEntity(r, this.map, this.world, replacer.effect.timeout || SECOND);
    			    }
    			    this.restoreMemory.push({x, y, tile});
    			    setTile(this.map, x, y, replacer.replacerTile);
    			}
    		}
    		await delay(this.tileBreakageAnimator.delay);
    	}
    }

    restore(size?: number): boolean {
    	shuffle(this.restoreMemory);
    	if (!size) {
    		size = this.restoreMemory.length;
    	}
    	for (let i = 0; i < size; i++) {
    		const r = this.restoreMemory.shift();
    		if (!r) {
    			return true;
    		}
    		setTile(this.map, r.x, r.y, r.tile);
    	}
    	return !this.restoreMemory.length;
    }
}
