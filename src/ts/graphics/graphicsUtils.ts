import {
	Says, Rect, SpriteBatch, Sprite, SpriteBorder, MessageType, Entity, Point, Pony, SpriteBatchCommons,
	PaletteSpriteBatch, Palette, isPartyMessage, PartyInfo, Camera, CommonPalettes, FontPalettes, PaletteManager,
	isWhisperTo, isWhisper, isThinking, isPublicMessage, isTypingMessage
} from '../common/interfaces/interfaces';
import { clamp, contains, intersect, toInt, hasFlag, includes } from '../common/utils';
import { BLACK, WHITE, OUTLINE_COLOR, getMessageColor, PARTY_COLOR, MESSAGE_COLOR, FRIENDS_COLOR } from '../common/colors';
import { tileWidth, tileHeight, tileElevation, PONY_TYPE, MAX_HEALTH, CM_SIZE } from '../common/constants';
import {
	HAlign, VAlign, TextOptions, lineBreak, drawTextAligned, measureText, drawText, drawOutlinedText
} from '../graphics/spriteFont';
import * as sprites from '../generated/sprites';
import { fontPal, fontSmallPal } from '../common/fonts';
import { worldToScreen } from '../common/camera';
import { multiplyColor, colorToCSS, makeTransparent, generateLinerGradient } from '../common/color';
import { getTag, getTagPalette } from '../common/tags';
import { rect } from '../common/rect';

import { isPony, isHiddenByThem, isNpc, getPonyChatHeight, isFriend, isHidden, sortEntities } from '../common/entities/entityUtils';
import { mockPaletteManager } from '../common/paletteManager';

const baloonTaper = [
	{ w: 1, y: 2 },
	{ w: 1, y: 1 },
];

const roundTaper = [
	{ w: 1, y: 5 },
	{ w: 1, y: 3 },
	{ w: 2, y: 2 },
	{ w: 4, y: 1 },
];
const healthBarTaperOffset = { x: -13, y: 3, w: 51, h: 4 };
const healthTransparency = 0.9;
const healthBarsGradient = generateLinerGradient(0x00ff00ff, 0xff4000ff).map(c => makeTransparent(c, healthTransparency));
const healthBackground = makeTransparent(0x000000a4, healthTransparency);

export const commonPalettes = createCommonPalettes(mockPaletteManager);

type AnyBatch = SpriteBatch | PaletteSpriteBatch;

export function drawTaperedRect(
	batch: AnyBatch, color: number, x: number, y: number, w: number, h: number, taper: { w: number; y: number; }[]
) {
	x = Math.round(x) | 0;
	y = Math.round(y) | 0;
	w = Math.round(w) | 0;
	h = Math.round(h) | 0;

	let gap = 0;

	for (let i = 0; i < taper.length; i++) {
		const t = taper[i];
		const th = h - t.y * 2;
		batch.drawRect(color, x + gap, y + t.y, t.w, th);
		batch.drawRect(color, x + w - gap - t.w, y + t.y, t.w, th);
		gap += t.w;
	}

	batch.drawRect(color, x + gap, y, Math.max(0, w - gap * 2), h);
}

export function drawRectBaloon(batch: AnyBatch, color: number, x: number, y: number, w: number, h: number) {
	drawTaperedRect(batch, color, x, y, w, h, baloonTaper);
}

export function drawRoundBaloon(batch: AnyBatch, color: number, x: number, y: number, w: number, h: number) {
	drawTaperedRect(batch, color, x, y, w, h, roundTaper);
}

function getMessagePalette(type: MessageType, palettes: FontPalettes) {
	if (type === MessageType.Supporter2) {
		return palettes.supporter2;
	} else if (type === MessageType.Supporter3) {
		return palettes.supporter3;
	} else {
		return undefined;
	}
}

export function drawBaloon(
	batch: PaletteSpriteBatch, { message, type = MessageType.Chat, timer = 1, total = 10, typingTime }: Says,
	x: number, y: number, bounds: Rect, palettes: CommonPalettes
) {
	if (!fontPal)
		return;

	let { w, h } = measureText(message, fontPal);

	w = Math.max(w, 4);

	const screenPad = 8;
	const availableWidth = bounds.w - screenPad * 2;

	if (w > availableWidth) {
		message = lineBreak(message, fontPal, availableWidth);
		const size = measureText(message, fontPal);
		w = size.w;
		h = size.h;
	}

	const { dy, alpha } = calcAnimation(timer, total);

	y += dy;

	const nippleX = x;
	const toTheLeft = Math.max(0, screenPad - x);
	const toTheRight = Math.max(0, x - bounds.w + screenPad);

	x = clamp(x, screenPad + w / 2 - toTheLeft, bounds.w - screenPad - w / 2 + toTheRight);

	if (intersect(0, 0, bounds.w, bounds.h, x - w / 2, y - h / 2, w, h)) {
		const palette = getMessagePalette(type, palettes.mainFont);
		const color = palette ? WHITE : getMessageColor(type);
		const options: TextOptions = {
			palette: palette || palettes.mainFont.white,
			emojiPalette: palettes.mainFont.emoji,
		};
		if (isTypingMessage(type)) {
			drawTypingBaloon(batch, color, options, x, y, alpha, nippleX, type, typingTime || 0);
		} else if (isThinking(type)) {
			drawThinkingBaloon(batch, message, color, options, x, y, w, h, alpha, nippleX);
		} else if (isWhisper(type) || isWhisperTo(type)) {
			drawWhisperBaloon(batch, message, color, options, x, y, w, h, alpha, nippleX);
		} else {
			drawSpeechBaloon(batch, message, color, options, x, y, w, h, alpha, nippleX);
		}
	}
}

const textAnimation = ['▫▫▫', '▪▫▫', '▫▪▫', '▫▫▪'];
export function drawTypingBaloon(
	batch: PaletteSpriteBatch, color: number, options: TextOptions, x: number, y: number,
	alpha: number, nippleX: number, type: MessageType, typingTime: number
) {

	const w = 14;
	const h = 7;
	const text = textAnimation[Math.round(typingTime) % (textAnimation.length)];
	if (type === MessageType.StartTypingPartyThinking || type === MessageType.StartTypingThink) {
		drawThinkingBaloon(batch, text, color, options, x, y, w, h, alpha, nippleX);
	} else if (type === MessageType.StartTypingWhisper) {
		drawWhisperBaloon(batch, text, color, options, x, y, w, h, alpha, nippleX);
	} else {
		drawSpeechBaloon(batch, text, color, options, x, y, w, h, alpha, nippleX);
	}

}

export function drawSpeechBaloon(
	batch: PaletteSpriteBatch, text: string, color: number, options: TextOptions, x: number, y: number, w: number, h: number,
	alpha: number, nippleX: number,
) {
	const pad = 4;
	const xx = x - Math.round(w / 2);
	const yy = y - h;
	const nipple = sprites.nipple_2.color;

	nippleX = clamp(nippleX, xx + pad, xx + w - pad);

	batch.globalAlpha = 0.6 * alpha;
	drawRectBaloon(batch, BLACK, xx - pad, yy - pad, w + pad * 2, h + pad * 2);
	batch.drawSprite(nipple, BLACK, undefined, nippleX - Math.round(nipple.w / 2), y + pad);

	batch.globalAlpha = alpha;
	drawText(batch, text, fontPal, color, xx, yy, options);
	batch.globalAlpha = 1;
}

export function drawWhisperBaloon(
	batch: PaletteSpriteBatch, text: string, color: number, options: TextOptions, x: number, y: number, w: number, h: number,
	alpha: number, nippleX: number,
) {
	const pad = 4;
	const xx = x - Math.round(w / 2);
	const yy = y - h;
	const nipple = sprites.nipple_alt_2.color;

	nippleX = clamp(nippleX, xx + pad, xx + w - pad);

	batch.globalAlpha = 0.6 * alpha;

	const left = xx - pad;
	const top = yy - pad;
	const width = w + pad * 2;
	const height = h + pad * 2;

	batch.drawRect(BLACK, left + 2, top, width - 4, 1);
	batch.drawRect(BLACK, left + 1, top + 1, width - 2, 1);
	batch.drawRect(BLACK, left, top + 2, width, height - 4);
	batch.drawRect(BLACK, left + 1, top + height - 2, width - 2, 1);
	batch.drawRect(BLACK, left + 2, top + height - 1, width - 4, 1);

	const yyy = top + height + 1;
	const right = left + width - 1;

	for (let tx = nippleX - 7; (tx + 5) > (left + 1); tx -= 5) {
		const shorten = Math.max(0, (left + 1) - tx);
		batch.drawRect(BLACK, tx + shorten, yyy, 4 - shorten, 1);
	}

	for (let tx = nippleX + 2; tx < right; tx += 5) {
		const shorten = Math.max(0, (tx + 5) - right);
		batch.drawRect(BLACK, tx, yyy, Math.min(4, 5 - shorten), 1);
	}

	batch.drawSprite(nipple, BLACK, undefined, nippleX - 3, y + pad + 2);

	batch.globalAlpha = alpha;
	drawText(batch, text, fontPal, color, xx, yy, options);
	batch.globalAlpha = 1;
}

export function drawThinkingBaloon(
	batch: PaletteSpriteBatch, text: string, color: number, options: TextOptions, x: number, y: number, w: number, h: number,
	alpha: number, nippleX: number,
) {
	const padX = 6;
	const padY = 4;
	const xx = x - Math.round(w / 2);
	const yy = y - h;
	const ox = clamp(nippleX, xx, xx + w) - 1;
	const oy = y + 12;

	batch.globalAlpha = 0.6 * alpha;
	drawRoundBaloon(batch, BLACK, xx - padX, yy - padY, w + padX * 2, h + padY * 2);
	batch.drawRect(BLACK, ox, oy, 1, 1);
	batch.drawRect(BLACK, ox - 1, oy - 3, 2, 2);
	batch.drawRect(BLACK, ox, oy - 7, 3, 3);

	batch.globalAlpha = alpha;
	drawText(batch, text, fontPal, color, xx, yy, options);
	batch.globalAlpha = 1;
}

export enum DrawNameFlags {
	None = 0,
	Party = 1,
	Friend = 2,
}

function getNameColor(flags: DrawNameFlags) {
	if (hasFlag(flags, DrawNameFlags.Party)) {
		return PARTY_COLOR;
	} else if (hasFlag(flags, DrawNameFlags.Friend)) {
		return FRIENDS_COLOR;
	} else {
		return WHITE;
	}
}

export function drawNamePlate(
	batch: PaletteSpriteBatch, text: string, x: number, y: number, flags: DrawNameFlags,
	palettes: CommonPalettes, tagId?: string,
) {
	const tag = getTag(tagId);
	const size = measureText(text, fontPal);
	const xx = x - Math.round(size.w / 2);
	const yy = y - size.h + 6 - (tag ? 3 : 0);
	const color = getNameColor(flags);
	const options = { palette: palettes.mainFont.white, emojiPalette: palettes.mainFont.emoji };
	drawOutlinedText(batch, text, fontPal, color, OUTLINE_COLOR, xx, yy, options);

	if (tag) {
		const tagSize = measureText(tag.label, fontSmallPal);
		const textX = x - Math.round(tagSize.w / 2);
		const palette = getTagPalette(tag, palettes.smallFont);
		drawOutlinedText(batch, tag.label, fontSmallPal, tag.color, OUTLINE_COLOR, textX, yy + 11, { palette });
	}
}

export function drawBounds(batch: PaletteSpriteBatch, e: Entity, r: Rect | undefined, color: number) {
	if (r) {
		batch.drawRect(
			color,
			Math.round(e.x * tileWidth + r.x), Math.round(e.y * tileHeight + r.y),
			Math.round(r.w), Math.round(r.h));
	}
}

export function drawWorldBounds(batch: PaletteSpriteBatch, e: Entity, r: Rect | undefined, color: number) {
	if (r) {
		batch.drawRect(
			color,
			Math.round((e.x + r.x) * tileWidth), Math.round((e.y + r.y) * tileHeight),
			Math.round(r.w * tileWidth), Math.round(r.h * tileHeight));
	}
}


export function drawBoundsOutline(batch: PaletteSpriteBatch, e: Entity, r: Rect | undefined, color: number, thickness = 1) {
	if (r) {
		drawOutline(
			batch, color,
			Math.round(e.x * tileWidth + r.x), Math.round(e.y * tileHeight + r.y),
			Math.round(r.w), Math.round(r.h),
			thickness);
	}
}

export function drawOutlineRect(batch: SpriteBatchCommons, color: number, { x, y, w, h }: Rect, thickness = 1) {
	drawOutline(batch, color, x, y, w, h, thickness);
}

export function drawOutline(batch: SpriteBatchCommons, color: number, x: number, y: number, w: number, h: number, thickness = 1) {
	batch.drawRect(color, x - thickness, y - thickness, w + thickness * 2, thickness); // top
	batch.drawRect(color, x - thickness, y + h, w + thickness * 2, thickness); // bottom
	batch.drawRect(color, x - thickness, y, thickness, h); // left
	batch.drawRect(color, x + w, y, thickness, h); // right
}

export type DrawRect = (color: number, x: number, y: number, w: number, h: number) => void;

export function drawCharacter(drawRect: DrawRect, x: number, y: number, color: number, char: string) {
	switch (char) {
		case '0':
			drawRect(color, x, y, 1, 5);
			drawRect(color, x + 1, y, 1, 1);
			drawRect(color, x + 1, y + 4, 1, 1);
			drawRect(color, x + 2, y, 1, 5);
			return 3;
		case '1':
			drawRect(color, x, y + 1, 1, 1);
			drawRect(color, x + 1, y, 1, 4);
			drawRect(color, x, y + 4, 3, 1);
			return 3;
		case '2':
			drawRect(color, x, y, 3, 1);
			drawRect(color, x, y + 2, 3, 1);
			drawRect(color, x, y + 4, 3, 1);
			drawRect(color, x + 2, y + 1, 1, 1);
			drawRect(color, x, y + 3, 1, 1);
			return 3;
		case '3':
			drawRect(color, x, y, 2, 1);
			drawRect(color, x, y + 2, 2, 1);
			drawRect(color, x, y + 4, 2, 1);
			drawRect(color, x + 2, y, 1, 5);
			return 3;
		case '4':
			drawRect(color, x, y, 1, 3);
			drawRect(color, x, y + 2, 3, 1);
			drawRect(color, x + 2, y, 1, 5);
			return 3;
		case '5':
			drawRect(color, x, y, 3, 1);
			drawRect(color, x, y + 2, 3, 1);
			drawRect(color, x, y + 4, 3, 1);
			drawRect(color, x, y + 1, 1, 1);
			drawRect(color, x + 2, y + 3, 1, 1);
			return 3;
		case '6':
			drawRect(color, x, y, 3, 1);
			drawRect(color, x, y + 2, 3, 1);
			drawRect(color, x, y + 4, 3, 1);
			drawRect(color, x, y, 1, 5);
			drawRect(color, x + 2, y + 3, 1, 1);
			return 3;
		case '7':
			drawRect(color, x, y, 3, 1);
			drawRect(color, x + 2, y + 1, 1, 4);
			return 3;
		case '8':
			drawRect(color, x, y, 1, 5);
			drawRect(color, x + 1, y, 1, 1);
			drawRect(color, x + 1, y + 2, 1, 1);
			drawRect(color, x + 1, y + 4, 1, 1);
			drawRect(color, x + 2, y, 1, 5);
			return 3;
		case '9':
			drawRect(color, x, y, 1, 3);
			drawRect(color, x + 1, y, 1, 1);
			drawRect(color, x + 1, y + 2, 1, 1);
			drawRect(color, x, y + 4, 2, 1);
			drawRect(color, x + 2, y, 1, 5);
			return 3;
		case ':':
			drawRect(color, x, y + 1, 1, 1);
			drawRect(color, x, y + 3, 1, 1);
			return 1;
		case '.':
			drawRect(color, x, y + 4, 1, 1);
			return 1;
		case '-':
			drawRect(color, x, y + 2, 3, 1);
			return 3;
		case ' ':
			return 2;
		default:
			drawRect(color, x, y, 3, 5);
			return 3;
	}
}

export function drawPixelTextBase(drawRect: DrawRect, x: number, y: number, color: number, text: string) {
	for (let i = 0; i < text.length; i++) {
		x += drawCharacter(drawRect, x, y, color, text.charAt(i)) + 1;
	}
}

export function drawPixelText(batch: PaletteSpriteBatch, x: number, y: number, color: number, text: string) {
	drawPixelTextBase(batch.drawRect.bind(batch), x, y, color, text);
}

export function fillRect(context: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
	context.fillStyle = color;
	context.fillRect(x, y, w, h);
}

export function drawPixelTextOnCanvas(context: CanvasRenderingContext2D, x: number, y: number, color: number, text: string) {
	drawPixelTextBase((color, x, y, w, h) => fillRect(context, colorToCSS(color), x, y, w, h), x, y, color, text);
}

export function drawCM(context: CanvasRenderingContext2D, x: number, y: number, size: number, cm: string[]) {
	// context.strokeStyle = `#000000ff`;
	// context.strokeRect(x, y, size * CM_SIZE, size * CM_SIZE);
	// context.fillStyle = `#00000080`;
	// context.fillRect(x, y, size * CM_SIZE, size * CM_SIZE);
	for (let i = 0, yy = 0; yy < CM_SIZE; yy++) {
		for (let xx = 0; xx < CM_SIZE; xx++, i++) {
			if (cm[i]) {
				const xxx = (xx + x) + (xx * size) - xx;
				const yyy = (yy + y) + (yy * size) - yy;
				context.fillStyle = `#${cm[i]}`;
				context.fillRect(xxx, yyy, size, size);
			}
		}
	}
}

interface Say {
	message: Says;
	x: number;
	y: number;
}

export function compareSays(a: Say, b: Say) {
	return a.message.created - b.message.created;
}

function isPartyMember(entity: Entity, party: PartyInfo | undefined) {
	return entity.type === PONY_TYPE && party !== undefined && party.members.some(p => p.id === entity.id && !p.pending);
}

export function drawNames(
	batch: PaletteSpriteBatch, entities: Entity[], player: Pony | undefined, party: PartyInfo | undefined,
	camera: Camera, hover: Point, drawHidden: boolean, palettes: CommonPalettes, drawingHeathBars: boolean,
) {
	sortEntities(entities);

	for (const e of entities) {
		if ((!isHidden(e) || drawHidden) && e.name && e !== player) {
			const nameOffsetBase = 12;
			const bounds = e.rtBounds.interactBounds || e.rtBounds.bounds;
			const chatBounds = e.rtBounds.chatBounds || bounds;

			if (chatBounds !== undefined && bounds !== undefined && (e.nameVisible || contains(e.x, e.y, bounds, hover))) {
				let { x, y } = worldToScreen(camera, e);
				if (isPony(e) && e.size && e.size !== 1) {
					y -= (e.size * 50) - 50;
				}

				const tag = (isHidden(e) && drawHidden) ? isHiddenByThem(e) ? 'hiddenThem' : 'hiddenYou' : isNpc(e as Pony) ? 'npc' : e.tag;
				const healthBarOffset = drawingHeathBars ? tag ? healthBarTaperOffset.h + 15 : healthBarTaperOffset.h + 5 : 0;
				const nameOffset = nameOffsetBase - getChatHeight(e) + healthBarOffset;
				const flags = DrawNameFlags.None |
					(isPartyMember(e, party) ? DrawNameFlags.Party : 0) |
					(isFriend(e) ? DrawNameFlags.Friend : 0);
				drawNamePlate(batch, e.name, x, y + chatBounds.y - nameOffset, flags, palettes, tag);
			}
		}
	}
}


function easeInCirc(percent: number): number {
	percent = clamp(percent, 0, 1);
	return Math.sqrt(1 - Math.pow(percent - 1, 2));
}
export function drawHealthBars(batch: PaletteSpriteBatch, entities: Entity[], player: Pony | undefined, camera: Camera, common: CommonPalettes, drawHidden: boolean) {
	sortEntities(entities);
	const textOptions: TextOptions = {
		palette: common.mainFont.white,
	};
	for (const e of entities) {
		const self = e === player;
		if ((!isHidden(e) || drawHidden) && e.name) {
			const max = e.maxHealth || MAX_HEALTH;
			const healthBar = e.healthBar!;
			// if (!healthBar.numbers.length) {
			// 	continue;
			// }
			let { x, y } = getHealthBarXY(e, camera);
			const numbers = healthBar.numbers;

			const healthPercent = healthBar.health / max;
			// const [ax, ay, bx, by] = getHealthBarRect(x, y); // Might have performance impact due object creation on destructuring
			const ax = x + healthBarTaperOffset.x;
			const ay = y + healthBarTaperOffset.y;
			const bx = healthBarTaperOffset.w;
			const by = healthBarTaperOffset.h;
			if (healthBar.diff) {
				const healthWidth = bx * healthPercent;
				drawHealthBarOutline(batch, self, ax, ay, bx, by);
				const transitionPercentage = clamp(easeInCirc(healthBar.time / 1), 0, 1) ;
				if (healthBar.diff < 0) {
					const damagePercent = Math.abs(healthBar.diff) / max;
					const damageWidth = bx * damagePercent;
					const iBx = healthWidth + (damageWidth * (1 - transitionPercentage));
					const dBx = damageWidth - (damageWidth * (1 - transitionPercentage));
					const healthBarIndexColor = Math.ceil((healthBarsGradient.length - 1) * healthPercent);
					const factor = healthBar.time <= 1 ? 1 : 1 - ((clamp(healthBar.time - 1, 0, 2)) / 2);
					const color = makeTransparent(0xff0000ff, factor * healthTransparency * 0.5);
					batch.drawRect(healthBackground, ax + iBx, ay, bx - iBx, by);
					batch.drawRect(healthBarsGradient[healthBarIndexColor], ax, ay, iBx, by);
					batch.drawRect(color, ax + iBx, ay, dBx, by);
				} else {
					const emptyPercent = healthBar.diff / 100;
					const emptyWidth = bx * emptyPercent;
					const iBx = healthWidth - (emptyWidth * (1 - transitionPercentage));
					const healthBarIndexColor = Math.ceil((healthBarsGradient.length - 1) * healthPercent);
					batch.drawRect(healthBackground, ax + iBx, ay, bx - iBx, by);
					batch.drawRect(healthBarsGradient[healthBarIndexColor], ax, ay, iBx, by);
				}
			} else {
				drawHealthBar(batch, self, healthPercent, ax, ay, bx, by);
			}
			//drawOutlinedText(batch, `${healthBar.health} / ${max}`, fontSmallPal, WHITE, BLACK, ax, ay, textOptions);
			for (const number of numbers) {
				const percentage = number.time / 50;
				const color = makeTransparent(number.color, 1 - percentage);
				const outline = makeTransparent(OUTLINE_COLOR, (1 - percentage) * 0.2);
				drawOutlinedText(batch, number.value, fontPal, color, outline, ax + number.offset + Math.sin(number.time / 4) * 2, ay - number.time - by - 2, textOptions);
			}
		}
	}
}

export function drawHealthBar(batch: PaletteSpriteBatch, self: boolean, healthPercent: number, ax: number, ay: number, bx: number, by: number) {
	const healthWidth = bx * healthPercent;
	const healthBarIndexColor = Math.ceil((healthBarsGradient.length - 1) * healthPercent);
	drawHealthBarOutline(batch, self, ax, ay, bx, by);
	batch.drawRect(healthBarsGradient[healthBarIndexColor], ax, ay, healthWidth, by);
	batch.drawRect(healthBackground, ax + healthWidth, ay, bx - healthWidth, by);
}
export function getHealthBarRect(x: number, y: number) {
	return [
		x + healthBarTaperOffset.x,
		y + healthBarTaperOffset.y,
		healthBarTaperOffset.w,
		healthBarTaperOffset.h,
	];
}

export function drawHealthBarOutline(batch: PaletteSpriteBatch, self: boolean,ax: number, ay: number, bx: number, by: number) {
	drawOutline(batch, self ? 0xFFFFFF72 : 0x000000d9, ax, ay, bx, by);
}

export function drawNPCtags(batch: PaletteSpriteBatch, entities: Entity[], healthBarEntities: Entity[], camera: Camera, common: CommonPalettes, hover: Point, drawingHeathBars: boolean) {
	if (!entities.length) return;

	sortEntities(entities);
	const nameOffsetBase = -1;
	for (const e of entities) {
		const tagId = isNpc(e as Pony) ? 'npc' : e.tag;
		const tag = getTag(tagId);

		if (tag) {
			const bounds = e.rtBounds.interactBounds || e.rtBounds.bounds;
			const chatBounds = e.rtBounds.chatBounds || bounds;

			if (chatBounds && bounds && !contains(e.x, e.y, bounds, hover)) {
				let { x, y } = worldToScreen(camera, e);
				if (isPony(e) && e.size && e.size !== 1) {
					y -= (e.size * 50) - 50;
				}
				const healthBarOffset = drawingHeathBars ? tag ? healthBarTaperOffset.h + 15 : healthBarTaperOffset.h + 5 : 0;
				const nameOffset = nameOffsetBase - getChatHeight(e) + healthBarOffset;
				const xa = x;
				let ya = y + chatBounds.y - nameOffset;
				if (includes(healthBarEntities, e)) {
					ya -= healthBarTaperOffset.h + 9;
				}
				const yy = ya - fontPal.letterHeight + 6 - (tag ? 3 : 0);

				if (tag) {
					const tagSize = measureText(tag.label, fontSmallPal);
					const textX = xa - Math.round(tagSize.w / 2);
					const palette = getTagPalette(tag, common.smallFont);
					drawOutlinedText(batch, tag.label, fontSmallPal, tag.color, OUTLINE_COLOR, textX, yy + 11, { palette });
				}
			}

		}
	}
}

export function getHealthBarXY(e: Entity, camera: Camera): Point {
	const point = getChatBallonXY(e, camera);
	point.y += healthBarTaperOffset.y;
	point.x += healthBarTaperOffset.x;
	return point;
}

export function getChatBallonXY(e: Entity, camera: Camera): Point {
	const nameOffsetBase = 12;
	const bounds = e.rtBounds.interactBounds || e.rtBounds.bounds;
	const chatBounds = e.rtBounds.chatBounds || bounds;
	const screen = worldToScreen(camera, e);
	const nameOffset = nameOffsetBase - getChatHeight(e);
	const offset = (nameOffset + 6) + (e.tag ? 5 : 0);
	const yy = screen.y + (chatBounds ? chatBounds.y : 0) - offset;
	const x = screen.x + toInt(e.chatX);
	let y = yy + toInt(e.chatY);
	if (isPony(e) && e.size && e.size !== 1) {
		y -= (e.size * 50) - 50;
	}
	return { x, y };
}

function drawChatBalloon(batch: PaletteSpriteBatch, entity: Entity, camera: Camera, palettes: CommonPalettes) {
	const { x, y } = getChatBallonXY(entity, camera);
	drawBaloon(batch, entity.says!, x, y, camera, palettes);
}

export function createMutedChatCheck(
	ignorePublicChat: boolean, friends: { entityId?: number; online?: boolean; }[], playerId: number
): (entity: Entity) => boolean {
	if (!ignorePublicChat)
		return () => false;

	const audible = new Set<number | undefined>([playerId]);

	for (const { entityId, online } of friends) {
		if (online) {
			audible.add(entityId);
		}
	}

	return entity => !audible.has(entity.id) && isPublicMessage(entity.says!.type || MessageType.Chat);
}

export function drawChat(
	batch: PaletteSpriteBatch, entities: Entity[], camera: Camera, drawHidden: boolean, palettes: CommonPalettes,
	isMuted: (entity: Entity) => boolean
) {
	sortEntities(entities);

	for (const entity of entities) {
		if ((!isHidden(entity) || drawHidden) && !isPartyMessage(entity.says!.type || MessageType.Chat)) {
			if (!isMuted(entity)) {
				drawChatBalloon(batch, entity, camera, palettes);
			}
		}
	}

	for (const entity of entities) {
		if ((!isHidden(entity) || drawHidden) && isPartyMessage(entity.says!.type || MessageType.Chat)) {
			drawChatBalloon(batch, entity, camera, palettes);
		}
	}
}

function getChatHeight(entity: Entity): number {
	return isPony(entity) ? getPonyChatHeight(entity) : 0;
}

export const chatAnimationDuration = 0.2;

export function dismissSays(says: Says) {
	if (says.timer !== undefined) {
		says.timer = Math.min(says.timer, chatAnimationDuration);
	}
}

function calcAnimation(timer: number, total: number) {
	const start = (total - timer) / chatAnimationDuration;
	const end = timer / chatAnimationDuration;

	const dys = [3, 2, 1, 0, -1, 0];
	const dys2 = [-4, -3, -2, -1];
	const dyd = start * dys.length;
	const dyd2 = end * dys2.length;
	const dyi = clamp(Math.round(dyd), 0, dys.length - 1);
	const dyi2 = clamp(Math.round(dyd2), 0, dys2.length);
	const dy = dyi2 < dys2.length ? dys2[dyi2] : dys[dyi];
	const alpha = Math.min(start, end, 1);

	return { alpha, dy };
}

export function drawBox(
	batch: SpriteBatchCommons, color: number, shadowColor: number, x: number, y: number, z: number,
	w: number, l: number, h: number
) {
	const darker = multiplyColor(color, 0.8);
	const left = (x - w / 2) * tileWidth;
	const bottom = y * tileHeight;
	const elevation = z * tileElevation;
	const width = w * tileWidth;
	const frontHeight = h * tileElevation;
	const topHeight = l * tileHeight;

	batch.drawRect(shadowColor, left, bottom - topHeight, width, topHeight); // shadow
	batch.drawRect(darker, left, bottom - elevation - frontHeight, width, frontHeight); // front
	batch.drawRect(color, left, bottom - elevation - frontHeight - topHeight, width, topHeight); // top
}

export function drawSpriteBorder(
	batch: SpriteBatch, border: SpriteBorder, color: number, x: number, y: number, w: number, h: number
) {
	x = Math.round(x) | 0;
	y = Math.round(y) | 0;
	w = Math.round(w) | 0;
	h = Math.round(h) | 0;

	const size = border.border;
	const right = x + w - size;
	const bottom = y + h - size;
	const bgWidth = w - size * 2;
	const bgHeight = h - size * 2;

	batch.drawSprite(border.topLeft, color, x, y);
	batch.drawSprite(border.topRight, color, right, y);
	batch.drawSprite(border.bottomLeft, color, x, bottom);
	batch.drawSprite(border.bottomRight, color, right, bottom);

	drawStretched(batch, border.top, color, x + size, y, bgWidth, size);
	drawStretched(batch, border.left, color, x, y + size, size, bgHeight);
	//drawStretched(batch, border.bg, color, x + size, y + size, bgWidth, bgHeight);
	batch.drawRect(color, x + size, y + size, bgWidth, bgHeight);
	drawStretched(batch, border.right, color, x + w - size, y + size, size, bgHeight);
	drawStretched(batch, border.bottom, color, x + size, y + h - size, bgWidth, size);
}

function drawStretched(batch: SpriteBatch, sprite: Sprite, color: number, x: number, y: number, w: number, h: number) {
	if (sprite.h && sprite.w) {
		const sw = Math.min(sprite.w, w);
		const sh = Math.min(sprite.h, h);
		batch.drawImage(color, sprite.x, sprite.y, sw, sh, x, y, w, h);
	}
}

export function drawSpriteCropped(
	batch: PaletteSpriteBatch, s: Sprite, color: number, palette: Palette | undefined, x: number, y: number,
	maxY: number
) {
	const top = y + s.oy;
	const bottom = Math.min(top + s.h, maxY);

	if (bottom > top) {
		batch.drawImage(s.type, color, palette, s.x, s.y, s.w, s.h, x + s.ox, top, s.w, bottom - top);
	}
}

export function drawFullScreenMessage(batch: PaletteSpriteBatch, camera: Camera, text: string, palette: Palette) {
	const messageHeight = 100;
	const messageY = Math.round((camera.h - messageHeight) / 2);
	batch.drawRect(MESSAGE_COLOR, 0, messageY, camera.w, messageHeight);
	const textRect = rect(0, messageY, camera.w, messageHeight);
	drawTextAligned(batch, text, fontPal, WHITE, textRect, HAlign.Center, VAlign.Middle, { palette });
}

export function createCommonPalettes(paletteManager: PaletteManager): CommonPalettes {
	return {
		defaultPalette: paletteManager.addArray(sprites.defaultPalette),
		mainFont: {
			emoji: paletteManager.addArray(sprites.emojiPalette),
			white: paletteManager.addArray(sprites.fontPalette),
			supporter1: paletteManager.addArray(sprites.fontSupporter1Palette),
			supporter2: paletteManager.addArray(sprites.fontSupporter2Palette),
			supporter3: paletteManager.addArray(sprites.fontSupporter3Palette),
		},
		smallFont: {
			emoji: paletteManager.addArray(sprites.emojiPalette),
			white: paletteManager.addArray(sprites.fontSmallPalette),
			supporter1: paletteManager.addArray(sprites.fontSmallSupporter1Palette),
			supporter2: paletteManager.addArray(sprites.fontSmallSupporter2Palette),
			supporter3: paletteManager.addArray(sprites.fontSmallSupporter3Palette),
		},
	};
}
