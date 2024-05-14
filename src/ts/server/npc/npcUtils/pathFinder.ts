import { PATH_FINDER_NODES_STEP } from '../../../common/constants';
import { Point, Rect } from '../../../common/interfaces/interfaces';
import { isCollidingPathFinder } from '../../../common/region';
import { distance, distanceXY, includes, point, pointInRect, pushUniq, removeItem, shuffle } from '../../../common/utils';
import { ServerMap } from '../../serverInterfaces';


// NOTE: This is not optimized(we are getting there slowly) and should not be used for future NPCs
// better structure is needed as this one is creating a lot of memory garbage!
export class PathFinder {
	// Whatever you do. DO NOT REMOVE LIMIT
	// These are keeping server from crashing "running out of memory"
	private readonly CACHE_LIMIT = 10000;
	private readonly DISCOVERY_LIMIT = 3500;
	private readonly tolerance = 1;
	private readonly step = PATH_FINDER_NODES_STEP;
	private from: PathNode;
	private to: PathNode;
	private cache = new Map<string, PathNode>();

	private closed: PathNode[] = [];
	private open: PathNode[] = [];
	private lastNode?: PathNode;
	unsuccessful = false;

	constructor(private map: ServerMap, from: Point, to: Point, private restrictedArea?: Rect[], private readonly airline = false, private readonly isColliding: (x: number, y: number) => boolean = () => false) {
		let toX = Math.round(to.x);
		let toY = Math.round(to.y);

		if (isCollidingPathFinder(toX, toY, map, airline) || isColliding(toX, toY)) {
			const points: Point[] = [];
			const sc = this.step * 2;
			for (let xx = toX - sc; xx <= toX + sc; xx += this.step) {
				for (let yy = toY - sc; yy <= toY + sc; yy += this.step) {
					if (!isCollidingPathFinder(xx, yy, map, airline) && !isColliding(xx, yy)) {
						points.push(point(xx, yy));
					}
				}
			}
			if (points.length) {
				shuffle(points);
				const p = points[0];
				toX = p.x;
				toY = p.y;
			} else {
				this.unsuccessful = true;
			}
		}

		const fromX = Math.round(from.x);
		const fromY = Math.round(from.y);
		const dist = distanceXY(toX, toY, fromX, fromY);
		this.from = new PathNode(fromX, fromY, true);
		this.to = new PathNode(toX, toY, true);

		this.from.fromDist = 0;
		this.to.fromDist = dist;

		this.from.toDist = dist;
		this.to.toDist = 0;

		this.from.calc = this.from.toDist + this.from.fromDist;
		this.to.calc = this.to.toDist + this.to.fromDist;
		// attachDebugMethod('pathFinder', this);
	}

	find() {
		if (this.unsuccessful)
			return;
		this.open.push(this.from);

		while (this.open.length) {
			const current = this.open.sort((a,b) => a.calc < b.calc ? -1 : 1)[0];
			removeItem(this.open, current);
			pushUniq(this.closed, current);
			if (this.open.length > this.DISCOVERY_LIMIT || this.closed.length > this.DISCOVERY_LIMIT || this.cache.size > this.CACHE_LIMIT){
				this.lastNode = current;
				this.unsuccessful = true;
				return;
			}
			if (distance(current, this.to) < this.tolerance) {
				this.lastNode = current;
				return;
			}
			const neighbors = this.getNeighbors(current.x, current.y);
			for (const neighbor of neighbors) {
				if (includes(this.closed, neighbor) || !neighbor.walkable) {
					continue;
				}

				const actualDistance = current.fromDist + distance(current, neighbor);
				if (actualDistance < neighbor.fromDist || !includes(this.open, neighbor)) {
					neighbor.fromDist = actualDistance;
					neighbor.toDist = distance(neighbor, this.to);
					neighbor.setParent(current);
					if (!includes(this.open, neighbor)) {
						pushUniq(this.open, neighbor);
					}
				}
			}
		}
	}

	trace() {
		if (this.lastNode) {
			const path: Point[] = [];
			this.lastNode.buildPath(path);
			return path;
		} else {
			return [];
		}
	}
	private getNeighbors(x: number, y: number) {
		const nodes: PathNode[] = [];
		for (let xx = x - this.step; xx <= x + this.step; xx += this.step) {
			for (let yy = y - this.step; yy <= y + this.step; yy += this.step) {
				if (xx === x && yy === y) {
					continue;
				}
				const key = PathNode.getKey(xx, yy);
				const node = this.cache.get(key);

				if (node) {
					nodes.push(node);
				} else {
					let collider = isCollidingPathFinder(xx, yy, this.map, this.airline) || this.isColliding(xx, yy);
					if (!collider && this.restrictedArea) {
						for (const rect of this.restrictedArea) {
							if (pointInRect(xx, yy, rect)) {
								collider = true;
								break;
							}
						}
					}
					const node = new PathNode(xx, yy, !collider);
					node.fromDist = distanceXY(this.from.x, this.from.y, xx, yy);
					node.toDist = distanceXY(this.to.x, this.to.y, xx, yy);
					node.calc = node.fromDist + node.toDist;
					nodes.push(node);
					this.cache.set(node.key, node);
				}
			}
		}
		return nodes;
	}
}

class PathNode {
	private parent: PathNode | undefined;
	public fromDist = 0;
	public toDist = 0;
	public calc = 0;

	public readonly key: string;
	constructor(public readonly x: number, public readonly y: number, public readonly walkable: boolean) {
		this.key = PathNode.getKey(x, y);
	}
	static getKey(x: number, y: number) {
		return `${x.toFixed(2)}:${y.toFixed(2)}`;
	}
	setParent(node: PathNode) {
		this.parent = node;
	}
	buildPath(points: Point[], ) {
		if (!this.parent) {
			return;
		}
		points.push(point(this.x, this.y));
		this.parent.buildPath(points);
	}
}
