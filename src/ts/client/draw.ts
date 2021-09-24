import {
	Entity, DrawOptions, Camera, PaletteSpriteBatch, SpriteBatch, TileSets, Engine, Pony, WorldMap, EntityState, Season, EntityFlags,
	Variant, Point, AudioType
} from '../common/interfaces';
import { isBoundsVisible } from '../common/camera';
import { drawBounds, drawPixelText, drawBoundsOutline, drawOutlineRect, drawWorldBounds } from '../graphics/graphicsUtils';
import { ORANGE, BLUE, PURPLE, BLACK, RED, WHITE, CYAN, HOTPINK, GRAY } from '../common/colors';
import { toScreenX, toScreenY, toWorldX, toWorldY } from '../common/positionUtils';
import { tileWidth, tileHeight, PONY_TYPE, REGION_SIZE, REGION_WIDTH, REGION_HEIGHT, PONY_IN_WATER_HEIGHT, WATER_FPS } from '../common/constants';
import { forEachRegion, getAnyBounds, getRegion, isInWaterAt, isOnIceAt, isFullyInWater } from '../common/worldMap';
import { drawPonyEntity, drawPonyEntityLight, drawPonyEntityLightSprite } from '../common/pony';
import { getInteractBounds, sortEntities, isHidden, getSitOnBounds } from '../common/entityUtils';
import { drawTiles, drawTilesNew, drawTilesDebugInfo, waterHeight } from './tileUtils';
import { withAlphaFloat } from '../common/color';
import { timeStart, timeEnd } from './timing';
import { DebugArray, hasFlag } from '../common/utils';
import { hasFeatureFlag } from './clientUtils';
import { fog, item, rain } from '../common/entities';
import { PonyTownGame } from './game';
import { font } from './fonts';
import { drawOutlinedText } from '../graphics/spriteFont';
import { AudioEngine } from './Audio/audioEngine';
import { ease } from '../common/easeFunctions';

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
		const an = entity.posAnimator[update]!.easeFn ? ease[entity.posAnimator[update]!.easeFn!] : ease.linear;
		const v = value * (1 - an(percentage));
		entity.posAnimator[update]!.value = n ? entity[update] + v : entity[update] - v;
	}
}

function drawEntities(batch: PaletteSpriteBatch, player: Pony, map: WorldMap, camera: Camera, options: DrawOptions, audioEngine: AudioEngine) {
	const entities = map.entitiesDrawable;
	const drawHidden = options.drawHidden;
	let entitiesDrawn = 0;
	let playerDrawn = false;
	let depthStep = 1.0 / entities.length;

	for (let entity of entities) {
		if (entity.sound) {
			entity.sound(audioEngine, options.delta);
		}
		updatePosAnimator(entity, 'x');
		updatePosAnimator(entity, 'y');

		if (isBoundsVisible(camera, entity.bounds, entity.x, entity.y) && (!isHidden(entity) || drawHidden)) {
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
				if (entity.flags & EntityFlags.BobbingWater && isFullyInWater(map, entity)) {
					const frame = (((options.gameTime / 1000) * WATER_FPS) | 0);
					entity.z = waterHeight[frame % waterHeight.length];
				}

				if (options.season === Season.Winter &&
					hasFlag(entity.flags, EntityFlags.HasVariants) &&
					(isOnIceAt(map, entity.x, entity.y, safeZone)) || !isInWaterAt(map, entity.x, entity.y, safeZone, true)) {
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

export function drawEntityLights(batch: SpriteBatch, entities: Entity[], camera: Camera, options: DrawOptions) {
	const drawHidden = options.drawHidden;
	let drawn = 0;

	for (const entity of entities) {
		if (DEVELOPMENT && (entity.type !== PONY_TYPE && !entity.drawLight)) {
			console.error('Cannot draw entity light', entity);
		}

		if (isBoundsVisible(camera, entity.lightBounds, entity.x, entity.y) && (!isHidden(entity) || drawHidden)) {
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
	const drawHidden = options.drawHidden;
	let drawn = 0;

	for (const entity of entities) {
		if (DEVELOPMENT && (entity.type !== PONY_TYPE && !entity.drawLightSprite)) {
			console.error('Cannot draw entity light sprite', entity);
		}

		if (isBoundsVisible(camera, entity.lightSpriteBounds, entity.x, entity.y) && (!isHidden(entity) || drawHidden)) {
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

export function drawMap(
	batch: PaletteSpriteBatch, map: WorldMap, camera: Camera, player: Pony,
	options: DrawOptions, tileSets: TileSets, selectedEntities: Entity[],
	audioEngine: AudioEngine,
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
	sortEntities(map.entitiesDrawable);
	TIMING && timeEnd();

	TIMING && timeStart('drawEntities');
	const entitiesDrawn = drawEntities(batch, player, map, camera, options, audioEngine);
	batch.depth = 1.0;
	TIMING && timeEnd();

	if (BETA || TOOLS || hasFeatureFlag('editor')) {
		forEachRegion(map, region => drawTilesDebugInfo(batch, region, camera, options));
	}

	if (BETA && options.debug.showHelpers) {
		drawDebugHelpers(batch, map.entities, options);
	}

	if (BETA || hasFeatureFlag('editor')) {
		for (const entity of selectedEntities) {
			const bounds = getAnyBounds(entity);
			drawBoundsOutline(batch, entity, bounds, SELECTED_ENTITY_BOUNDS, 2);
		}
	}

	if (BETA && options.debug.showHelpers) {
		drawOutlineRect(batch, PURPLE, getInteractBounds(player));
		drawOutlineRect(batch, 0xff000066, getSitOnBounds(player));
	}

	if (options.showColliderMap) {
		drawDebugCollider(batch, map, camera);
		batch.drawRect(PURPLE, toScreenX(player.x) - 1, toScreenY(player.y), 3, 1);
		batch.drawRect(PURPLE, toScreenX(player.x), toScreenY(player.y) - 1, 1, 3);
	}

	if (BETA && options.showHeightmap) {
		drawDebugInWater(batch, map, camera);
	}

	if (BETA && options.showWalkableMap) {
		drawDebugWalkable(batch, map, camera);
	}

	return entitiesDrawn;
}

// debug

function drawDebugHelpers(batch: PaletteSpriteBatch, entities: Entity[], options: DrawOptions) {
	const textColor = 0x000000b2;
	const show = options.debug;

	for (const e of entities) {
		batch.globalAlpha = 0.3;
		show.bounds && drawBounds(batch, e, e.bounds, ORANGE);
		show.cover && drawBounds(batch, e, e.coverBounds, BLUE);
		show.interact && drawBounds(batch, e, e.interactBounds, PURPLE);
		show.trigger && drawWorldBounds(batch, e, e.triggerBounds, CYAN);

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

function drawDebugInWater(batch: PaletteSpriteBatch, map: WorldMap, camera: Camera) {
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

				while (isInWaterAt(map, toWorldX(sx + x + 0.5), toWorldY(sy + y + 0.5), PONY_IN_WATER_HEIGHT, false) && x < w) {
					x++;
				}

				if (x > tx) {
					batch.drawRect(color, sx + tx, sy + y, x - tx, 1);
				}
			}
		}
	});
}

function drawDebugCollider(batch: PaletteSpriteBatch, map: WorldMap, camera: Camera) {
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

function drawDebugWalkable(batch: PaletteSpriteBatch, map: WorldMap, camera: Camera) {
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

export function drawDebugRegions(batch: SpriteBatch, map: WorldMap, player: Pony, { w, h }: Camera) {
	const rw = 10;
	const rh = 8;
	const width = rw * map.regionsX;
	const height = rh * map.regionsY;
	const x = w - width - 10;
	const y = h - height - 30;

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
}


export function drawDebugGraph(game: PonyTownGame) {
	const spriteBatch = game.webgl!.spriteBatch;
	spriteBatch.begin();
	const MAX_WIDTH = game.camera.w > 250 ? 250 : game.camera.w;
	const MAX_HEIGHT = game.camera.h > 200 ? 200 : game.camera.h;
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
			spriteBatch.drawLine(color, preX, preY, x, y);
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

export function drawDebugAudios(game: PonyTownGame) {
	const spriteBatch = game.webgl!.spriteBatch;
	spriteBatch.begin();
	const offsetX = 10;
	const offsetY = 50;
	const audios = game.audioEngine.spritePlayer['playing'/*private property*/];
	const soundMixer = game.audioEngine.audioMixer;
	const volumeHandler = game.audioEngine.volumeHandler;
	const musicTrackName = soundMixer.musicPlayer.trackName;
	const ambientTrackName = soundMixer.ambientPlayer.trackName;

	const audioOffset = 10;

	drawOutlinedText(spriteBatch, `[${volumeHandler.getMasterVolume()}] Master volume`, font, WHITE, BLACK, offsetX, offsetY);
	drawOutlinedText(spriteBatch, `[${volumeHandler.getMusicVolume()}] Music player:`, font, WHITE, BLACK, offsetX, offsetY + 10);
	drawOutlinedText(spriteBatch, musicTrackName, font, WHITE, BLACK, offsetX + audioOffset, offsetY + 20);
	drawOutlinedText(spriteBatch, `[${volumeHandler.getAmbientVolume()}] Ambient player:`, font, WHITE, BLACK, offsetX, offsetY + 30);
	drawOutlinedText(spriteBatch, ambientTrackName, font, WHITE, BLACK, offsetX + audioOffset, offsetY + 40);
	drawOutlinedText(spriteBatch, `[${volumeHandler.getSpriteVolume()}] Sprite player(${audios.length}):`, font, WHITE, BLACK, offsetX, offsetY + 50);
	let yOffset = 60;
	for (let i = audios.length - 1; i >= 0; i--) {
		const audio = audios[i];
		let audioType = 'Unknown';
		switch (audio.type) {
			case AudioType.Static:
				audioType = 'Static';
				break;
			case AudioType.Position:
				audioType = 'Position';
				break;
			case AudioType.Entity:
				audioType = 'Entity';
				break;
		}
		const additionalInfo = audio.debug!.additionalInfo ? ` ${audio.debug!.additionalInfo}` : '';
		drawOutlinedText(spriteBatch, `${audioType}(${Math.round(audio.volume * 100)}): ${audio.debug!.name}${additionalInfo}`,
										font, WHITE, BLACK, offsetX + audioOffset, offsetY + yOffset);
		yOffset += 10;
	}
	spriteBatch.end();
}
