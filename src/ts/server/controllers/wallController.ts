import { fromByteArray, toByteArray } from 'base64-js';
import { Controller, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { tileHeight } from '../../common/constants';
import { WallType, Entity, CreateEntityMethod } from '../../common/interfaces/interfaces';
import { walls, Walls } from '../../common/entities';
import { findPublicMapForController, IMapConfig } from './controllerUtils';

interface WallEntities {
	wallHShort: CreateEntityMethod;
	wallVShort: CreateEntityMethod;
	wallH: CreateEntityMethod;
	wallV: CreateEntityMethod;
	wallCorners: CreateEntityMethod[];
	wallCornersShort: CreateEntityMethod[];
	wallCutR: CreateEntityMethod;
	wallCutL: CreateEntityMethod;
}

export class WallController extends Controller {
	name = 'wall-controller';
	private readonly version = '_2v_';
	top = 0;
	lockOuterWalls = false;
	onlyReplaceableOuterWalls = false;
	lockAllWalls = false;
	private tall = false;
	private width: number;
	private height: number;
	private yOffset: number;
	private hWalls = new Map<number, Entity>();
	private vWalls = new Map<number, Entity>();
	private cWalls = new Map<number, Entity>();
	private lockedTiles = new Set<string>();

	constructor(private world: World, private map: ServerMap) {
		super();
		this.width = map.width + 1;
		this.height = map.height + 1;
		this.yOffset = 3 / tileHeight;
	}
	static deserialize(value: string, world: World): WallController {
		const data = JSON.parse(value) as IMapConfig;
		const map = findPublicMapForController(world, data);
		return new WallController(world, map);
	}
	serialize(): string {
		return JSON.stringify({ map: this.map.id } as IMapConfig);
	}
	initialize() {}
	update() {}

	toggleWall(x: number, y: number, isXAxis: boolean, wallType: WallType): boolean {
		if (this.lockAllWalls) return false;
		if (x < 0 || y < 0 || x >= this.width || y >= this.height)
			return false;

		if (this.lockedTiles.has(`${x},${y}:${wallType}`))
			return false;

		if (this.lockedTiles.has(`${x},${y}:*`))
			return false;

		if (isXAxis && this.lockedTiles.has(`${x},${y}:xAxis`))
			return false;

		if (!isXAxis && this.lockedTiles.has(`${x},${y}:yAxis`))
			return false;

		const hash = this.getHash(x, y);
		const walls = isXAxis ? this.hWalls : this.vWalls;
		const entity = walls.get(hash);

		if (isXAxis && x === (this.width - 1))
			return false;

		if (!isXAxis && y === (this.height - 1))
			return false;

		const canReplace = this.onlyReplaceableOuterWalls && wallType !== WallType.None;
		if (this.lockOuterWalls) {
			if (!canReplace) {
				if (isXAxis && (y <= this.top || y === (this.width - 1))) {
					return false;
				}
				if (!isXAxis && (x === 0 || x === (this.height - 1) || y < this.top))
					return false;
			}
		}

		if (wallType === WallType.None) {
			if (entity) {
				this.world.removeEntity(entity, this.map);
			}
			walls.delete(hash);
			this.updateCorners(x, y);
			return false;
		}
		const wallsObject = this.getWalls(wallType);

		let result = false;
		if (entity) {
			this.world.removeEntity(entity, this.map);
			walls.delete(hash);
		}

		if (isXAxis) {
			const ctor = this.getYAxisCtor(x, y, wallsObject);
			const newEntity = this.world.addEntity(ctor(x + 0.5, y + this.yOffset), this.map);
			walls.set(hash, newEntity);
			result = true;
		} else {
			const ctor = this.getXAxisCtor(x, y, wallsObject);
			const newEntity = this.world.addEntity(ctor(x, y + 0.5), this.map);
			walls.set(hash, newEntity);
			result = true;
		}

		this.updateCorners(x, y);
		return result;
	}

	setWall(x: number, y: number, isXAxis: boolean, wallType: WallType) {
		if (x < 0 || y < 0 || x >= this.width || y >= this.height)
			return WallType.None;

		if (isXAxis) {
			const wType = this.getHorizontalWallTypeAt(x, y);
			if (wType === wallType) return wallType;
			this.toggleWall(x, y, isXAxis, wallType);

			return wType;
		} else {
			const wType = this.getVerticalWallTypeAt(x, y);
			if (wType === wallType) return wallType;
			this.toggleWall(x, y, isXAxis, wallType);

			return wType;
		}
	}

	getWallTypeAt(x: number, y: number, isXAxis: boolean): WallType {
		return isXAxis ? this.getHorizontalWallTypeAt(x, y) : this.getVerticalWallTypeAt(x, y);
	}

	lockWall(x: number, y: number, type: WallType | '*' | 'xAxis' | 'yAxis') {
		this.lockedTiles.add(`${x},${y}:${type}`);
	}

	serializeUser() {
		const size = this.width * this.height;
		const arraySize = Math.ceil(size / 8) + Math.ceil(size / 8);
		const data = new Uint8Array(arraySize);
		const wallTypes: number[] = [];
		let offset = 0;
		let wOffset = 0;

		for (let i = 0; i < size; i += 8, offset++, wOffset++) {
			let value = 0;

			for (let j = 0; j < 8; j++) {
				if (this.vWalls.get(i + j)) {
					value |= (1 << j);
					wallTypes.push(this.getVerticalWallTypeHash(i + j));
				}
			}
			data[offset] = value;
		}

		for (let i = 0; i < size; i += 8, offset++) {
			let value = 0;

			for (let j = 0; j < 8; j++) {
				if (this.hWalls.get(i + j)) {
					value |= (1 << j);
					wallTypes.push(this.getHorizontalWallTypeHash(i + j));
				}
			}
			data[offset] = value;
		}
		const wallTypes8Array = new Uint8Array(wallTypes.length);
		wallTypes.forEach((w, i) => wallTypes8Array[i] = w);

		return `${this.version}|${fromByteArray(data)}|${fromByteArray(wallTypes8Array)}`;
	}
	deserializeUser(width: number, height: number, serialized: string) {
		const temp = this.lockOuterWalls;
		this.lockOuterWalls = false;
		this.removeWalls();
		const serializedArray = serialized.split('|');
		const useVersion2 = serializedArray[0] === this.version;
		if (useVersion2) {
			serialized = serializedArray[1];
		}
		const data = toByteArray(serialized);
		let walls: number[]|undefined = undefined;
		if (useVersion2 && serializedArray[2]) {
			walls = [];
			const wallTypes8Array = toByteArray(serializedArray[2]);
			for (let i = 0; i < wallTypes8Array.length; i++) {
				walls.push(wallTypes8Array[i]);
			}
		}
		const size = (width + 1) * (height + 1);
		let offset = 0;

		for (let i = 0; i < size; i += 8, offset++) {
			let value = data[offset];

			for (let j = 0; j < 8; j++) {
				if (((value & (1 << j)) !== 0)) {
					if (useVersion2) {
						const x = (i + j) % (width + 1);
						const y = Math.floor((i + j) / (width + 1));
						const wallType =  useVersion2 && walls ? walls.shift() : WallType.Wood;
						this.toggleWall(x, y, false, wallType || WallType.Wood);
					} else {
						const x = (i + j) % (width + 1);
						const y = Math.floor((i + j) / (width + 1));
						this.toggleWall(x, y, false, WallType.Wood);
					}
				}
			}
		}
		for (let i = 0; i < size; i += 8, offset++) {
			let value = data[offset];
			for (let j = 0; j < 8; j++) {
				if (((value & (1 << j)) !== 0)) {
					if (useVersion2) {
						const x = (i + j) % (width + 1);
						const y = Math.floor((i + j) / (width + 1));
						const wallType =  useVersion2 && walls ? walls.shift() : WallType.Wood;
						this.toggleWall!(x, y, true, wallType || WallType.Wood);
					} else {
						const x = (i + j) % (width + 1);
						const y = Math.floor((i + j) / (width + 1));
						this.toggleWall!(x, y, true, WallType.Wood);
					}
				}
			}
		}
		this.lockOuterWalls = temp;
	}


	removeWalls() {
		this.vWalls.forEach((entity, hash) => {
			this.world.removeEntity(entity, this.map);
			this.vWalls.delete(hash);
		});
		this.hWalls.forEach((entity, hash) => {
			this.world.removeEntity(entity, this.map);
			this.hWalls.delete(hash);
		});
		this.cWalls.forEach((entity, hash) => {
			this.world.removeEntity(entity, this.map);
			this.cWalls.delete(hash);
		});
	}

	toggleTall() {
		this.tall = !this.tall;
		this.hWalls.forEach((entity, hash) => {
			const wallsObject = walls.find(e => e && e.containsWallType(entity.type));
			if (!wallsObject) return;
			const x = Math.round(entity.x - 0.5);
			const y = Math.round(entity.y - this.yOffset);
			const ctor =  this.getYAxisCtor(x, y, wallsObject);
			this.world.removeEntity(entity, this.map);
			const replaced = this.world.addEntity(ctor(entity.x, entity.y), this.map);
			this.hWalls.set(hash, replaced);
			this.updateCorners(x, y);
		});
		this.vWalls.forEach((entity, hash) => {
			const wallsObject = walls.find(e => e && e.containsWallType(entity.type));
			if (!wallsObject) return;
			const x = Math.round(entity.x);
			const y = Math.round(entity.y - 0.5);
			const ctor =  this.getXAxisCtor(x, y, wallsObject);
			this.world.removeEntity(entity, this.map);
			const replaced = this.world.addEntity(ctor(entity.x, entity.y), this.map);
			this.vWalls.set(hash, replaced);
			this.updateCorners(x, y);
		});

	}

	isTall(_x: number, _y: number) {
		return this.tall;
	}

	private getXAxisCtor(x: number, y: number, { wallV, wallVShort }: WallEntities) {
		return (x === 0 || x === (this.width - 1) || this.isTall(x, y)) ? wallV : wallVShort;
	}
	private getYAxisCtor(x: number, y: number, { wallH, wallCutL, wallCutR, wallHShort }: WallEntities) {
		return (y <= this.top || this.isTall(x, y)) ? wallH : (x === 0 ? wallCutL : (x === (this.width - 2) ? wallCutR : wallHShort));
	}

	private updateCorners(x: number, y: number) {
		this.updateCorner(x, y);
		this.updateCorner(x + 1, y);
		this.updateCorner(x, y + 1);
	}

	private getHash(x: number, y: number) {
		return x + y * this.width;
	}

	private getHorizontalWallTypeHash(hash: number) {
		let entity = this.hWalls.get(hash);
		if (entity) {
			const type = entity.type;
			const wall = walls.find(e => e && e.containsWallType(type));
			if (wall) {
				return wall.type;
			}
		}
		return WallType.None;
	}

	private getHorizontalWallTypeAt(x: number, y: number) {
		const hash = this.getHash(x, y);
		return this.getHorizontalWallTypeHash(hash);
	}

	private getVerticalWallTypeAt(x: number, y: number) {
		const hash = this.getHash(x, y);
		return this.getVerticalWallTypeHash(hash);
	}
	private getVerticalWallTypeHash(hash: number) {
		let entity = this.vWalls.get(hash);
		if (entity) {
			const type = entity.type;
			const wall = walls.find(e => e && e.containsWallType(type));
			if (wall) {
				return wall.type;
			}
		}
		return WallType.None;
	}

	private calcCorner(x: number, y: number) {
		// top right bottom left
		return (this.vWalls.get(this.getHash(x, y - 1)) ? 8 : 0)
			+  (this.hWalls.get(this.getHash(x, y)) ? 4 : 0)
			+  (this.vWalls.get(this.getHash(x, y)) ? 2 : 0)
			+  (this.hWalls.get(this.getHash(x - 1, y)) ? 1 : 0);
	}

	private cornerType(x: number, y: number) {
		let wallType = this.getHorizontalWallTypeAt(x, y);
		if (!wallType) wallType =  this.getHorizontalWallTypeAt(x - 1, y);
		if (!wallType) wallType = this.getVerticalWallTypeAt(x, y);
		if (!wallType) wallType = this.getVerticalWallTypeAt(x, y - 1);
		return wallType ? wallType : WallType.Wood;
	}

	get count() {
		return this.vWalls.size + this.hWalls.size;
	}

	private updateCorner(x: number, y: number) {
		if (x < 0 || y < 0 || x >= this.width || y >= this.height)
			return;

		const hash = this.getHash(x, y);
		const top = this.top;
		const isOutside = x === 0 || y <= top || x === this.map.width || this.isTall(x, y);
		const current = this.cWalls.get(hash);
		let calc = this.calcCorner(x, y);
		const cornerType = this.cornerType(x, y) || WallType.Metal;
		const { wallCorners, wallCornersShort} = this.getWalls(cornerType);

		const corners = isOutside ? wallCorners : wallCornersShort;


		if (!current || current.type !== corners[calc].type) {
			if (current) {
				this.world.removeEntity(current, this.map);
			}
			if (calc) {
				const newEntity = this.world.addEntity(corners[calc](x, y + this.yOffset), this.map);
				this.cWalls.set(hash, newEntity);

			} else {
				this.cWalls.delete(hash);
			}
		}
	}

	private getWalls(wallType: WallType) {
		let wall = walls[wallType];
		if (!wall) {
			DEVELOPMENT && console.error(`Wall type ${wallType} does not exist!`);
			wall = walls.find(e => e); // if doesn't exist we find one that does;
		}
		if (!wall) throw new Error('Cannot find a single existence of walls!');

		return this.wallsOfWall(wall);
	}

	private wallsOfWall(wall: Walls): WallEntities {
		return {
			wallHShort : wall.wallHShort,
			wallVShort : wall.wallVShort,
			wallH : wall.wallH,
			wallV : wall.wallV,
			wallCorners : wall.wallCorners,
			wallCornersShort : wall.wallCornersShort,
			wallCutR : wall.wallCutR,
			wallCutL : wall.wallCutL
		};
	}
}
