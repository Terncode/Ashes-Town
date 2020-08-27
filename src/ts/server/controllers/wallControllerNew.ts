import { fromByteArray, toByteArray } from 'base64-js';
import { Controller, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { tileHeight } from '../../common/constants';
import { WallType, Entity, CreateEntityMethod } from '../../common/interfaces';
import { walls, Walls } from '../../common/entities';
import { array } from '../../common/utils';
import { clamp } from 'lodash';

enum CornerUpdate {
	Left,
	Right,
	Bottom,
}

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

export class WallController implements Controller {
	private readonly version = '_2v_';
	top = 0;
	lockOuterWalls = false;
	private tall = false;
	private width: number;
	private height: number;
	private yOffset: number;
	private hWalls = new Map<number, Entity>();
	private vWalls = new Map<number, Entity>();
	private cWalls = new Map<number, Entity>();
	private lockedTiles = new Set<string>();

	constructor(private world: World, private map: ServerMap) {
		this.width = map.width + 1;
		this.height = map.height + 1;
		this.yOffset = 3 / tileHeight;
	}

	initialize() {}
	update() {}

	toggleWall(x: number, y: number, isXAxis: boolean, wallType: WallType): boolean {
		if (x < 0 || y < 0 || x >= this.width || y >= this.height)
			return false;

		if (this.lockedTiles.has(`${x},${y}:${wallType}`))
			return false;

		const hash = this.getHash(x, y);
		const walls = isXAxis ? this.hWalls : this.vWalls;
		const entity = walls.get(hash);

		if (isXAxis && x === (this.width - 1))
			return false;

		if (!isXAxis && y === (this.height - 1))
			return false;

		if (this.lockOuterWalls) {
			if (isXAxis && (y <= this.top || y === (this.width - 1)))
				return false;
			if (!isXAxis && (x === 0 || x === (this.height - 1) || y < this.top))
				return false;
		}

		if (wallType === WallType.None) {
			if (entity) {
				this.world.removeEntity(entity, this.map);
			}
			walls.delete(hash);
			this.updateCorners(x, y, wallType);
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

		this.updateCorners(x, y, wallType);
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

	// removeWall(x: number, y: number, isXAxis: boolean) {
	// 	if (x < 0 || y < 0 || x >= this.width || y >= this.height)
	// 		return WallType.None;

	// 		if (isXAxis) {
	// 			if (wType === WallType.None) {
	// 				this.toggleWall(x, y, isXAxis, wallType);
	// 			}
	// 			return wType;
	// 		} else {
	// 			if (wType !== WallType.None) {
	// 				this.toggleWall(x, y, isXAxis, wallType);
	// 			}
	// 			return wType;
	// 		}
	// }


	lockWall(x: number, y: number, type: WallType) {
		this.lockedTiles.add(`${x},${y}:${type}`);
	}

	serialize() {
		const hWalls = array<Entity | undefined>(this.width * this.height, undefined);
		const vWalls = array<Entity | undefined>(this.width * this.height, undefined);
		this.vWalls.forEach((entity, hash) => {
			vWalls[hash] = entity;
		});
		this.hWalls.forEach((entity, hash) => {
			hWalls[hash] = entity;
		});


		const data = new Uint8Array(Math.ceil(vWalls.length / 8) + Math.ceil(hWalls.length / 8));
		const walls = new Uint8Array(Math.ceil(vWalls.length / 8) + Math.ceil(hWalls.length / 8));
		let offset = 0;

		for (let i = 0; i < vWalls.length; i += 8, offset++) {
			let value = 0;

			let hash = 0;
			for (let j = 0; j < 8; j++) {
				if (vWalls[i + j]) {
					value |= (1 << j);
					hash = i + j;
				}
			}

			data[offset] = value;
			walls[offset] = this.getVerticalWallTypeHash(hash);
		}

		for (let i = 0; i < hWalls.length; i += 8, offset++) {
			let value = 0;


			let hash = 0;
			for (let j = 0; j < 8; j++) {
				if (hWalls[i + j]) {
					value |= (1 << j);
					hash = i + j;
				}
			}

			data[offset] = value;
			walls[offset] = this.getHorizontalWallTypeHash(hash);
		}

		return `${this.version}|${fromByteArray(data)}|${fromByteArray(walls)}`;
	}
	deserialize(width: number, height: number, serialized: string) {
		const temp = this.lockOuterWalls;
		this.lockOuterWalls = false;
		this.removeWalls();
		const serializedArray = serialized.split('|');
		const useVersion2 = serializedArray[0] === this.version;
		if (useVersion2) {
			serialized = serializedArray[1];
		}

		const data = toByteArray(serialized);
		let walls: Uint8Array|undefined = undefined;
		if (useVersion2 && serializedArray[2]) {
			walls = toByteArray(serializedArray[2]);
		}
		const size = (width + 1) * (height + 1);
		let offset = 0;

		const hWalls = array<Entity | undefined>(width * height, undefined);
		const vWalls = array<Entity | undefined>(width * height, undefined);
		this.vWalls.forEach((entity, hash) => {
			vWalls[hash] = entity;
		});
		this.hWalls.forEach((entity, hash) => {
			hWalls[hash] = entity;
		});

		for (let i = 0; i < size; i += 8, offset++) {
			let value = data[offset];

			for (let j = 0; j < 8; j++) {
				if ((!!vWalls[i + j]) !== ((value & (1 << j)) !== 0)) {
					if (useVersion2) {
						const x = (i + j) % (width + 1);
						const y = Math.floor((i + j) / (width + 1));
						const wallType =  useVersion2 && walls ? walls[offset] : WallType.Wood;
						this.toggleWall!(x, y, false, wallType | WallType.Wood);
					} else {
						const x = (i + j) % (width + 1);
						const y = Math.floor((i + j) / (width + 1));

						this.toggleWall!(x, y, false, WallType.Wood);
					}
				}
			}
		}

		for (let i = 0; i < size; i += 8, offset++) {
			let value = data[offset];

			for (let j = 0; j < 8; j++) {
				if ((!!hWalls[i + j]) !== ((value & (1 << j)) !== 0)) {
					if (useVersion2) {
						const x = (i + j) % (width + 1);
						const y = Math.floor((i + j) / (width + 1));
						const wallType =  useVersion2 && walls ? walls[offset] : WallType.Wood;
						this.toggleWall!(x, y, true, wallType | WallType.Wood);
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

	private getXAxisCtor(x: number, y: number, { wallV, wallVShort }: WallEntities) {
		return (x === 0 || x === (this.width - 1) || this.isTall(x, y)) ? wallV : wallVShort;
	}
	private getYAxisCtor(x: number, y: number, { wallH, wallCutL, wallCutR, wallHShort }: WallEntities) {
		return (y <= this.top || this.isTall(x, y)) ? wallH : (x === 0 ? wallCutL : (x === (this.width - 2) ? wallCutR : wallHShort));
	}

	private updateCorners(x: number, y: number, fallback: WallType) {
		this.updateCorner(x, y, fallback, CornerUpdate.Left);
		this.updateCorner(x, y, fallback, CornerUpdate.Right);
		this.updateCorner(x , y, fallback, CornerUpdate.Bottom);
	}

	private getHash(x: number, y: number) {
		return x + y * this.width;
	}

	private getCornerTypeAt(x: number, y: number) {
		const hash = this.getHash(x, y);
		const entity = this.cWalls.get(hash);
		if (!entity) return WallType.None;
		return walls.find(e => e && e.type === entity.type) || WallType.None;
	}

	private getWallARoundPoints(x: number, y: number, offset = 4) {
		const offsetHalf = Math.round(offset * 0.5);
		const xOrg = clamp(x - offsetHalf, 0, this.width);
		const yOrg = clamp(y - offsetHalf, 0, this.height);
		const xEnd = x + offset;
		const yEnd = y + offset;
		let wallType = WallType.None;

		for (let x = xOrg; x <= xEnd; x++) {
			for (let y = yOrg; y <= yEnd; y++) {
				wallType = this.getWallTypeAt(x, y);
				if (wallType !== WallType.None) return wallType;
			}
		}
		return wallType;
	}

	private getWallTypeAt(x: number, y: number) {
		return this.getHorizontalWallTypeAt(x, y) || this.getVerticalWallTypeAt(x, y);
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
		const hash = this.getHash(x, y);
		// top right bottom left
		return (this.vWalls.get(this.getHash(x, y - 1)) ? 8 : 0)
			+  (this.hWalls.get(this.getHash(x, y)) ? 4 : 0)
			+  (this.vWalls.get(this.getHash(x, y)) ? 2 : 0)
			+  (this.hWalls.get(this.getHash(x - 1, y)) ? 1 : 0);
	}

	private updateCorner(x: number, y: number, _fallback: WallType, cornerUpdate: CornerUpdate) {
		const outOfBounds = (x: number, y: number) => {
			return (x < 0 || y < 0 || x >= this.width || y >= this.height);
		};


		let wallType: WallType;

		if (cornerUpdate === CornerUpdate.Left) {
			if (outOfBounds(x, y)) return;
			wallType = this.getWallTypeAt(x, y) || this.getWallARoundPoints(x, y);
		} else if (cornerUpdate === CornerUpdate.Right) {
			x++;
			if (outOfBounds(x, y)) return;
			wallType = this.getHorizontalWallTypeAt(x, y) || this.getHorizontalWallTypeAt(x - 1, y) || this.getVerticalWallTypeAt(x, y) || this.getWallARoundPoints(x, y);
		} else /*if (cornerUpdate === CornerUpdate.Bottom)*/ {
			y++;
			if (outOfBounds(x, y)) return;
			wallType = this.getWallTypeAt(x, y) || this.getWallTypeAt(x, y - 1) || this.getWallARoundPoints(x, y);
		}

		let hash = this.getHash(x, y);
		if (wallType === WallType.None) {
			this.removeCorner(x, y);
			return;
		}

		const { wallCorners, wallCornersShort } = this.getWalls(wallType);
		const top = this.top;
		const isOutside = x === 0 || y <= top || x === this.map.width || this.isTall(x, y);
		const corners = isOutside ? wallCorners : wallCornersShort;
		const current = this.cWalls.get(hash);
		const calc = this.calcCorner(x, y);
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

	private removeCorner(x: number, y: number) {
		if (x < 0 || y < 0 || x >= this.width || y >= this.height)
		return;
		const hash = this.getHash(x, y);
		const current = this.cWalls.get(hash);
		if (current) {
			this.world.removeEntity(current, this.map);
		}
		this.cWalls.delete(hash);
	}


	// private getWallTypeAt(x: number, y: number, isXAxis: boolean, fallback: WallType.Wood) {
	// 	const wallAxis = isXAxis ? this.hWalls : this.vWalls;
	// 	const a = this.getAt(wallAxis, x, y);
	// 	if (a) {
	// 		const wall = walls.find(e => e && e.containsWallType(a.type));
	// 		if (wall) {
	// 			this.wallsOfWall(wall);
	// 		}
	// 	}
	// 	return this.getWalls(fallback);
	// }

	private getCordsFromHash(hash: number) {
		const x = (hash) % (this.width + 1);
		const y = Math.floor((hash) / (this.width + 1));
		return {x, y};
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
			this.updateCorners(x, y, wallsObject.type);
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
			this.updateCorners(x, y, wallsObject.type);
		});

	}

	isTall(x: number, y: number) {
		return this.tall;
	}
}
