import {
	Entity, DrawOptions, Camera, PaletteSpriteBatch,
	SpriteBatch, TileSets, Engine, Pony, WorldMap, EntityState, EntityFlags,
	Variant, SmoothCamera, defaultDrawOptions, defaultWorldState, PathColliderNode,
	AudioType,
	WalkableState,
} from '../common/interfaces/interfaces';
import { isBoundsVisible } from '../common/camera';
import { drawBounds, drawPixelText, drawBoundsOutline,
	 drawOutlineRect, drawWorldBounds } from '../graphics/graphicsUtils';
import { ORANGE, BLUE, PURPLE, BLACK, RED, WHITE, CYAN,
	HOTPINK, GRAY, GREEN, YELLOW, TRANSPARENT, MAGENTA } from '../common/colors';
import { toScreenX, toScreenY, toWorldX, toWorldY } from '../common/positionUtils';
import { tileWidth, tileHeight, PONY_TYPE, REGION_SIZE, REGION_WIDTH, REGION_HEIGHT, PONY_IN_WATER_HEIGHT,
	WATER_FPS, PATH_FINDER_NODES_STEP } from '../common/constants';
import { forEachRegion, getMapHeightAt } from './worldMap';
import { drawPonyEntity, drawPonyEntityLight, drawPonyEntityLightSprite } from './pony';
import { getInteractBounds, sortEntities, isHidden,
	getSitOnBounds, getHitboxBounds } from '../common/entities/entityUtils';
import { drawTiles, drawTilesNew, drawTilesDebugInfo,
	waterHeight, getTile, isFullyInWater, isInWaterAt, isOnIceAt } from '../common/tileUtils';
import { withAlpha, withAlphaFloat } from '../common/color';
import { timeStart, timeEnd } from '../common/timing';
import { empty, hasFlag, missingFunction, sample } from '../common/utils';
import { hasFeatureFlag } from './clientUtils';
import { createAnEntity, fog, item, rain } from '../common/entities';
import { PonyTownGame } from './game';
import { font } from '../common/fonts';
import { drawOutlinedText } from '../graphics/spriteFont';
import { DebugArray } from '../common/utilClasses';
import { getAnyBounds } from '../common/bounds';
import { getRegion, getRegionPathFinderNode } from '../common/region';
import { centerPoint, rect } from '../common/rect';
import { disableImageSmoothing } from '../common/canvasUtils';
import { drawCanvas } from '../graphics/contextSpriteBatch';
import { paletteSpriteSheet } from '../generated/sprites';
import { Season, Weather } from '../common/interfaces/commonInterfaces';
import { mockPaletteManager } from '../common/paletteManager';
import { compact } from 'lodash';
import { PlayingSound } from './audio/playingSound';
const SELECTED_ENTITY_BOUNDS = withAlphaFloat(ORANGE, 0.5);

function updatePosAnimator(entity: Entity, update: 'x' | 'y') {
	if (!entity.posAnimator || !entity.posAnimator[update])
		return;

	const startTime = entity.posAnimator[update]!.startTime;
	const duration = performance.now() - startTime;
	if (duration > entity.posAnimator[update]!.duration) {
		delete entity.posAnimator[update];
	} else {
		const percentage = duration / entity.posAnimator[update]!.duration;
		const ov = entity.posAnimator[update]!.originalValue;
		const n = ov > entity[update];
		const value = n ? ov - entity[update] : entity[update] - ov;
		const an = entity.posAnimator[update]!.easeFn ? easeInCirc : easeLinear;
		const v = value * (1 - an(percentage));
		entity.posAnimator[update]!.value = n ? entity[update] + v : entity[update] - v;
	}
}

function easeInCirc(percent: number): number {
	return 1 - Math.sqrt(1 - percent * percent);
}

function easeLinear(percent: number): number {
	return percent;
}

function drawEntities(batch: PaletteSpriteBatch, player: Pony, map: WorldMap, camera: Camera, options: DrawOptions) {
	const entities = map.__entitiesDrawable;
	const drawHidden = options.__drawHidden;
	let entitiesDrawn = 0;
	let playerDrawn = false;
	let depthStep = 1.0 / entities.length;

	for (let entity of entities) {
		updatePosAnimator(entity, 'x');
		updatePosAnimator(entity, 'y');
		if (isBoundsVisible(camera, entity.rtBounds.bounds, entity.x, entity.y) && (!isHidden(entity) || drawHidden)) {
			const depth = depthStep * entitiesDrawn;
			entity.depth = depth;
			batch.depth = depth;
			// TODO: Maybe scale this to sprite size/bounds?
			const safeZone = -0.1;

			if (entity.type === PONY_TYPE) {
				batch.depth = -batch.depth;
				drawPonyEntity(batch, entity as Pony, options, map);
				if (entity === player) {
					playerDrawn = true;
				}
				entitiesDrawn++;
			} else if (!options.renderItems && entity.type === item.type) {
				// ignore
			} else if (entity.draw !== undefined && (entity.type === fog.type || entity.type === rain.type)) {
				batch.depth = -batch.depth;
				entity.draw(batch, options);
				entitiesDrawn++;
			} else if (entity.draw !== undefined) {
				if (playerDrawn && (entity.flags & EntityFlags.SeeThrough)) {
					batch.depth += 1.0;
				}
				if (hasFlag(entity.walkableFlags, WalkableState.Bobbing) && isFullyInWater(map, entity)) {
					const frame = (((options.gameTime / 1000) * WATER_FPS) | 0);
					entity.z = waterHeight[frame % waterHeight.length];
				}

				if (options.season === Season.Winter &&
					hasFlag(entity.flags, EntityFlags.HasVariants) &&
					(isOnIceAt(map, entity.x, entity.y, safeZone)) || !isInWaterAt(map, entity.x, entity.y, safeZone)) {
					if (isOnIceAt(map, entity.x, entity.y, safeZone)) {
						options.variant = Variant.StaticIce;
					} else {
						options.variant = Variant.Static;
					}
					entity.draw(batch, options);
					options.variant = Variant.Normal;
				} else {
					entity.draw(batch, options);
				}
				entitiesDrawn++;
			}
		} else {
			if (entity.type === PONY_TYPE) {
				const pony = entity as Pony;

				if (pony.batch !== undefined) {
					batch.releaseBatch(pony.batch);
					pony.batch = undefined;
				}
			}
		}
	}

	return entitiesDrawn;
}

export function drawMap(
	batch: PaletteSpriteBatch, map: WorldMap, camera: Camera, player: Pony,
	options: DrawOptions, tileSets: TileSets, selectedEntities: Entity[],
) {
	TIMING && timeStart('forEachRegion');
	batch.depth = 1.0;
	if (BETA && options.engine === Engine.Whiteness) {
		batch.drawRect(WHITE, 0, 0, toScreenX(map.width), toScreenY(map.height));
	} else if (BETA && options.engine === Engine.LayeredTiles) {
		forEachRegion(map, region => drawTilesNew(batch, region, camera, map, tileSets, options));
	} else {
		forEachRegion(map, region => drawTiles(batch, region, camera, map, tileSets, options));
	}
	TIMING && timeEnd();

	TIMING && timeStart('sortEntities');
	sortEntities(map.__entitiesDrawable);
	TIMING && timeEnd();

	TIMING && timeStart('drawEntities');
	const entitiesDrawn = drawEntities(batch, player, map, camera, options);
	batch.depth = 1.0;
	TIMING && timeEnd();

	if (BETA || TOOLS || hasFeatureFlag('editor')) {
		if (options.__debug.pathFinderGrid) {
			const region = sample(map.__regions.filter(r => r && r.pathFinderNodes[0] === PathColliderNode.Empty))!;
			if (region) {
				for (let y = region.y * REGION_SIZE; y < region.y * REGION_SIZE + REGION_SIZE; y += PATH_FINDER_NODES_STEP) {
					for (let x = region.x * REGION_SIZE; x < region.x * REGION_SIZE + REGION_SIZE; x += PATH_FINDER_NODES_STEP) {
						getRegionPathFinderNode(x, y, map);
					}
				}
			}
		}
		forEachRegion(map, region => drawTilesDebugInfo(batch, region, camera, options));
	}

	if (BETA && options.__debug.showHelpers) {
		drawEntityHelpers(batch, map, options);
	}

	if (BETA || hasFeatureFlag('editor')) {
		for (const entity of selectedEntities) {
			drawBoundsOutline(batch, entity, getAnyBounds(entity), SELECTED_ENTITY_BOUNDS, 2);
		}
	}

	if (BETA && options.__debug.showHelpers) {
		drawOutlineRect(batch, PURPLE, getInteractBounds(player));
		drawOutlineRect(batch, 0xff000066, getSitOnBounds(player));
		const hitBox = getHitboxBounds(player.x, player.y, player.state, player.hold);
		if (hitBox) {
			drawOutlineRect(batch, GREEN, hitBox.hitbox);
			batch.drawRect(RED, hitBox.anchor.x - 2, hitBox.anchor.y - 2, 4, 4);
		}
	}

	if (BETA && options.__debug.showColliderMap) {
		drawDebugCollider(batch, map, camera);
		batch.drawRect(PURPLE, toScreenX(player.x) - 1, toScreenY(player.y), 3, 1);
		batch.drawRect(PURPLE, toScreenX(player.x), toScreenY(player.y) - 1, 1, 3);
	}

	if (BETA && options.__debug.showHeightmap) {
		drawDebugInWater(batch, map, camera);
	}

	if (BETA && options.__debug.showWalkableMap) {
		drawDebugWalkable(batch, map, camera);
	}

	return entitiesDrawn;
}

export function drawEntityLights(batch: SpriteBatch, entities: Entity[], camera: Camera, options: DrawOptions) {
	const drawHidden = options.__drawHidden;
	let drawn = 0;

	for (const entity of entities) {
		if (DEVELOPMENT && (entity.type !== PONY_TYPE && !entity.drawLight)) {
			console.error('Cannot draw entity light', entity);
		}

		if (isBoundsVisible(camera, entity.rtBounds.lightBounds, entity.x, entity.y) && (!isHidden(entity) || drawHidden)) {
			if (entity.type === PONY_TYPE) {
				drawPonyEntityLight(batch, entity as Pony, options);
			} else {
				entity.drawLight!(batch, options);
			}
			++drawn;
		}
	}

	return drawn;
}

export function drawEntityLightSprites(batch: SpriteBatch, entities: Entity[], camera: Camera, options: DrawOptions) {
	const drawHidden = options.__drawHidden;
	let drawn = 0;

	for (const entity of entities) {
		if (DEVELOPMENT && (entity.type !== PONY_TYPE && !entity.drawLightSprite)) {
			console.error('Cannot draw entity light sprite', entity);
		}

		if (isBoundsVisible(camera, entity.rtBounds.lightSpriteBounds, entity.x, entity.y) && (!isHidden(entity) || drawHidden)) {
			batch.depth = entity.depth;
			if (entity.type === PONY_TYPE) {
				drawPonyEntityLightSprite(batch, entity as Pony, options);
			} else {
				entity.drawLightSprite!(batch, options);
			}
			++drawn;
		}
	}

	return drawn;
}

export function hasDrawLight(entity: Entity) {
	if (entity.type === PONY_TYPE) {
		const pony = entity as Pony;
		return (pony.ponyState.holding !== undefined && pony.ponyState.holding.drawLight !== undefined) ||
			((pony.state & EntityState.Magic) !== 0);
	} else {
		return entity.drawLight !== undefined;
	}
}

export function hasLightSprite(entity: Entity) {
	if (entity.type === PONY_TYPE) {
		const pony = entity as Pony;
		return (pony.ponyState.holding !== undefined && pony.ponyState.holding.drawLightSprite !== undefined);
	} else {
		return entity.drawLightSprite !== undefined;
	}
}

function drawEntityHelpers(batch: PaletteSpriteBatch, map: WorldMap, options: DrawOptions) {
	if (BETA || MAPDEV) {
		const textColor = 0x000000b2;
		const show = options.__debug;
		const regions = map.__regions;

		for (const region of regions) {
			if (!region) {
				continue;
			}
			for (const e of region.entities) {
				batch.globalAlpha = 0.3;
				show.bounds && drawBounds(batch, e, e.rtBounds.bounds, ORANGE);
				show.cover && drawBounds(batch, e, e.rtBounds.coverBounds, BLUE);
				show.interact && drawBounds(batch, e, e.rtBounds.interactBounds, PURPLE);
				show.trigger && drawWorldBounds(batch, e, e.rtBounds.triggerBounds, CYAN);

				if (show.collider) {
					batch.globalAlpha = 0.5;

					const x = Math.floor(e.x * tileWidth);
					const y = Math.floor(e.y * tileHeight);

					if (e.colliders !== undefined) {
						for (const collider of e.colliders) {
							const x1 = x + collider.x;
							const x2 = x + collider.x + collider.w;
							const y1 = y + collider.y;
							const y2 = y + collider.y + collider.h;
							batch.drawRect(collider.tall ? RED : HOTPINK, x1, y1, x2 - x1, y2 - y1);
						}
					}
				}

				batch.globalAlpha = 1;
				batch.drawRect(BLACK, toScreenX(e.x), toScreenY(e.y), 1, 1); // anchor

				if (show.id) {
					drawPixelText(batch, toScreenX(e.x) + 2, toScreenY(e.y) + 2, textColor, e.id.toFixed());
				}

			}
		}
	}
}

function drawDebugInWater(batch: PaletteSpriteBatch, map: WorldMap, camera: Camera) {
	if (BETA || MAPDEV) {
		const color = withAlphaFloat(ORANGE, 0.4);

		forEachRegion(map, region => {
			const sx = toScreenX(region.x * REGION_SIZE);
			const sy = toScreenY(region.y * REGION_SIZE);
			const w = REGION_WIDTH;
			const h = REGION_HEIGHT;

			const cameraLeft = camera.x;
			const cameraRight = camera.x + camera.w;
			const cameraTop = camera.actualY;
			const cameraBottom = camera.actualY + camera.h;

			if (sx > cameraRight || sy > cameraBottom || (sx + w) < cameraLeft || (sy + h) < cameraTop)
				return;

			for (let y = 0; y < h; y++) {
				if ((sy + y + 1) < cameraTop || (sy + y) > cameraBottom)
					continue;

				for (let x = 0; x < w; x++) {
					if ((sx + x + 1) < cameraLeft || (sx + x) > cameraRight)
						continue;

					const tx = x;

					while (isInWaterAt(map, toWorldX(sx + x + 0.5), toWorldY(sy + y + 0.5), PONY_IN_WATER_HEIGHT) && x < w) {
						x++;
					}

					if (x > tx) {
						batch.drawRect(color, sx + tx, sy + y, x - tx, 1);
					}
				}
			}
		});
	}
}

function drawDebugCollider(batch: PaletteSpriteBatch, map: WorldMap, camera: Camera) {
	if (BETA || MAPDEV) {
		const color = withAlphaFloat(PURPLE, 0.4);

		forEachRegion(map, ({ x, y, collider }) => {
			const sx = toScreenX(x * REGION_SIZE);
			const sy = toScreenY(y * REGION_SIZE);
			const w = REGION_WIDTH;
			const h = REGION_HEIGHT;

			const cameraLeft = camera.x;
			const cameraRight = camera.x + camera.w;
			const cameraTop = camera.actualY;
			const cameraBottom = camera.actualY + camera.h;

			if (sx > cameraRight || sy > cameraBottom || (sx + w) < cameraLeft || (sy + h) < cameraTop)
				return;

			for (let y = 0; y < h; y++) {
				if ((sy + y + 1) < cameraTop || (sy + y) > cameraBottom)
					continue;

				for (let x = 0; x < w; x++) {
					if ((sx + x + 1) < cameraLeft || (sx + x) > cameraRight)
						continue;

					const tx = x;

					while (collider[x + y * w] !== 0 && x < w) {
						x++;
					}

					if (x > tx) {
						batch.drawRect(color, sx + tx, sy + y, x - tx, 1);
					}
				}
			}
		});

	}
}

function drawDebugWalkable(batch: PaletteSpriteBatch, map: WorldMap, camera: Camera) {
	if (BETA || MAPDEV) {
		const color = withAlphaFloat(BLACK, 0.4);

		forEachRegion(map, ({ x, y, walkableMap: waterMap }) => {
			const sx = toScreenX(x * REGION_SIZE);
			const sy = toScreenY(y * REGION_SIZE);
			const w = REGION_WIDTH;
			const h = REGION_HEIGHT;

			const cameraLeft = camera.x;
			const cameraRight = camera.x + camera.w;
			const cameraTop = camera.actualY;
			const cameraBottom = camera.actualY + camera.h;

			if (sx > cameraRight || sy > cameraBottom || (sx + w) < cameraLeft || (sy + h) < cameraTop)
				return;

			for (let y = 0; y < h; y++) {
				if ((sy + y + 1) < cameraTop || (sy + y) > cameraBottom)
					continue;

				for (let x = 0; x < w; x++) {
					if ((sx + x + 1) < cameraLeft || (sx + x) > cameraRight)
						continue;

					const tx = x;

					while (waterMap[x + y * w] !== 0 && x < w) {
						x++;
					}

					if (x > tx) {
						batch.drawRect(color, sx + tx, sy + y, x - tx, 1);
					}
				}
			}
		});
	}
}

function drawCam(batch: SpriteBatch, color: number, camera: Camera, map: WorldMap, width: number, height: number, x: number, y: number) {
	const wMax = map.regionsX * REGION_WIDTH;
	const cx = x + ((camera.x / wMax) * width);
	const cw = ((camera.w / wMax) * width);

	const hMax = map.regionsY * REGION_HEIGHT;
	const cy = y + ((camera.actualY / hMax) * height);
	const ch = ((camera.h / hMax) * height);
	batch.drawRect(withAlpha(color, 0x7A), cx, cy, cw, ch);
	drawOutlineRect(batch, color, rect(cx, cy, cw, ch));
}

export function drawDebugRegions(batch: SpriteBatch, map: WorldMap, player: Pony, camera: SmoothCamera) {
	if (BETA || MAPDEV) {
		const rw = 10;
		const rh = 8;
		const width = rw * map.regionsX;
		const height = rh * map.regionsY;
		const currentCam = camera.animator;
		const x = currentCam.w - width - 10;
		const y = currentCam.h - height - 30;

		for (let i = 0; i < map.regionsY; i++) {
			for (let j = 0; j < map.regionsX; j++) {
				if (getRegion(map, j, i)) {
					const inside = j === Math.floor(player.x / REGION_SIZE) && i === Math.floor(player.y / REGION_SIZE);
					batch.drawRect(inside ? ORANGE : RED, x + rw * j, y + rh * i, rw, rh);
				}
			}
		}

		for (let i = 0; i <= map.regionsY; i++) {
			batch.drawRect(GRAY, x, y + rh * i, width + 1, 1);
		}

		for (let i = 0; i <= map.regionsX; i++) {
			batch.drawRect(GRAY, x + rw * i, y, 1, height);
		}

		drawCam(batch, GREEN, camera.animator, map, width, height, x, y);
		drawCam(batch, BLUE, camera.current, map, width, height, x, y);
	}
}


export function drawDebugGraph(game: PonyTownGame) {
	if (BETA || MAPDEV) {
		const spriteBatch = game.webgl!.spriteBatch;
		spriteBatch.begin();
		const MAX_WIDTH = game.camera.animator.w > 250 ? 250 : game.camera.animator.w;
		const MAX_HEIGHT = game.camera.animator.h > 200 ? 200 : game.camera.animator.h;
		const offsetX = 10;
		const offsetY = 50;
		const padding = 5;
		spriteBatch.drawRect(0x000000bb, offsetX, offsetY, MAX_WIDTH, MAX_HEIGHT);
		const startX = offsetX + padding;
		const startY = offsetY + padding;
		//const endX = MAX_WIDTH - (padding * 2);
		//const endY = MAX_HEIGHT - (padding * 2);
		//spriteBatch.drawRect(0x000000bb, startX, startY, endX, endY);
		const height = MAX_HEIGHT - (padding * 2);
		const width = MAX_WIDTH - (padding * 2);
		const drawArray = (debugArray: DebugArray, color: number) => {
			const max = debugArray.max;
			for (let i = 1; i < debugArray.length; i++) {
				const preX = startX + Math.round(((i - 1) || 0) / debugArray.length * width);
				const x =    startX + Math.round(i / debugArray.length * width);
				const y =    startY + height - Math.round((debugArray.index(i) / max || 0) * height);
				const preY = startY + height - Math.round((debugArray.index(i - 1) / max || 0) * height);
				missingFunction(color, preX, preY, x, y);
			}
		};
		const debug = game.debugObj!;
		drawArray(debug.entities, 0x0000ff9a); // Blue
		drawArray(debug.drawEntities, 0xffa5009a); // Orange
		drawArray(debug.lightEntities, 0xffff009a); // Yellow
		drawArray(debug.fpsHistory, 0xffffff9a); // White
		const textX = startX + padding;
		const textY = startY + height + (padding * 2);

		drawOutlinedText(spriteBatch, 'Blue: Total entities', font, WHITE, BLACK, textX, textY);
		drawOutlinedText(spriteBatch, 'Orange: Drawn entities', font, WHITE, BLACK, textX, textY + 10);
		drawOutlinedText(spriteBatch, 'Yellow: Light entities', font, WHITE, BLACK, textX, textY + 20);
		drawOutlinedText(spriteBatch, 'White: FPS', font, WHITE, BLACK, textX, textY + 30);

		spriteBatch.end();
	}
}

function writeOptions(name: string, object: any, lines: string[]) {
	if (BETA || MAPDEV) {
		const objKey: string[] = [];
		const optionEntries = Object.entries(object);
		if (optionEntries.length) {
			lines.push(`Details: ${name}`);
			for (const [name, option] of optionEntries) {
				if (typeof option === 'object') {
					if (option !== null && name !== 'colliders' && name !== 'batch' && !name.endsWith('Effect')) {
						objKey.push(name);
					}
				} else if (option) {
					if (typeof option !== 'function') {
						lines.push(`  - ${name}: ${option}`);
					}
				}
			}
		}
		for (const key of objKey) {
			const obj = object[key];
			const optionEntries = Object.entries(obj);
			lines.push(`  - ${key}:`);
			for (const [name, obj] of optionEntries) {
				if (typeof obj !== 'function' && typeof obj !== 'object') {
					lines.push(`    - ${name}: ${obj}`);
				}
			}
		}
	}
}

function weatherToString(weather: Weather) {
	switch (weather) {
		case Weather.None: return 'Clear';
		case Weather.Rain: return 'Rain';
		case Weather.RadStorm: return 'RadStorm';
		case Weather.Fog: return 'Fog';
		case Weather.AutumnWind: return 'AutumnWind';
		case Weather.Snow: return 'Snow';
		case Weather.Blizzard: return 'Blizzard';
	}
	return 'Unknown';
}


export function drawDetailedInfo(game: PonyTownGame) {
	if (BETA || MAPDEV) {
		const xOffset = 1;
		const yOffset = 20;
		//spriteBatch.begin();
		const spriteBatch = game.webgl!.spriteBatch;
		const scale = 2;
		const scaleSmall = 1;
		spriteBatch.begin();
		spriteBatch.save();
		spriteBatch.scale(scale, scale);
		const tile = game.__player ? getTile(game.__map, game.__player.x, game.__player.y).toFixed() : 'Unknown';
		const x: number | string = game.__player && game.__player.x || 0;
		const y: number | string = game.__player && game.__player.y || 0;
		const z: number | string = game.__player && getMapHeightAt(game.__map, x, y, game.time) || 0;
		const socket = game.__socket;

		const write = [
			`${game.drawFps.toFixed()} fps ping ${game.lastPing}ms GQ: ${game.settings.browser.graphicsQuality} T: ${tile}`,
			`ED: ${game.entitiesDrawn} E: ${game.engine.toFixed()}`,
			`Socket sent: ${socket ? `${socket.sentSize.toFixed()}kb/s` : 0} received: ${socket ? `${socket.receivedSize.toFixed()}kb/s` : 0}`,
			`C: ${game.__map.__regions.filter(e => e).length}/${game.__map.__regions.length} Zoom: ${game.zoom}`,
			`D: ${game.settings.account.chatlogRange || 'Infinity'}`,
			`LC: #${game.__drawOptions.lightColor.toString(16)} TIME: ${Math.round(game.__drawOptions.gameTime)}`,
			`W: ${weatherToString(game.__map.state.weather)}`,
			``,
			`XYZ: ${x} / ${y} / ${z}`,
			``,
		];

		const small = [
			`entities: ${game.__map.__entities.length}`,
			`entitiesWithAlwaysVisibleTags: ${game.__map.__entitiesWithAlwaysVisibleTags.length}`,
			`entitiesLightSprite: ${game.__map.__entitiesLightSprite.length}`,
			`entitiesWithHealth: ${game.__map.__entitiesWithHealth.length}`,
			`entitiesWithNames: ${game.__map.__entitiesWithNames.length}`,
			`entitiesTriggers: ${game.__map.__entitiesTriggers.length}`,
			`entitiesWithChat: ${game.__map.__entitiesWithChat.length}`,
			`entitiesDrawable: ${game.__map.__entitiesDrawable.length}`,
			`entitiesMoving: ${game.__map.__entitiesMoving.length}`,
			`entitiesLight: ${game.__map.__entitiesLight.length}`,
			`CAM: X:${game.camera.animator.x} Y:${game.camera.animator.actualY} W:${game.camera.animator.w} H:${game.camera.animator.h}`,
			`      X:${game.camera.current.x}  Y:${game.camera.current.actualY} W:${game.camera.current.w} H:${game.camera.current.h}`,
			`      X:${game.camera.calc.x.toFixed(2)}  Y:${game.camera.calc.actualY.toFixed(2)} W:${game.camera.calc.w.toFixed(2)} H:${game.camera.calc.h.toFixed(2)}`,
		];

		small.push('');

		const selected = game.__selected;
		if (selected) {
			writeOptions(selected.name || 'PLAYER', selected, small);
		} else if (game.editor.selectedEntities && game.editor.selectedEntities.length) {
			const first = game.editor.selectedEntities[0];
			writeOptions(first.name || first.id.toString(), first, small);
		} else if (game.__player) {
			writeOptions(game.__player.name || 'PLAYER', game.__player, small);
		}


		for (let i = 0; i < write.length; i++) {
			const y = (2 * ((i * 5) + 1)) + yOffset;
			drawOutlinedText(spriteBatch, write[i], font, WHITE, BLACK, 2 + xOffset, y);
		}
		spriteBatch.restore();
		spriteBatch.end();

		spriteBatch.begin();
		spriteBatch.save();
		spriteBatch.scale(scaleSmall, scaleSmall);
		const m = 50;
		for (let i = 0; i < small.length; i++) {
			const a = Math.floor(i / m);
			const ii = i % m;
			const y =  (2 * (((a + ii) * 5) + 1)) + 270;
			const x = 2 + xOffset + (a * 200);
			drawOutlinedText(spriteBatch, small[i], font, WHITE, BLACK, x, y);
		}

		spriteBatch.restore();
		spriteBatch.end();
	}
}


export function drawAudioInfo(game: PonyTownGame) {
	if (BETA) {
		const audioEngine = game.audioEngine;
		if (!audioEngine)
			return;

		const xOffset = 1;
		const yOffset = 20;
		//spriteBatch.begin();
		const spriteBatch = game.webgl!.spriteBatch;
		const scale = 2;
		spriteBatch.begin();
		spriteBatch.save();
		spriteBatch.scale(scale, scale);

		const r = Math.round;

		const audioLines = [
			{c: WHITE, t: `Audio Engine:`},
			{c: WHITE, t: `[${r(audioEngine.volumeManager.getVolume('master'))}]: Master`},
			{c: WHITE, t: `[${r(audioEngine.volumeManager.getVolume('music'))}]: Music ${audioEngine.music.trackName}`},
			{c: WHITE, t: `[${r(audioEngine.volumeManager.getVolume('ambient'))}]: Ambient(${audioEngine.ambient.playing.length})`},
			{c: WHITE, t: `[${r(audioEngine.volumeManager.getVolume('entities'))}]: Entity(${audioEngine.entities.playing.length})`},
			{c: WHITE, t: `[${r(audioEngine.volumeManager.getVolume('notification'))}]: Notification(${audioEngine.notification.playing.length})`},
			{c: WHITE, t: `[${r(audioEngine.volumeManager.getVolume('ui'))}]: UI(${audioEngine.ui.playing.length})`},

			//{c: WHITE, t: `[${volume.stereoMode}]: Stereo`},
			{c: WHITE, t: ``},
		];

		const c = (sound: PlayingSound<any>, type: string, color: number, additional?: string) =>{
			const debuggers: (string | undefined)[] = [];
			const time = `${Math.ceil(sound.timestamp)}/${Math.ceil(sound.duration)}(${Math.ceil(sound.timestamp / sound.duration * 100).toString().padStart(3, '0')}%)`;
			debuggers.push(sound.volume === undefined ? undefined : `V:${sound.volume.toFixed(2)}`);

			debuggers.push(sound.distance === undefined ? undefined : `D:${sound.distance.toFixed(2)}`);


			debuggers.push(sound.x === undefined ? undefined : `X:${sound.x.toFixed(2)}`);
			debuggers.push(sound.y === undefined ? undefined : `Y:${sound.y.toFixed(2)}`);
			debuggers.push(sound.z === undefined ? undefined : `Z:${sound.z.toFixed(2)}`);


			//debuggers.push(sound.loop === undefined ? undefined : `L:${sound.loop ? 1 : 0}`);
			debuggers.push(sound.rate === undefined ? undefined : `R:${sound.rate.toFixed(2)}`);
			debuggers.push(additional);

			const debugLine = `[${type}][${time}] ${compact(debuggers).join(' ')} ${sound.playing}`;
			audioLines.push({c: color, t: debugLine });
		};
		for (const sound of audioEngine.ui.playing) {
			c(sound, 'UI', GRAY);
		}
		for (const sound of audioEngine.notification.playing) {
			c(sound, 'NOTIFICATION', ORANGE);
		}
		for (const sound of audioEngine.ambient.playing) {
			c(sound, 'AMBIENT', GRAY);
		}
		for (const sound of audioEngine.ui.playing) {
			c(sound, 'UI', MAGENTA);
		}
		for (const sound of audioEngine.entities.playing) {
			if (!sound.data) {
				c(sound, 'Static', YELLOW);
			} else if (sound.data.type === AudioType.Entity) {
				c(sound, 'Entity', BLUE, `EX: ${sound.data.entity!.x} EY: ${sound.data.entity!.y}`);
			} else if (sound.data.type === AudioType.Static) {
				c(sound, 'POSITION', GREEN, `{X: ${sound.data.audioPoint!.x} PY: ${sound.data.audioPoint!.y} PD: ${sound.data.audioPoint!.distance}`);
			}
		}

		for (let i = 0; i < audioLines.length; i++) {
			const y = (2 * ((i * 5) + 1)) + yOffset;
			drawOutlinedText(spriteBatch, audioLines[i].t, font, audioLines[i].c, BLACK, 2 + xOffset, y);
		}

		spriteBatch.restore();
		spriteBatch.end();
	}
}

export function drawEntity(entity: Entity, width: number, height: number, background?: string, advanceTime?: number) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d');
	if (!context) return canvas;

	context.save();
	disableImageSmoothing(context);
	const bounds = entity.rtBounds.bounds || rect(0, 0, 0, 0);
	const center = centerPoint(bounds);
	const buffer = drawCanvas(width, height, paletteSpriteSheet, undefined, batch => {
		if (entity && entity.draw) {
			entity.x = toWorldX(canvas!.width / 2 - center.x);
			entity.y = toWorldY(canvas!.height / 2 - center.y);
			entity.draw(batch, { ...defaultDrawOptions, shadowColor: TRANSPARENT });
		}
	});

	if (advanceTime && entity.update) {
		entity.update(advanceTime, 0);
	}
	if (background) {
		context.fillStyle = background;
		context.fillRect(0, 0, canvas.width, canvas.height);
	}

	context.drawImage(buffer, 0, 0);
	context.restore();
	return canvas;
}

export interface AnimationCache {
	fps: number;
	drawnFrames: HTMLCanvasElement[];
}

export function createAnimationCache(type: number, width: number, height: number, background?: string): AnimationCache {
	const entity = createAnEntity(type, 0, 0, 0, empty, mockPaletteManager, defaultWorldState);
	const fps = entity.fps;
	const totalFrames = entity.totalFrames || 1;
	const drawnFrames: HTMLCanvasElement[] = [];
	if (fps && entity.update && entity.draw) {
		let frame = -1;
		const step = 1 / fps;
		while (true) {
			const canvas = drawEntity(entity, width, height, background, step);
			drawnFrames.push(canvas);
			if ((frame === entity.lastFrame) || (drawnFrames.length >= totalFrames)) {
				break;
			}
			frame = entity.lastFrame || 0;
		}
		return {fps: fps || 0, drawnFrames };
	} else {
		return {fps: fps || 0, drawnFrames: [drawEntity(entity, width, height, background)] };
	}
}
