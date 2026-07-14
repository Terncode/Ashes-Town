import { Component, OnInit, HostListener, ElementRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { findLastIndex, compact } from 'lodash';
import { removeItem, containsPoint, isKeyEventInvalid, cloneDeep, att, writeClipboard } from '../../../common/utils';
import * as sprites from '../../../generated/sprites';
import { pickable, getRenderableBounds, collider, skewColliderNE, skewColliderNW, taperColliderNE, taperColliderNW, taperColliderSE, taperColliderSW, triangleColliderNE, triangleColliderNW, triangleCollider, rotateColliders, roundedColliderList } from '../../../common/entities/mixins';
import { parseColor, withAlphaFloat } from '../../../common/color';
import { PaletteManager, releasePalette } from '../../../graphics/paletteManager';
import { PaletteSpriteBatch, Rect, PaletteRenderable, Dict, Entity, EntityPart, DrawOptions, Collider } from '../../../common/interfaces/interfaces';
import { SHADOW_COLOR, WHITE, BLACK, TRANSPARENT, RED, ORANGE, PURPLE } from '../../../common/colors';
import { KeyString } from '../../../client/input/input';
import { drawOutline } from '../../../graphics/graphicsUtils';
import { drawCanvas, ContextSpriteBatch } from '../../../graphics/contextSpriteBatch';
import { AgDragEvent } from '../../shared/directives/agDrag';
import { faHome, faSave, faEraser, faTrash, faPlus, faCrosshairs, faClipboard } from '../../../client/icons';
import { StorageService } from '../../services/storageService';
import { toPalette } from '../../../common/ponyInfo';
import { OFFLINE_PONY } from '../../../common/constants';
import { drawPony } from '../../../client/ponyDraw';
import { defaultDrawPonyOptions, PonyState } from '../../../common/ponyHelpers';
import { createBaseEntity } from '../../../common/entities';
import { decompressPonyString } from '../../../common/compressPony';
import { disableImageSmoothing } from '../../../common/canvasUtils';
import { toScreenX, toScreenYWithZ } from '../../../common/positionUtils';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { setPaletteManager, createPaletteForPaletteManager, mockPaletteManager } from '../../../common/paletteManager';

interface Arguments {
    name: string;
    type: "number" | "boolean";
    defaultValue: number | boolean;
}

interface CollidersMix {
    name: string;
    fnDisplay: string; 
    args: Arguments[];
    fn: (...arg: any) => Collider | Collider[];
}

interface CollidersChangable {
    ref: CollidersMix;
    params: (number| boolean)[];
}


const COLLIDERS_MIXS: CollidersMix[] = [
    {
        name: 'mixColliderRect',
        fnDisplay: 'mixColliderRect($x, $y, $w, $h, $tall, $exact)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
            { name: "exact", type: "boolean", defaultValue: false},
        ],
        fn: collider,
    },
    {
        name: 'mixColliderRounded',
        fnDisplay: 'mixColliderRounded($x, $y, $w, $h, $stepsCount, $tall)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "stepsCount", type: "number", defaultValue: 1},
            { name: "tall", type: "boolean", defaultValue: false},
        ],
        fn: roundedColliderList,
    },
    {
        name: 'rotateColliders',
        fnDisplay: 'rotateColliders([collider($x, $y, $w, $h, $tall, $exact)], $degree))',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
            { name: "exact", type: "boolean", defaultValue: false},
            { name: "degree", type: "number", defaultValue: 0},
        ],
        fn: (x, y, w, h, tall, exact, degree) => {
            return rotateColliders([collider(x, y, w, h, tall, exact)], degree)
        }
    },
{
    name: 'taperColliderSE',
    fnDisplay: 'taperColliderSW($x, $y, $w, $h, $tall, $exact)',
    args: [
        { name: "x", type: "number", defaultValue: 0},
        { name: "y", type: "number", defaultValue: 0},
        { name: "w", type: "number", defaultValue: 20},
        { name: "h", type: "number", defaultValue: 20},
        { name: "tall", type: "boolean", defaultValue: false},
        { name: "exact", type: "boolean", defaultValue: false},
    ],
    fn: taperColliderSE,
},
    {
        name: 'taperColliderSW',
        fnDisplay: 'taperColliderSW($x, $y, $w, $h, $tall, $exact)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
            { name: "exact", type: "boolean", defaultValue: false},
        ],
        fn: taperColliderSW,
    },
    {
        name: 'taperColliderNE',
        fnDisplay: 'taperColliderNE($x, $y, $w, $h, $tall, $exact)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
            { name: "exact", type: "boolean", defaultValue: false},
        ],
        fn: taperColliderNE,
    },
    {
        name: 'taperColliderNW',
        fnDisplay: 'taperColliderNE($x, $y, $w, $h, $tall, $exact)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
            { name: "exact", type: "boolean", defaultValue: false},
        ],
        fn: taperColliderNW,
    },
    {
        name: 'skewColliderNW',
        fnDisplay: 'skewColliderNW($x, $y, $w, $h, $tall, $exact)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
            { name: "exact", type: "boolean", defaultValue: false},
        ],
        fn: skewColliderNW,
    },
    {
        name: 'skewColliderNE',
        fnDisplay: 'skewColliderNE($x, $y, $w, $h, $tall)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
            { name: "exact", type: "boolean", defaultValue: false},
        ],
        fn: skewColliderNE,
    },
    {
        name: 'triangleColliderNW',
        fnDisplay: 'triangleColliderNW($x, $y, $w, $h, $tell)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
        ],
        fn: triangleColliderNW,
    },
    {
        name: 'triangleColliderNE',
        fnDisplay: 'triangleColliderNE($x, $y, $w, $h, $tell)',
        args: [
            { name: "x", type: "number", defaultValue: 0},
            { name: "y", type: "number", defaultValue: 0},
            { name: "w", type: "number", defaultValue: 20},
            { name: "h", type: "number", defaultValue: 20},
            { name: "tall", type: "boolean", defaultValue: false},
        ],
        fn: triangleColliderNE,
    },
    {
        name: 'triangleCollider',
        fnDisplay: 'triangleCollider($x1, $y1, $x2, $y2, $x3, $y3, $tall, $exact)',
        args: [
            { name: "x1", type: "number", defaultValue: 0},
            { name: "y1", type: "number", defaultValue: 0},
            { name: "x2", type: "number", defaultValue: 60},
            { name: "y2", type: "number", defaultValue: 0},
            { name: "x3", type: "number", defaultValue: 40},
            { name: "y3", type: "number", defaultValue: 60},
            { name: "tall", type: "boolean", defaultValue: true},
            { name: "exact", type: "boolean", defaultValue: true},
        ],
        fn: triangleCollider,
    }
];

const COVER = parseColor('DeepSkyBlue');
const COLLIDER_COLOR = withAlphaFloat(PURPLE, 0.4);
const COLLIDER = ORANGE;
const PICKABLE = PURPLE;
const BG = parseColor('lightgreen');
const LINES = withAlphaFloat(BLACK, 0.1);
const SELECTION = withAlphaFloat(WHITE, 0.5);
const DEFAULT_PALETTE = [TRANSPARENT, WHITE];
const paletteManager = new PaletteManager();
const defaultPalette = paletteManager.add(DEFAULT_PALETTE);
const X = 128;
const Y = 190;

const colors: Dict<number> = {
	cover: COVER,
	collider: COLLIDER,
	pickable: PICKABLE,
};

interface BasePart {
	x: number;
	y: number;
}

interface BoundsPart extends BasePart {
	w: number;
	h: number;
}

interface SpritePart extends BasePart {
	type: 'sprite';
	sprite: string;
}

interface CoverPart extends BoundsPart {
	type: 'cover';
}

interface ColliderPart extends BoundsPart {
	type: 'collider';
}

interface PickablePart extends BasePart {
	type: 'pickable';
}

type Part = SpritePart | CoverPart | ColliderPart | PickablePart;

interface PartEntity {
	name: string;
	parts: Part[];
}

interface EntityData {
	parts?: Part[];
	entities?: PartEntity[];
	colliders?: {
        name: string,
        params: (number | boolean)[]
    }[]; 
}

@Component({
	selector: 'tools-entity',
	templateUrl: 'tools-entity.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ToolsEntity implements OnInit {
	readonly homeIcon = faHome;
	readonly saveIcon = faSave;
	readonly eraserIcon = faEraser;
	readonly trashIcon = faTrash;
	readonly crosshairsIcon = faCrosshairs;
	readonly plusIcon = faPlus;
	readonly mixColliders = COLLIDERS_MIXS;
    selectedCollider = COLLIDERS_MIXS[0].name;
	readonly clipboardIcon = faClipboard;
	colliderChangeable: CollidersChangable[] = [];
	@ViewChild('canvas', { static: true }) canvas!: ElementRef;
	scale = 2;
	name = '';
	drawCenter = true;
	drawSelection = true;
	drawHold = false;
	flipped = false;
	sprites = Object.keys(sprites).filter(key => {
		const s = (sprites as any)[key] as any;
		return !!(s && s.color);
	});
	selectedPart = -1;
	entities: PartEntity[] = [];
	parts: Part[] = [];
	pony = toPalette(decompressPonyString(OFFLINE_PONY), mockPaletteManager);
	private startX = 0;
	private startY = 0;
	constructor(private storage: StorageService) {
	}
	ngOnInit() {
		setPaletteManager(paletteManager);
		loadAndInitSpriteSheets().then(() => this.changed());

		const data = this.load();
		this.parts = compact(data.parts || [this.createSpritePart('apple')]);
		this.entities = compact(data.entities || []);
		if (data.colliders) {
            for (const collider of data.colliders) {
                const ref = this.mixColliders.find(c => c.name === collider.name);
                if (ref) {
                    this.colliderChangeable.push({
                        ref,
                        params: collider.params
                    })
                }
            }
        }
	}
	@HostListener('window:keydown', ['$event'])
	keydown(e: KeyboardEvent) {
		if (!isKeyEventInvalid(e) && this.handleKey(e.code)) {
			e.preventDefault();
		}
	}
	handleKey(keyCode: string) {
		if (keyCode === KeyString.ARROW_UP) {
			this.movePart(0, -1);
		} else if (keyCode === KeyString.ARROW_DOWN) {
			this.movePart(0, 1);
		} else if (keyCode === KeyString.ARROW_LEFT) {
			this.movePart(-1, 0);
		} else if (keyCode === KeyString.ARROW_RIGHT) {
			this.movePart(1, 0);
		} else {
			return false;
		}

		return true;
	}
	mousedown(e: MouseEvent) {
		const canvas = this.canvas.nativeElement as HTMLCanvasElement;
		const { left, top } = canvas.getBoundingClientRect();
		const x = (e.pageX - left) / this.scale - X;
		const y = (e.pageY - top) / this.scale - Y;

		this.selectedPart = findLastIndex(this.parts, p => {
			if (this.drawHold) {
				return p.type === 'pickable';
			} else {
				const bounds = getBounds(p);
				return !!bounds && containsPoint(0, 0, bounds, x, y);
			}
		});

		this.changed();
	}
	drag({ dx, dy, type }: AgDragEvent) {
		const part = this.parts[this.selectedPart];

		if (part) {
			if (type === 'start') {
				this.startX = part.x;
				this.startY = part.y;
			}

			part.x = Math.round(this.startX + dx / this.scale);
			part.y = Math.round(this.startY + dy / this.scale);
		}

		this.changed();
	}
	setEntity(entity: PartEntity | null) {
		if (entity) {
			this.name = entity.name;
			this.parts = entity.parts;
		} else {
			this.name = '';
			this.parts = [];
		}

		this.changed();
	}
	saveEntity() {
		if (this.name) {
			const existing = this.entities.find(e => e.name === this.name);

			if (existing) {
				existing.parts = cloneDeep(this.parts);
			} else {
				this.entities.push({
					name: this.name,
					parts: cloneDeep(this.parts),
				});
			}

			this.changed();
		}
	}
	removeEntity() {
		removeItem(this.entities, this.entities.find(e => e.name === this.name));
		this.changed();
	}
	movePart(dx: number, dy: number) {
		const part = this.parts[this.selectedPart];

		if (part) {
			part.x += dx;
			part.y += dy;
		}

		this.changed();
	}
	changed() {
		requestAnimationFrame(() => this.redraw());
	}
	redraw() {
		const canvas = this.canvas.nativeElement as HTMLCanvasElement;
		const scale = this.scale;
		const width = Math.ceil(canvas.width / scale);
		const height = Math.ceil(canvas.height / scale);

		const draw = (batch: ContextSpriteBatch) => {
			if (this.drawCenter) {
				batch.drawRect(LINES, 0, Y, width, 1);
				batch.drawRect(LINES, X, 0, 1, height);
			}

			this.parts.forEach(p => drawPart(batch, p, X, Y, this.flipped));

			const part = this.parts[this.selectedPart] as Part | undefined;

			if (part) {
				const bounds = getBounds(part);

				if (this.drawSelection && bounds) {
					const sx = X + bounds.x;
					const sy = Y + bounds.y;
					drawOutline(batch, SELECTION, sx - 1, sy - 1, bounds.w + 2, bounds.h + 2);
				}
			}

			for (const collider of this.colliderChangeable) {
                try {
                    const actualCollider = collider.ref.fn(...collider.params)
                    const arr = Array.isArray(actualCollider) ? actualCollider : [actualCollider];
                    for (const collider of arr) {
                        batch.drawRect(COLLIDER_COLOR, X + collider.x, Y + collider.y, collider.w, collider.h);
                    }
                } catch (error) {
                    console.error(error);
                }
            }

			if (this.drawCenter) {
				batch.drawRect(RED, X, Y, 1, 1);
			}
		};

		const buffer = drawCanvas(width, height, sprites.paletteSpriteSheet, BG, batch => {
			if (this.drawHold) {
				const spritePart = this.parts.find(p => p.type === 'sprite') as SpritePart | undefined;
				const pickablePart = this.parts.find(p => p.type === 'pickable') as PickablePart | undefined;

				const holding: Entity | undefined = spritePart && pickablePart && getSprite(spritePart.sprite) ? {
					...createBaseEntity(0, 0, 0, 0),
					...drawMixin(getSprite(spritePart.sprite), -spritePart.x, -spritePart.y),
					...pickable(pickablePart.x, pickablePart.y),
				} : undefined;

				const state = { ...new PonyState(), holding };
				drawPony(batch, this.pony, state, X, Y, defaultDrawPonyOptions());
			} else {
				draw(batch);
			}
		});

		drawBufferScaled(canvas, buffer, scale);

		this.save();
	}
	createSpritePart(sprite: string): SpritePart {
		return {
			type: 'sprite',
			sprite,
			x: 0,
			y: 0,
		};
	}
	createBoundsPart(type: any): CoverPart {
		return {
			type,
			x: 0,
			y: 0,
			w: 10,
			h: 10,
		};
	}
	createPart(type: string): Part {
		switch (type) {
			case 'sprite':
				return this.createSpritePart('apple');
			case 'cover':
			case 'collider':
				return this.createBoundsPart(type);
			case 'pickable':
				return { type, x: 0, y: 0 };
			default:
				throw new Error(`Invalid type (${type})`);
		}
	}
	addPart(type: string) {
		this.parts.push(this.createPart(type));
		this.changed();
	}
	removePart(part: Part) {
		removeItem(this.parts, part);
		this.changed();
	}
	centerPart(part: Part) {
		if (part.type === 'sprite') {
			const sprite = getSprite(part.sprite);
			const color = sprite && sprite.color;

			if (color) {
				part.x = Math.round(-color.ox - color.w / 2);
				part.y = Math.round(-color.oy - color.h / 2);
			}
		}

		this.changed();
	}
	removeCollider(c: CollidersChangable) {
        removeItem(this.colliderChangeable, c);
        this.save();
        this.changed();
    }
    addCollider() {
        const collider = this.mixColliders.find(e => e.name === this.selectedCollider)
        if (!collider) 
            return;

        this.colliderChangeable.push({
            ref: collider,
            params: collider.args.map(c => c.defaultValue)
        })
        this.save();
        this.changed()
    }
    renderFn(collider: CollidersChangable) {
        let template = collider.ref.fnDisplay;
        for (let i = 0; i < collider.ref.args.length; i++) {
            const arg = collider.ref.args[i];
            const value = collider.params[i];
            template = template.replace(`$${arg.name}`, value.toString());
        }
        return template;
    }
    copyClipboard(text: string) {
        writeClipboard(text);
    }
	allCollidersText() {
		const text = ['mixColliders('];
		for (const collider of this.colliderChangeable) {
			text.push(`		...${this.renderFn(collider)},`);
		}
		text.push(`),`);
		return text.join("\n");
	}
	private save() {
		const colliders: {name: string, params: (number | boolean)[]}[] = [];
        for (const {ref, params} of this.colliderChangeable) {
            colliders.push({
                name: ref.name,
                params: params,
            });
        }
        
		this.storage.setJSON('tools-entity', <EntityData>{
			parts: this.parts,
			entities: this.entities,
			colliders
		});
	}
	private load() {
		return this.storage.getJSON<EntityData>('tools-entity', {});
	}
}

function getBounds(part: Part): Rect | undefined {
	if (part.type === 'sprite') {
		const sprite = getSprite(part.sprite);
		const color = sprite && sprite.color;

		if (color) {
			return {
				x: part.x + color.ox,
				y: part.y + color.oy,
				w: color.w,
				h: color.h,
			};
		}
	} else if (part.type === 'cover' || part.type === 'collider') {
		return part;
	}

	return undefined;
}

function getSprite(name: string): PaletteRenderable {
	return (sprites as any)[name];
}

function drawSpritePart(batch: PaletteSpriteBatch, part: SpritePart, px: number, py: number, flipped: boolean) {
	const sprite = getSprite(part.sprite);

	if (!sprite)
		return;


	if (flipped) {
		batch.save();
		batch.scale(-1, 1);
	}

	const cx = px;
	const x = part.x + (flipped ? (cx * -1) : cx);
	const y = py + part.y;
	const palette = paletteManager.addArray(sprite.palettes![0]);

	sprite.shadow && batch.drawSprite(sprite.shadow, SHADOW_COLOR, defaultPalette, x, y);
	sprite.color && batch.drawSprite(sprite.color, WHITE, palette, x, y);

	releasePalette(palette);
	if (flipped) {
		batch.restore();
	}
}

function drawPart(batch: PaletteSpriteBatch, part: Part, x: number, y: number, flipped: boolean) {
	if (part.type === 'sprite') {
		return drawSpritePart(batch, part, x, y, flipped);
	} else if (part.type === 'cover' || part.type === 'collider') {
		return drawOutline(batch, colors[part.type], part.x + x, part.y + y, part.w, part.h);
	} else if (part.type === 'pickable') {
		return drawOutline(batch, colors[part.type], part.x + x, part.y + y, 1, 1);
	} else {
		throw new Error(`Invalid part type (${(part as any).type})`);
	}
}

function drawBufferScaled(canvas: HTMLCanvasElement, buffer: HTMLCanvasElement, scale: number) {
	const context = canvas.getContext('2d')!;
	context.save();
	disableImageSmoothing(context);
	context.scale(scale, scale);
	context.drawImage(buffer, 0, 0);
	context.restore();
}

function drawMixin(sprite: PaletteRenderable, dx: number, dy: number, paletteIndex = 0): EntityPart {
	const bounds = getRenderableBounds(sprite, dx, dy);

	if (SERVER)
		return { bounds: {bounds}, rtBounds: {bounds} };

	const defaultPalette = sprite.shadow && createPaletteForPaletteManager(sprites.defaultPalette);
	const palette = createPaletteForPaletteManager(att(sprite.palettes, paletteIndex));

	return {
		bounds: {bounds}, rtBounds: {bounds},
		draw(this: Entity, batch: PaletteSpriteBatch, options: DrawOptions) {
			const x = toScreenX(this.x + (this.ox || 0)) - dx;
			const y = toScreenYWithZ(this.y + (this.oy || 0), this.z + (this.oz || 0)) - dy;
			const opacity = 1 - 0.6 * (this.coverLifting || 0);

			if (sprite.shadow !== undefined) {
				batch.drawSprite(sprite.shadow, options.shadowColor, defaultPalette, x, y);
			}

			batch.globalAlpha = opacity;

			if (sprite.color !== undefined) {
				batch.drawSprite(sprite.color, WHITE, palette, x, y);
			}

			batch.globalAlpha = 1;
		},
		palettes: compact([defaultPalette, palette]),
	};
}
