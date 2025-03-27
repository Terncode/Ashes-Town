import { compact, escapeRegExp, repeat, random } from 'lodash';
import {
	Entity, Region, Pony, EntityState, PonyOptions, MessageType, isNonIgnorableMessage,
	EntityPlayerState, EntityOrPonyOptions, isPublicMessage, FakeEntity, Action, WorldMap,
	DoAction, UpdateType, DecodedUpdate, PonyData, WorldStateFlags, FriendStatusData,
	FriendStatusFlags, isWhisper, isWhisperTo, CreateInventoryItem, DrawOptions, InventoryItem,
	Palette, PaletteSpriteBatch, Flying, isTypingMessage, EntityFlags, Rect, PaletteManager,
	EntityBounds
} from '../common/interfaces/interfaces';
import {
	bitmask, setFlag, findById, distance, hasFlag, distanceXY, invalidEnum, removeItem,
	assignAndClean, pushUniq, att, clamp } from '../common/utils';
import { isChatVisible } from '../common/camera';
import {
	createRegion, getEntityCorrectedRegion, getRegionGlobal, getRegionUnsafe,
	invalidateRegionsCollider, worldToRegionX, worldToRegionY } from '../common/region';
import {
	createAnEntity, item, poof, poof2 } from '../common/entities';
import {
	getPonyState, setPonyState, isPonyFlying, addChatBubble, isHidden, isPony,
	addOrRemoveFromEntityList } from '../common/entities/entityUtils';
import {
	createPony, setPonyExpression, updatePonyInfo, updatePonyHold, doPonyAction, hasHeadAnimation,
	setHeadAnimation, doBoopPonyAction,	isPonyBug,updateHealthBar, executeSwingAction
} from './pony';
import { PonyTownGame } from './game';
import { setupPlayer, savePlayerPosition } from './sec';
import {
	PONY_INFO_KEY, FLY_DELAY, isChatlogRangeUnlimited, SECOND, PONY_TYPE, LIGHT_VOLUME_SCALE
} from '../common/constants';
import { dismissSays } from '../graphics/graphicsUtils';
import { decodeUpdate, readOneUpdate } from '../common/encoders/updateDecoder';
import { updateEntityVelocity, getSaysTime } from '../common/entities/entityUtils';
import { decodePonyInfo } from '../common/compressPony';
import {
	yawn, laugh, sneeze, kiss, kissFly, kissFlyBug, excite, nod
} from '../common/ponyAnimations';
import {
	findEntityById, setTile, removeEntity, addEntity, removeEntityDirectly, setRegion,
	addEntityToMapRegion, switchEntityRegion, forEachRegion, removeDrawable, addDrawable,
} from './worldMap';
import { definedLocalization, isSelected } from './gameUtils';
import { compareFriends } from '../components/services/model';
import { canCollideWith } from '../common/collision';
import { hasDrawLight, hasLightSprite } from './draw';
import { hasWalkableFlag } from '../common/walkable';
import { getInventoryItemById } from '../common/inventory';
import { createRuntimeBounds, getBounds } from '../common/entities/mixins';
import * as sprites from '../generated/sprites';
import { BLACK, WHITE } from '../common/colors';
import { toScreenX, toScreenYWithZ } from '../common/positionUtils';
import { rect } from '../common/rect';
import { containsCyrillic } from '../common/stringUtils';
import { decodeStringFromUint8Array } from '../common/binary/binaryUTF8';
import { createBinaryReader, readUint16, readUint32, readUint8 } from '../common/binary/binaryReader';
import { createPaletteForPaletteManager, mockPaletteManager } from '../common/paletteManager';
import { updateEntityRuntimeBounds } from '../common/bounds';
import { executeSnowballThrow } from './effects/throwable';

function log(message: string) {
	if (DEVELOPMENT && !TESTS) {
		console.error(message);
	}
}

function handleAddEntity(game: PonyTownGame, update: DecodedUpdate, initial: boolean, region?: Region) {
	const {
		id, type = 0, x = 0, y = 0, z = 0, vx = 0, vy = 0, state = 0, playerState = 0, options = {},
		name, filterName, info, crc = 0, action, health // , expression,
	} = update;
	let entity: Entity | Pony;
	const filteredName = filterEntityName(game, name, filterName);
	if (options.npc && info) {
		const pony = createPonyEntity(game, id, options, name, info ? bitmask(info, PONY_INFO_KEY) : '', state) as Pony;
		pony.npc = options.npc;
		if (options.npcInteract) {
			pony.npcInteract = options.npcInteract;
		}
		pony.maxHealth = options.maxHealth;
		if (type !== PONY_TYPE) {
			const anEntity = createAnEntity(type, id, x, y, options, game.paletteManager, game);
			Object.assign(pony, anEntity);
		}
		entity = pony;
	} else {
		entity = createEntityOrPony(game, type, id, x, y, options, crc, filteredName, info, state);
		if (options.editable) {
			entity.flags |= EntityFlags.HouseRemovable;
		}
	}

	entity.id = id;
	entity.x = x;
	entity.y = y;
	entity.z = z;
	entity.vx = vx;
	entity.vy = vy;
	entity.playerState = playerState || EntityPlayerState.None;

	if (!region) {
		const [xx, yy] = getEntityCorrectedRegion(entity);
		region = getRegionGlobal(game.__map, xx, yy);
	}
	if (!region) {
		log(`handleUpdates (add): missing region at ${x} ${y}`);
		return;
	}

	addEntityToMapRegion(game.__map, region, entity);

	if (isPony(entity)) {
		if (id === game.__playerId) {
			game.apply(() => setupPlayer(game, entity as Pony));
		}

		if (isSelected(game, id)) {
			game.select(entity);
		}

		if (game.whisperTo && game.whisperTo.id === id) {
			game.whisperTo = entity;
		}

		if (!initial) {
			game.onPonyAddOrUpdate.next(entity);
		}
		if (options.size && options.size !== 1) {
			entity.drawingOptions.size = options.size;
			if (entity.bounds.interactBounds) {
				const w = entity.bounds.interactBounds.w * options.size;
				const h = entity.bounds.interactBounds.h * options.size;
				const x = entity.bounds.interactBounds.x * options.size;
				const y = entity.bounds.interactBounds.y * options.size;
				entity.rtBounds.bounds = rect(x, y, w, h);
			}
		}
	}

	if (options.npc) {
		entity.npc = options.npc;
		if (options.npcInteractBounds) {
			entity.rtBounds.interactBounds = options.npcInteractBounds;
		}
	}
	if (options.nameVisible) {
		entity.nameVisible = options.nameVisible;
		pushUniq(game.__map.__entitiesWithNames, entity);
	}
	if (health) {
		entity.maxHealth = options.maxHealth;
		entity.healthBar = {
			diff: 0,
			health,
			numbers: [],
			time: 100,
		};
		entity.name = entity.name || ' ';
		pushUniq(game.__map.__entitiesWithHealth, entity);
	}
	if (options.overrideBounds) {
		applyOverrideBounds(entity, options.overrideBounds);
	}
	if (action !== undefined) {
		handleAction(game, id, action);
	}

	updateEntityRuntimeBounds(entity);
}

export function handleUpdateEntity(game: PonyTownGame, update: DecodedUpdate) {
	const {
		id, x, y, z, vx, vy, state, playerState, expression, options, switchRegion,
		name, filterName, info, crc = 0, action, type, health
	} = update;
	const filteredName = filterEntityName(game, name, filterName);
	const entity = findEntityByIdInGame(game, id);
	if (entity) {
		const isPlayer = id === game.__playerId;
		if (x !== undefined && y !== undefined) {
			if (switchRegion) {
				if (DEVELOPMENT && isPlayer && !getRegionGlobal(game.__map, x, y)) {
					console.error(`Switching player to unsubscribed region`);
				}

				switchEntityRegion(game.__map, entity, x, y);
			}

			if (!isPlayer) {
				// if (DEVELOPMENT && isPony(entity)) {
				// 	const dx = entity.x - x;
				// 	const dy = entity.y - y;
				// 	console.log(`adjust x: [${num(dx)}] (${ms(dx)}) y: [${num(dy)}] (${ms(dy)})`);
				// }

				entity.x = x;
				entity.y = y;
				if (z !== undefined) {
					entity.z = z;
				}
				updateEntityVelocity(game.__map, entity, vx, vy);

				if (canCollideWith(entity)) {
					const rx = worldToRegionX(entity.x, game.__map);
					const ry = worldToRegionY(entity.y, game.__map);

					for (let y = -1; y <= 1; y++) {
						for (let x = -1; x <= 1; x++) {
							const region = getRegionUnsafe(game.__map, rx + x, ry + y);

							if (region) {
								region.colliderDirty = true;
							}
						}
					}
				}
			} else if (distanceXY(entity.x, entity.y, x, y) > 8) {
				log(`Fixing player position (${entity.x}, ${entity.y}) => (${x}, ${y})`);
				entity.x = x;
				entity.y = y;
				savePlayerPosition();
			}
		}
		if (state !== undefined) {
			updateEntityStateInternal(game, entity, state);
		}

		if (playerState !== undefined) {
			updateEntityPlayerStateInternal(game, entity, playerState);
		}

		if (expression !== undefined && isPony(entity)) {
			setPonyExpression(entity, expression);
		}

		if (options != null) {
			updateEntityOptionsInternal(entity, options, game);
		}
		if (health) {
			if (game.__player === entity) {
				const diff = health! - entity.healthBar!.health;
				if (diff < 0) {
					game.vibrate(Math.abs(diff) * 10);
				}
			}
			updateHealthBar(entity, game, health);
		}

		if (filteredName !== undefined && !isPlayer) {
			entity.name = filteredName;
		}

		if (isPlayer && options) {
			game.screenEffects.onOptionsUpdate(!!info);
		}

		if (info && !isPlayer) {
			const ponyInfo = bitmask(info, PONY_INFO_KEY);

			if (entity.fake) {
				(entity as Pony).__palettePonyInfo = decodePonyInfo(ponyInfo, mockPaletteManager);
			} else {
				updatePonyInfoWithPoof(game, entity, ponyInfo, crc);
			}
		}

		if (action !== undefined) {
			handleAction(game, id, action);
		}
		if (type !== undefined && !isPony(entity)) {
			if (entity.children) {
				if (entity.children) {
					for (let i = 0; i < entity.children.length; i++) {
						removeDrawable(game.__map, entity.children[i]);
					}
				}
			}

			const newEntity = createAnEntity(type, id, entity.x, entity.y, {}, game.paletteManager, game);

			const updateWalkable = hasWalkableFlag(entity) || hasWalkableFlag(newEntity);
			const oldColliders = canCollideWith(entity);
			const newColliders = canCollideWith(newEntity);
			const targetRegion = getRegionGlobal(game.__map, entity.x, entity.y);
			assignAndClean(entity, newEntity);
			if (entity.children) {
				if (entity.bindChildren) {
					entity.bindChildren(entity);
				}
				for (let i = 0; i < entity.children.length; i++) {
					addDrawable(game.__map, entity.children[i]);
				}
			}

			forEachRegion(game.__map, region => {
				if (updateWalkable) {
					region.walkableMapDirty = true;
				}
				if (oldColliders) {
					removeItem(region.colliders, entity);
				}
				invalidateRegionsCollider(region, game.__map);
			});
			if (targetRegion && newColliders) {
				pushUniq(targetRegion.colliders, entity);
			}
		}
		if (options?.overrideBounds) {
			applyOverrideBounds(entity, options.overrideBounds);
		}

		applyIfSelected(game, id);
		updateEntityRuntimeBounds(entity);
	} else {
		log(`handleUpdateEntity: missing entity: ${id}`);
	}
}

export function handleUpdatePonies(game: PonyTownGame, ponies: PonyData[]) {
	for (const [id, options = {}, name, info, playerState, nameBad] of ponies) {
		const decodedName = name && decodeStringFromUint8Array(name) || undefined;
		const filteredName = filterEntityName(game, decodedName, nameBad);
		const decodedInfo = info ? bitmask(info, PONY_INFO_KEY) : '';
		const pony = createPonyEntity(game, id, options, filteredName, decodedInfo, EntityState.None);
		pony.playerState = playerState;
		game.fallbackPonies.set(pony.id, pony);
	}

	const missing = game.__party && game.__party.members.filter(p => !p.pony);

	if (missing && missing.length) {
		game.apply(() => missing.forEach(p => p.pony = game.fallbackPonies.get(p.id)));
	}
}

function createPonyEntity(
	game: PonyTownGame, id: number, options: PonyOptions, name: string | undefined, info: string | Uint8Array,
	state: EntityState
) {
	if (!game.webgl) {
		throw new Error('WebGL not initialized');
	}

	const pony = createPony(id, state, info, game.webgl.palettes.defaultPalette, game.paletteManager);

	if (name) {
		pony.name = name;
	}

	updateEntityOptionsInternal(pony, options, game);

	// bypass name/info filtering for player pony
	if (id === game.__playerId) {
		if (game.__playerName) {
			pony.name = game.__playerName;
		}

		if (game.__playerInfo) {
			pony.__crc = game.__playerCRC;
			updatePonyInfo(pony, game.__playerInfo, game.__map, game.applyChanges);
		}
	}

	if (hasFlag(state, EntityState.OpenedWings)) {
		pony.ponyState.wingFrameOverride = 5;
	}
	return pony;
}

interface InventoryItemPalette extends CreateInventoryItem {
	palette?: Palette;
	timeOffset?: number;
}

//const easeInOutCubic = (t: number) => t < 0.5 ? 4 * t * t * t : (t - 1) * ( 2 * t - 2) * ( 2 * t - 2) + 1;
//const easeInOutQuart = (t: number) => t < .5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t;
//const easeInOutQuint = (t: number) => t < .5 ? 16 * t * t * t * t * t : 1 + 16 * (--t) * t * t * t * t;
const easeOut = (t: number) => -1 + (4 - 2 * t) * t;
const easeInOutQuad = (t: number) => t < .5 ? 2 * t * t : easeOut(t);

function calculateThrow(percentage: number, start: number, end: number) {
	if (percentage === 1)
		return end;
	percentage = easeOut(percentage);
	if (start > end) {
		return start - (percentage * (start - end));
	} else {
		return start + (percentage * (end - start));
	}
}

function mergeRects(rects: Rect[]) {
	const x = Math.min(...rects.map(e => e.x));
	const y = Math.min(...rects.map(e => e.y));
	const h = Math.max(...rects.map(e => e.h));
	const w = Math.max(...rects.map(e => e.w));
	return rect(x, y, h, w);
}

const defaultPalette = createPaletteForPaletteManager(sprites.defaultPalette);
function createItemEntity(options: any, id: number, x: number, y: number, paletteManager: PaletteManager): Entity {
	const maxTime = 1500;
	const halfTime = maxTime * 0.5;
	const items = options.items as InventoryItem[];
	const inventoryItems: InventoryItemPalette[] = [];
	const maxItem = 3;
	const maxY = 3;
	const maxIteration = items.length < maxItem ? items.length : maxItem;
	const fraction = (100 / maxItem);
	const randomized = random(0, fraction * maxTime);
	for (let i = 0; i < maxIteration; i++) {
		const createInventoryItem = getInventoryItemById(items[i].id)! as InventoryItemPalette;
		createInventoryItem.timeOffset = (maxTime * (100 / maxItem) * i) + randomized;
		inventoryItems.push(createInventoryItem);
	}
	const entity = item(x, y);

	const names = items.map(i => {
		const foundItem = getInventoryItemById(i.id);
		if (foundItem) {
			const name = definedLocalization.get(foundItem.displayedName!) || 0;
			return `${i.quantity}x ${name}`;
		}
		return `${i.quantity}x ?`;
	}).join('\n');

	entity.name = names;
	entity.items = items;
	entity.id = id;
	entity.rtBounds.bounds = rect(-7, -7, 21, 21);
	if (!SERVER || TESTS) {
		for (const item of inventoryItems) {
			let sprite = item.icon && item.icon.sprite;
			const spriteAnimated = item.icon && item.icon.spriteAnimated;
			if (!entity.palettes) {
				entity.palettes = [];
			}
			if (spriteAnimated) {
				const palette = paletteManager.addArray(spriteAnimated.palette);
				item.palette = palette;
				palette && entity.palettes.push(palette);
			} else {
				sprite = sprite || sprites.missing_texture;
				const spritePalette = att(sprite.palettes, (item.icon && item.icon.palletIndex) || 0);
				if (spritePalette) {
					const palette = paletteManager.addArray(spritePalette);
					defaultPalette && entity.palettes.push(defaultPalette);
					palette && entity.palettes.push(palette);
					item.palette = palette;
				}
			}
		}
		let actualTime: undefined | number;
		let timeCalculated = 0;
		const maxThrowTime = 350;
		const xOffset = 4;
		let cx = x;
		let cy = y;

		const getXY = (entity: Entity) => {
			const currentX = flying ? calculateThrow(timeCalculated / maxThrowTime, flying.start.x, flying.end.x) : entity.x;
			const currentY = flying ? calculateThrow(timeCalculated / maxThrowTime, flying.start.y, flying.end.y) : entity.y;
			const x = toScreenX(currentX + (entity.ox || 0));
			const y = toScreenYWithZ(currentY + (entity.oy || 0), entity.z + (entity.oz || 0));
			return [x, y];
		};

		const getOffsetAndThings = (i: number, options: DrawOptions) => {
			const currentTime = (options.gameTimeUnfrozen + inventoryItems[i].timeOffset!) % maxTime;
			let dy = 0;
			const fraction = currentTime % halfTime;
			const eio = easeInOutQuad(fraction / halfTime);
			dy = eio * maxY;
			if (currentTime > halfTime) {
				dy = maxY - dy;
			}

			let dx = 0;
			if (i === 1) {
				dx += xOffset;
			} else if (i === 2) {
				dx -= xOffset;
			}
			if (i !== 0) {
				dy += 2;
			}
			return [Math.round(dx), Math.round(dy), currentTime, eio];
		};

		const flying: undefined | Flying = options.flying && options.flying;
		entity.draw = function (batch: PaletteSpriteBatch, options: DrawOptions) {
			if (actualTime && timeCalculated !== maxThrowTime) {
				timeCalculated = clamp(timeCalculated + (options.gameTimeUnfrozen - actualTime), 0, maxThrowTime);
			}
			const [x, y] = getXY(this);
			cx = x;
			cy = y;

			actualTime = options.gameTimeUnfrozen;

			const opacity = 1 - 0.6 * (this.coverLifting || 0);
			batch.globalAlpha = opacity;
			for (let i = maxIteration - 1; i >= 0; i--) {
				const [dx, dy, currentTime, eio] = getOffsetAndThings(i, options);

				let color = sprites.missing_texture.color;
				const icon = inventoryItems[i].icon;
				if (icon) {
					if (icon.sprite && icon.sprite.color) {
						color = icon.sprite.color;
					} else if (icon.spriteAnimated && icon.spriteAnimated.frames[0]) {
						color = icon.spriteAnimated!.frames[0];
					}
				}

				const originalShadowColor = options.shadowColor * 0.75;

				let shadowColor = eio * (originalShadowColor);
				if (currentTime / maxTime > 0.5) {
					shadowColor = originalShadowColor - shadowColor;
				}

				shadowColor = clamp(options.shadowColor - shadowColor, 0, 100);
				const yy = i === 0 ? y : y - 2;
				batch.drawSprite(color, shadowColor, inventoryItems[i].palette, x + dx, yy + 1);
				batch.drawSprite(color, WHITE, inventoryItems[i].palette, x + dx, y - dy);
			}
			batch.globalAlpha = 1;
		};
		const lightOffset = maxY - 2;
		if (inventoryItems.some(e => e.icon && e.icon.light)) {
			entity.lightOn = true;
			entity.lightColor = 0xffffffff;
			entity.lightScale = 1;
			entity.lightTarget = 1;
			entity.lightScaleAdjust = 1;
			const adjustedScale = entity.lightScale * entity.lightScaleAdjust * LIGHT_VOLUME_SCALE;
			const rects: Rect[] = [];
			for (let i = maxIteration - 1; i >= 0; i--) {
				if (inventoryItems[i].icon?.light) {
					const { dx, w, dy, h } = inventoryItems[i].icon!.light!;
					const r = rect(-(dx + w / 2), -(dy + h / 2), w * adjustedScale, h * adjustedScale);
					rects.push(r);
				}
			}
			entity.rtBounds.lightBounds = mergeRects(rects);
			entity.rtBounds.lightBounds.y -= lightOffset;
			entity.rtBounds.lightBounds.h += lightOffset;
			entity.drawLight = function (batch, options) {
				//const [x, y] = getXY(this);
				const x = cx;
				const y = cy;
				for (let i = maxIteration - 1; i >= 0; i--) {
					if (inventoryItems[i].icon?.light) {
						const [dxx, dyy] = getOffsetAndThings(i, options);
						const w = inventoryItems[i].icon!.light!.w;
						const h = inventoryItems[i].icon!.light!.h;
						const dy = inventoryItems[i].icon!.light!.dy;
						const dx = inventoryItems[i].icon!.light!.dx;
						const color = inventoryItems[i].icon!.light!.color;
						const width = w * adjustedScale;
						const height = h * adjustedScale;
						const xx = x + dxx;
						const yy = y - dyy;
						batch.drawImage(color, -1, -1, 2, 2, xx - (dx + width / 2), yy - (dy + height / 2), width, height);
					}
				}
			};
		}

		if (inventoryItems.some(e => e.icon && e.icon.lightSprite)) {
			const lightEntities = inventoryItems.filter(e => e.icon && e.icon.lightSprite);
			entity.lightSpriteOn = true;
			entity.lightSpriteX = Math.min(...lightEntities.map(e => e.icon!.lightSprite!.dx));
			entity.lightSpriteY = Math.min(...lightEntities.map(e => e.icon!.lightSprite!.dy));
			entity.lightSpriteColor = 0xffffffff;
			entity.rtBounds.lightSpriteBounds = mergeRects(lightEntities.map(e => getBounds(e.icon!.lightSprite!.sprite, -e.icon!.lightSprite!.dx, -e.icon!.lightSprite!.dy)));
			entity.rtBounds.lightSpriteBounds.y -= lightOffset;
			entity.rtBounds.lightSpriteBounds.h += lightOffset;
			entity.drawLightSprite = function(batch, options) {
				const x = cx;
				const y = cy;
				for (let i = maxIteration - 1; i >= 0; i--) {
					if (inventoryItems[i].icon?.lightSprite) {
						const [dx, dy] = getOffsetAndThings(i, options);
						batch.drawSprite(inventoryItems[i].icon!.lightSprite!.sprite, inventoryItems[i].icon!.lightSprite!.color || BLACK, x + dx, y - dy);
					}
				}
			};
		}
	}
	createRuntimeBounds(entity);
	return entity;
}

function updateEntityStateInternal(game: PonyTownGame, entity: Entity, state: EntityState) {
	if (entity === game.__player) {
		const right = game.rightOverride;
		const headTurned = game.headTurnedOverride;
		const stateOverride = game.stateOverride;

		if (right !== undefined) {
			state = setFlag(state, EntityState.FacingRight, right);
			game.rightOverride = undefined;
		}

		if (headTurned !== undefined) {
			state = setFlag(state, EntityState.HeadTurned, headTurned);
			game.headTurnedOverride = undefined;
		}

		if (stateOverride !== undefined) {
			if (stateOverride !== getPonyState(state)) {
				state = setPonyState(state, stateOverride);
			}

			game.stateOverride = undefined;
		}

		game.onActionsUpdate.next();
	}

	const wasPonyFlying = isPonyFlying(entity);
	const hadLight = hasDrawLight(entity);
	const hadLightSprite = hasLightSprite(entity);

	entity.state = state;

	if (!wasPonyFlying && isPonyFlying(entity) && isPony(entity)) {
		entity.inTheAirDelay = FLY_DELAY;
	}

	const hasLight = hasDrawLight(entity);
	const hasLightSprite1 = hasLightSprite(entity);

	addOrRemoveFromEntityList(game.__map.__entitiesLight, entity, hadLight, hasLight);
	addOrRemoveFromEntityList(game.__map.__entitiesLightSprite, entity, hadLightSprite, hasLightSprite1);
}

function updateEntityPlayerStateInternal(game: PonyTownGame, entity: Entity, playerState: EntityPlayerState) {
	if (!entity.fake && !isHidden(entity) && (hasFlag(playerState, EntityPlayerState.HiddenThem) || hasFlag(playerState, EntityPlayerState.HiddenYou))) {
		playEffect(game, entity, poof.type);

		if (isSelected(game, entity.id)) {
			game.select(undefined);
		}
	}

	entity.playerState = playerState;
}

function findEntityByIdInGame(game: PonyTownGame, id: number) {
	let entity = findEntityById(game.__map, id);

	if (!entity && isSelected(game, id)) {
		entity = game.__selected;
	}

	return entity;
}

function applyIfSelected(game: PonyTownGame, id: number) {
	if (isSelected(game, id)) {
		game.applyChanges();
	}
}

export function handleUpdates(game: PonyTownGame, updates: Uint8Array) {
	const reader = createBinaryReader(updates);

	while (reader.offset < reader.view.byteLength) {
		const type = readUint8(reader) as UpdateType;

		switch (type) {
			case UpdateType.None:
				log(`handleUpdates (none)`);
				break;
			case UpdateType.AddEntity: {
				const update = readOneUpdate(reader)!;
				handleAddEntity(game, update, false);
				break;
			}
			case UpdateType.UpdateEntity: {
				const update = readOneUpdate(reader)!;
				handleUpdateEntity(game, update);
				break;
			}
			case UpdateType.RemoveEntity: {
				const id = readUint32(reader);
				handleRemoveEntity(game, id);
				break;
			}
			case UpdateType.UpdateTile: {
				const x = readUint16(reader);
				const y = readUint16(reader);
				const type = readUint8(reader);
				setTile(game.__map, x, y, type);
				break;
			}
			default:
				invalidEnum(type);
		}
	}
}

export function updatePonyInfoWithPoof(game: PonyTownGame, entity: Entity, info: string | Uint8Array, crc: number) {
	const update = (pony: Pony) => {
		pony.__crc = crc;
		updatePonyInfo(pony, info, game.__map, game.applyChanges);
		game.onPonyAddOrUpdate.next(pony);
	};

	if (entity && isPony(entity)) {
		if (isHidden(entity)) {
			update(entity);
		} else {
			if (findEntityById(game.__map, entity.id)) {
				playEffect(game, entity, poof2.type);
				setTimeout(() => update(entity), 100);
			} else {
				update(entity);
			}
		}
	}
}

export function handleRemoveEntity(game: PonyTownGame, id: number) {
	const entity = findEntityById(game.__map, id);
	if (entity) {
		removeEntity(game.__map, entity);
	} else {
		log(`handleRemoveEntity: Missing entity: ${id}`);
	}

	if (id === game.__playerId) {
		log(`handleRemoveEntity: Removing player`);
	}

	if (entity && entity.type === PONY_TYPE && !entity.npc) {
		if (entity.healthBar) {
			entity.healthBar.health = 0;
		}
		playEffect(game, entity, poof.type);
	} else if (entity && entity.npc && entity.healthBar) {
		entity.healthBar.health = 0;
	}

	if (isSelected(game, id) && !game.__mod) {
		setTimeout(() => {
			if (isSelected(game, id)) {
				game.select(undefined);
			}
		}, 15 * SECOND);
	}
}

function findPonyById(map: WorldMap, id: number) {
	const entity = findEntityById(map, id);
	return entity && isPony(entity) ? entity : undefined;
}

export function handleAction(game: PonyTownGame, id: number, action: Action) {
	const pony = findPonyById(game.__map, id);

	if (pony) {
		switch (action) {
			case Action.Boop:
				doBoopPonyAction(game, pony);
				break;
			case Action.HoldPoof:
				doPonyAction(pony, DoAction.HoldPoof);
				break;
			case Action.PresentPoof:
				doPonyAction(pony, DoAction.PresentPoof);
				break;
			case Action.ConfettiShoot:
				doPonyAction(pony, DoAction.ConfettiShoot);
				break;
			case Action.Yawn:
				if (!hasHeadAnimation(pony)) {
					setHeadAnimation(pony, yawn);
				}
				break;
			case Action.Laugh:
				if (!hasHeadAnimation(pony)) {
					setHeadAnimation(pony, laugh);
				}
				break;
			case Action.Sneeze:
				if (!hasHeadAnimation(pony)) {
					setHeadAnimation(pony, sneeze);
				}
				break;
			case Action.Excite:
				if (!hasHeadAnimation(pony)) {
					setHeadAnimation(pony, excite);
				}
				break;
			case Action.Nod:
				if (!hasHeadAnimation(pony)) {
					setHeadAnimation(pony, nod);
				}
				break;
			case Action.MeleeAttack:
				if (!hasHeadAnimation(pony)) {
					executeSwingAction(game, pony);
				}
				break;
			case Action.ThrowItem: {
				executeSnowballThrow(game, pony);
				break;
			}
			case Action.Kiss:
				if (!pony.ponyState.headTurned) {
					doPonyAction(pony, DoAction.Kiss);
				}
				if (isPonyFlying(pony)) {
					if (isPonyBug(pony)) {
						setHeadAnimation(pony, kissFlyBug);
					}
					else {
						setHeadAnimation(pony, kissFly);
					}
				}
				else {
					setHeadAnimation(pony, kiss);
				}
				break;
			default:
				log(`handleAction: Invalid action: ${action}`);
		}
	} else {
		log(`handleAction: Missing entity: ${id}`);
	}
}

export function playEffect(game: PonyTownGame, target: Entity, type: number) {
	if (isHidden(target))
		return;

	try {
		const entity = createAnEntity(type, 0, target.x, target.y, {}, game.paletteManager, game);
		addEntity(game.__map, entity);
		setTimeout(() => removeEntityDirectly(game.__map, entity), 1000);
	} catch (e) {
		DEVELOPMENT && console.error(e);
	}
}

function toBoundsOrUndefined(bounds: Rect | undefined) {
	return bounds ? rect(bounds.x, bounds.y, bounds.w, bounds.h) : undefined;
}



function applyOverrideBounds(entity: Entity, override: EntityBounds) {
	entity.rtBounds.interactBounds = toBoundsOrUndefined(override.interactBounds) || toBoundsOrUndefined(entity.bounds.interactBounds);
	entity.rtBounds.bounds = toBoundsOrUndefined(override.bounds) || toBoundsOrUndefined(entity.rtBounds.bounds);
	entity.rtBounds.lightBounds = toBoundsOrUndefined(override.lightBounds) || toBoundsOrUndefined(entity.rtBounds.lightBounds);
	entity.rtBounds.lightSpriteBounds = toBoundsOrUndefined(override.lightSpriteBounds) || toBoundsOrUndefined(entity.rtBounds.lightSpriteBounds);
	entity.rtBounds.triggerBounds = toBoundsOrUndefined(override.triggerBounds) || toBoundsOrUndefined(entity.rtBounds.triggerBounds);
	entity.rtBounds.collidersBounds = toBoundsOrUndefined(override.collidersBounds) || toBoundsOrUndefined(entity.rtBounds.collidersBounds);
	entity.rtBounds.coverBounds = toBoundsOrUndefined(override.coverBounds) || toBoundsOrUndefined(entity.rtBounds.coverBounds);
	entity.rtBounds.chatBounds = toBoundsOrUndefined(override.chatBounds) || toBoundsOrUndefined(entity.rtBounds.chatBounds);
}

export function findEntityOrMockByAnyMeans(game: PonyTownGame, id: number) {
	if (!id) {
		return undefined;
	}

	let entity: Entity | FakeEntity | undefined = findEntityById(game.__map, id);

	if (!entity && game.__party) {
		const member = findById(game.__party.members, id);
		entity = member && member.pony;
	}

	if (!entity) {
		const friend = game.__model.__friends && game.__model.__friends!.find(f => f.entityId === id);

		if (friend) {
			entity = { fake: true, type: PONY_TYPE, id: friend.entityId, name: friend.actualName, __crc: friend.__crc };
		}
	}

	if (!entity) {
		entity = game.findEntityFromChatLog(id);
	}

	return entity;
}

export function findBestEntityByName(game: PonyTownGame, name: string): Entity | FakeEntity | undefined {
	const regex = new RegExp(`^${escapeRegExp(name)}$`, 'i');

	if (game.__model.__friends) {
		for (const friend of game.__model.__friends!) {
			if (friend.online && friend.entityId && regex.test(friend.actualName)) {
				return { fake: true, type: PONY_TYPE, id: friend.entityId, name: friend.actualName, __crc: friend.__crc };
			}
		}
	}

	let result: Entity | FakeEntity | undefined = undefined;

	if (game.__player) {
		for (const entity of game.__map.__entities) {
			if (entity.type === PONY_TYPE && entity.id !== game.__playerId && !isHidden(entity) && entity.name && regex.test(entity.name)) {
				if (!result || (distance(game.__player, entity) < distance(game.__player, result))) {
					result = entity;
				}
			}
		}
	}

	if (!result) {
		result = game.findEntityFromChatLogByName(name);
	}

	return result;
}

export function findMatchingEntityNames(game: PonyTownGame, match: string): string[] {
	const result: string[] = [];
	const ids = new Set<number>();
	const regex = new RegExp(`^${escapeRegExp(match)}`, 'i');

	if (game.__model.__friends) {
		for (const friend of game.__model.__friends!) {
			if (friend.online && friend.entityId && friend.actualName && regex.test(friend.actualName)) {
				ids.add(friend.entityId);
				result.push(friend.actualName);
			}
		}
	}

	for (const entity of game.__map.__entities) {
		if (
			entity.type === PONY_TYPE &&
			entity.id !== game.__playerId &&
			entity.name &&
			!isHidden(entity) &&
			regex.test(entity.name) &&
			!ids.has(entity.id)
		) {
			result.push(entity.name);
		}
	}

	return result;
}

let cachedFilter: string | undefined = undefined;
let cachedRegex: RegExp | undefined = undefined;

export function containsFilteredWords(message: string, filter: string | undefined) {
	if (cachedFilter !== filter) {
		if (filter) {
			const words = compact(filter.replace(/[,]/g, ' ').split(/[\r\n\t ]+/g).map(x => x.trim()));
			cachedRegex = new RegExp(`(^| )(${words.map(escapeRegExp).join('|')})($| )`, 'i');
		} else {
			cachedRegex = undefined;
		}

		cachedFilter = filter;
	}

	return cachedRegex && cachedRegex.test(message);
}

export function handleSays(game: PonyTownGame, id: number, message: string, type: MessageType) {
	const entity = findEntityOrMockByAnyMeans(game, id);

	if (entity) {
		handleSay(game, entity, message, type);
	} else {
		DEVELOPMENT && console.warn('incomplete say');
		game.incompleteSays.push({ id, message, type, time: Date.now() });
		game.send(server => server.actionParam2(Action.RequestEntityInfo, id));
	}
}

function isFriendEntityId(game: PonyTownGame, id: number) {
	if (game.__model.__friends) {
		for (const friend of game.__model.__friends!) {
			if (friend.entityId === id) {
				return true;
			}
		}
	}

	return false;
}

function shouldShowChatMessage(game: PonyTownGame, entity: Entity | FakeEntity, message: string, type: MessageType): boolean {
	if (entity === game.__player)
		return true;

	if (isWhisperTo(type))
		return true;

	if (isWhisper(type) && isFriendEntityId(game, entity.id))
		return true;

	if (isPublicMessage(type) && !entity.fake && !isChatVisible(game.camera.animator, entity))
		return false;

	if (isNonIgnorableMessage(type))
		return true;

	if (game.settings.account.filterCyrillic && containsCyrillic(message))
		return false;

	if (game.settings.account.ignorePublicChat && isPublicMessage(type))
		return false;

	if (isWhisper(type) && game.settings.account.ignoreNonFriendWhispers)
		return false;

	if (containsFilteredWords(message, game.settings.account.filterWords))
		return false;

	return true;
}

function isChatInRange(entity: Entity, player: Entity | undefined, range: number | undefined) {
	return player === undefined || isChatlogRangeUnlimited(range) || distance(entity, player) < range!;
}

function shouldShowChatMessageInChatlog(game: PonyTownGame, entity: Entity | FakeEntity, type: MessageType) {
	if (entity.type !== PONY_TYPE)
		return false;

	if (entity.fake)
		return true;

	if (!isPublicMessage(type))
		return true;

	if (!isChatInRange(entity, game.__player, game.settings.account.chatlogRange))
		return false;

	return true;
}

export function handleSay(game: PonyTownGame, entity: Entity | FakeEntity, message: string, type: MessageType) {
	if (!shouldShowChatMessage(game, entity, message, type))
		return;

	if (type === MessageType.Dismiss || message === '.') {
		if (!entity.fake && entity.says) {
			dismissSays(entity.says);
		}
	} else if (type === MessageType.StopTyping) {
		if (!entity.fake && entity.says && entity.says.type && isTypingMessage(entity.says.type)) {
			dismissSays(entity.says);
		}
	} else if (isTypingMessage(type)) {
		if (!game.settings.browser.showTypingBubble)
			return;
		if (!entity.fake) {
			const saysType = entity.says && entity.says.type;
			const time = 3;

			if (saysType === undefined || (isTypingMessage(saysType) && saysType !== saysType)) {
				addChatBubble(game.__map, entity, { message, type, total : time, timer: time, typingTime: 0, created: Date.now() });
			} else if (entity.says && isTypingMessage(saysType)) {
				if (entity.says.type === saysType) {
					entity.says.timer = entity.says.total! * 0.9; // extend time by skipping popup animation
				}
			}
		}
	} else {
		const bubbleEntity = isWhisperTo(type) ? game.__player : entity;
		const friend = game.model.friends && game.model.friends.find(f => f.entityId === entity.id);

		if (bubbleEntity && !bubbleEntity.fake && game.__map.__entitiesById.has(bubbleEntity.id)) {
			const total = getSaysTime(message);
			addChatBubble(game.__map, bubbleEntity, { message, type, total, timer: total, created: Date.now() });
		}

		if (isWhisper(type)) {
			game.audioEngine?.playNotification('eventNotification_pingWhisper');
			game.lastWhisperFrom = { entityId: entity.id, accountId: friend && friend.accountId };
		}

		const isFromSelf = entity === game.__player;
			const { id, name = '', __crc: crc } = entity;
	}
}

export function handleEntityInfo(game: PonyTownGame, id: number, name: string, crc: number, nameBad: boolean) {
	name = filterEntityName(game, name, nameBad)!;

	for (let i = 0; i < game.incompleteSays.length;) {
		const say = game.incompleteSays[i];

		if (say.id === id) {
			game.incompleteSays.splice(i, 1);
			const entity: FakeEntity = { fake: true, type: PONY_TYPE, id, name, __crc: crc };
			handleSay(game, entity, say.message, say.type);
		} else {
			i++;
		}
	}
}

export function subscribeRegion(game: PonyTownGame, data: Uint8Array) {
	const { x, y, updates, tileData } = decodeUpdate(data);
	const region = createRegion(x, y, tileData!);
	const initial = !game.loaded;
	setRegion(game.__map, x, y, region);

	for (const update of updates) {
		handleAddEntity(game, update, initial, region);
	}
	game.weatherHandler.addNewRegion(region);
}

export function filterEntityName({ settings, worldFlags }: PonyTownGame, name: string | undefined, nameBad: boolean) {
	if (name && nameBad && (settings.account.filterSwearWords || hasFlag(worldFlags, WorldStateFlags.Safe))) {
		return repeat('*', name.length);
	} else if (name && containsFilteredWords(name, settings.account.filterWords)) {
		return repeat('?', name.length);
	} else {
		return name;
	}
}

function createEntityOrPony(
	game: PonyTownGame, type: number, id: number, x: number, y: number, options: EntityOrPonyOptions,
	crc: number, name: string | undefined, info: Uint8Array | undefined, state: EntityState
): Entity {
	if (type === PONY_TYPE) {
		const entity = createPonyEntity(game, id, options, name, info ? bitmask(info, PONY_INFO_KEY) : '', state);
		const member = game.__party && game.__party.members.find(p => p.id === id);
		entity.__crc = crc;

		if (member) {
			game.apply(() => member.pony = entity);
		}

		if (isSelected(game, id)) {
			game.select(entity);
		}

		return entity;
	} else if (type === item.type) {
		const item = createItemEntity(options, id, x, y, game.paletteManager);
		return item;
	} else {
		const entity = createAnEntity(type, id, x, y, options, game.paletteManager, game);

		entity.state = state;

		if (name) {
			entity.name = name;
		}
		if (options.ownershipCRC) {
			if (!entity.options) entity.options = {};
			entity.options.ownershipCRC = options.ownershipCRC;
		}
		updateEntityOptionsInternal(entity, options, game);
		return entity;
	}
}

function updateEntityOptionsInternal(entity: Entity, options: Partial<EntityOrPonyOptions>, game: PonyTownGame) {
	if (entity.nameVisible && !options.nameVisible) {
		delete entity.nameVisible;
		removeItem(game.__map.__entitiesWithNames, entity);
	} else if (options.nameVisible) {
		pushUniq(game.__map.__entitiesWithNames, entity);
		entity.nameVisible = true;
	}

	Object.assign(entity, options);
	if (game.__selected && game.__selected !== entity && game.__selected?.id === entity.id) {
		Object.assign(game.__selected, options);
	}

	if (isPony(entity)) {
		if ('hold' in options) {
			updatePonyHold(entity, game);
		}
	}
}

export function handleUpdateFriends(game: PonyTownGame, friends: FriendStatusData[], removeMissing: boolean) {
	if (!game.__model.__friends)
		return;

	for (const { accountId, accountName, status, entityId, name, info, __crc: crc, nameBad = false } of friends) {
		let friend = game.__model.__friends!.find(f => f.accountId === accountId);

		if (hasFlag(status, FriendStatusFlags.Remove)) {
			if (friend) {
				removeItem(game.__model.__friends!, friend);
			}
		} else {
			if (!friend) {
				friend = {
					accountId,
					accountName: '',
					online: false,
					name: undefined,
					nameBad: false,
					pony: undefined,
					entityId: 0,
					__crc: 0,
					__ponyInfo: undefined,
					actualName: '',
				};

				game.__model.__friends!.push(friend);
			}

			friend.online = hasFlag(status, FriendStatusFlags.Online);

			if (accountName !== undefined) {
				friend.accountName = accountName;
			}

			if (entityId !== undefined) {
				if (game.lastWhisperFrom && game.lastWhisperFrom.accountId === friend.accountId) {
					game.lastWhisperFrom.entityId = entityId;
				}

				game.onEntityIdUpdate.next({ old: friend.entityId, new: entityId });

				friend.entityId = entityId;
			}

			if (name !== undefined) {
				friend.name = name;
				friend.nameBad = nameBad;
				friend.actualName = filterEntityName(game, name, nameBad) || '';
			}

			if (crc !== undefined) {
				friend.__crc = crc;
			}

			if (info !== undefined) {
				friend.pony = info;
				friend.__ponyInfo = decodePonyInfo(info, mockPaletteManager);
			}

			if (friend.entityId && game.whisperTo && game.whisperTo.id === friend.entityId) {
				game.whisperTo.name = friend.actualName;
				game.whisperTo.__crc = friend.__crc;
			}
		}
	}

	if (removeMissing) {
		for (let i = game.__model.__friends!.length - 1; i >= 0; i--) {
			if (!friends.find(f => f.accountId === game.__model.__friends![i].accountId)) {
				game.__model.__friends!.splice(i, 1);
			}
		}

		DEVELOPMENT && console.log('Refreshing friend list');
	}

	game.__model.__friends!.sort(compareFriends);
	game.apply(() => { });
}
