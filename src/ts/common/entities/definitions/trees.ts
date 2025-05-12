import * as sprites from '../../../generated/sprites';
import { compact, flatten, times } from 'lodash';
import { WHITE } from '../../colors';
import { tileHeight, tileWidth } from '../../constants';
import { PaletteRenderable, Rect, MixinEntity, Entity,
	CreateEntityMethod, ServerFlags, EntityFlags } from '../../interfaces/interfaces';
import { rect } from '../../rect';
import { mixCover, mixServerFlags, mixMinimap, mixDrawSeasonal,
	mixOrder, mixFlags, mixColliderRounded, mixLight, mixLightSprite } from '../mixins';
import { registerMix, n, doodad } from '../register';
import { spider } from './critters';

interface TreeVariant {
	stump: PaletteRenderable;
	stumpWinter?: PaletteRenderable;
	trunk?: PaletteRenderable;
	trunkWinter?: PaletteRenderable;
	crown: PaletteRenderable;
	crownWinter: PaletteRenderable;
	webX?: number;
	webY?: number;
	spiderHeight?: number;
	palette?: number;
	paletteWinter?: number;
	paletteAutumn?: number;
	paletteSpring?: number;
}

interface TreeParams {
	variants: TreeVariant[];
	cover: Rect;
	stumpCollider?: MixinEntity;
	trunkCollider?: MixinEntity;
	crownCollider?: MixinEntity;
}

type CreateTreeMethod = (x: number, y: number, v: number,
	hasWeb?: boolean, hasSpider?: boolean) => Entity[];

function createTree(
	name: string, offsetX: number, offsetY: number, crownOffset: number,
	{ cover, stumpCollider, trunkCollider, crownCollider, variants }: TreeParams,
): [CreateTreeMethod, CreateEntityMethod[],
	(CreateEntityMethod | undefined)[], CreateEntityMethod[]] {
	const trunkCover: MixinEntity = base => base.rtBounds.coverBounds = cover;
	const crownCover = mixCover(cover.x, cover.y - crownOffset, cover.w, cover.h);
	const crownFlags = mixServerFlags(ServerFlags.TreeCrown);
	const crownMinimap = mixMinimap(0x386c4fff, rect(-1, -1, 3, 3), 2);

	const stumps = variants.map((v, i) => v.stump && registerMix(n(`${name}-stump-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.palette || 0 },
			spring: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.paletteSpring || 0 },
			autumn: { sprite: v.stump, dx: offsetX,
				dy: offsetY, palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.stumpWinter || v.stump,
				dx: offsetX, dy: offsetY, palette: v.paletteWinter || v.palette || 0 },
		}),
		stumpCollider,
		mixOrder(1)));

	const stumpsTall = variants.map((v, i) => v.stump && registerMix(n(`${name}-stump-tall-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.palette || 0 },
			spring: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.paletteSpring || 0 },
			autumn: { sprite: v.stump,
				dx: offsetX, dy: offsetY, palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.stumpWinter || v.stump,
				dx: offsetX, dy: offsetY, palette: v.paletteWinter || v.palette || 0 },
		}),
		trunkCollider,
		mixOrder(1)));

	const trunks = variants.map((v, i) => v.trunk && registerMix(n(`${name}-trunk-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.trunk, dx: offsetX, dy: offsetY, palette: v.palette || 0 },
			spring: { sprite: v.trunk, dx: offsetX, dy: offsetY, palette: v.paletteSpring || 0 },
			autumn: { sprite: v.trunk, dx: offsetX, dy: offsetY,
				 palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.trunkWinter || v.trunk, dx: offsetX, dy: offsetY,
				palette: v.paletteWinter || v.palette || 0 },
		}),
		trunkCover,
		mixFlags(EntityFlags.SeeThrough),
		mixOrder(2)));

	const crowns = variants.map((v, i) => v.crown && registerMix(n(`${name}-crown-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.crown, dx: offsetX, dy: offsetY + crownOffset,
				 palette: v.palette || 0 },
			autumn: { sprite: v.crown, dx: offsetX, dy: offsetY + crownOffset,
				palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.crownWinter || v.crown || v.crown,
				dx: offsetX, dy: offsetY + crownOffset,
				palette: v.paletteWinter || v.palette || 0 },
			spring: { sprite: v.crown, dx: offsetX, dy: offsetY + crownOffset,
				palette: v.paletteSpring || 0 },
		}),
		mixFlags(EntityFlags.SeeThrough), mixOrder(3),
		crownCollider, crownCover, crownFlags, crownMinimap));

	const trees = variants.map((v, i) => ({
		stump: stumps[i],
		stumpTall: stumpsTall[i],
		trunk: trunks[i],
		crown: crowns[i],
		webX: v.webX,
		webY: v.webY,
		spiderHeight: v.spiderHeight,
	}));

	function tree(x: number, y: number, v?: number,
		hasWeb?: boolean, hasSpider?: boolean): Entity[] {
		const { stumpTall, trunk, crown, webX, webY, spiderHeight } = trees[v || 0];

		return compact([
			stumpTall && stumpTall(x, y),
			trunk && trunk(x, y),
			crown && crown(x, y + (crownOffset / tileHeight)),
			hasWeb ? web(x + (webX! / tileWidth), y + (webY! / tileHeight)) : undefined,
			hasSpider ? spider(x - 1, y + 0.3,
				{ height: spiderHeight!, time: Math.random() * 100 }) : undefined,
		]);
	}

	return [tree, stumps, trunks, crowns];
}


const stumpsTall = false;
//const multicolPals = [0, 1];
const treeAutumnPals = [2, 3, 4];

export const web = doodad(n('web'), sprites.web, -6, 39, 0,
	mixFlags(EntityFlags.SeeThrough),
	mixCover(-50, -135, 0, 0));

export const xmasLight = registerMix(n('xmas-light'), mixLight(0x926923ff, 0, 0, 50, 50));


const tree1Options = { sprite: sprites.tree_1, dx: 5, dy: 9 };
const tree2Options = { sprite: sprites.tree_2, dx: 10, dy: 32 };
const tree3Options = { sprite: sprites.tree_3, dx: 21, dy: 59 };

export const trees1 = times(3, i => registerMix(n(`tree1-${i}`),
	mixDrawSeasonal({
		summer: { ...tree1Options, palette: 0 },
		autumn: { ...tree1Options, palette: treeAutumnPals[i] },
		winter: { ...tree1Options, palette: 1 },
	})));

export const trees2 = times(3, i => registerMix(n(`tree2-${i}`),
	mixDrawSeasonal({
		summer: { ...tree2Options, palette: 0 },
		autumn: { ...tree2Options, palette: treeAutumnPals[i] },
		winter: { sprite: sprites.tree_winter_2, dx: 10, dy: 32 },
	})));

export const trees3 = times(3, i => registerMix(n(`tree3-${i}`),
	mixDrawSeasonal({
		summer: { ...tree3Options, palette: 0 },
		autumn: { ...tree3Options, palette: treeAutumnPals[i] },
		winter: { sprite: sprites.tree_winter_3, dx: 21, dy: 59 },
	}),
	mixColliderRounded(-3, -3, 6, 6, 6)));

export const tree1 = trees1[0];
export const tree2 = trees2[0];
export const tree3 = trees3[0];

export const [tree4, [tree4Stump]] = createTree(n('tree4'), 31, 86, 0, {
	stumpCollider: mixColliderRounded(-8, 3, 17, 12, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-8, 3, 17, 12, 7),
	cover: rect(-20, -77, 0, 0),
	variants: times(3, i =>
		({
			stump: sprites.tree_4Stump0,
			stumpWinter: sprites.tree_winter_4Stump0,
			crown: sprites.tree_4Crown0_0,
			crownWinter: sprites.tree_winter_4Crown0_0,
			palette: 0,
			paletteAutumn: treeAutumnPals[i],
			paletteWinter: 0,
			paletteSpring: 3,
		})),
});

export const [tree5, [tree5Stump1, tree5Stump2]] = createTree(n('tree5'), 43, 120, 0, {
	stumpCollider: mixColliderRounded(-16, -4, 24, 12, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-16, -4, 24, 12, 7),
	cover: rect(-30, -106, 0, 0),
	variants: [
		{
			stump: sprites.tree_5Stump0,
			stumpWinter: sprites.tree_winter_5Stump0,
			crown: sprites.tree_5Crown0_0,
			crownWinter: sprites.tree_winter_5Crown0_0,
			palette: 0, paletteWinter: 0, paletteSpring: 2,
		},
		{
			stump: sprites.tree_5Stump0,
			stumpWinter: sprites.tree_winter_5Stump0,
			crown: sprites.tree_5Crown0_0,
			crownWinter: sprites.tree_winter_5Crown0_0,
			palette: 0, paletteWinter: 0, paletteSpring: 5,
		},
	]
});


export const [tree7, [tree7Stump]] = createTree(n('tree7'), 31, 86, 0, {
	stumpCollider: mixColliderRounded(-8, 3, 14, 12, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-8, 3, 14, 12, 7),
	cover: rect(-20, -77, 0, 0),
	variants: times(3, i =>
		({
			stump: sprites.tree_7Stump0,
			stumpWinter: sprites.tree_winter_4Stump0,
			crown: sprites.tree_7Crown0_0,
			crownWinter: sprites.tree_winter_4Crown0_0,
			palette: 0,
			paletteAutumn: treeAutumnPals[i],
			paletteWinter: 0, paletteSpring: 1,
		})),
});

export const [tree8, [tree8Stump]] = createTree(n('tree8'), 43, 120, 0, {
	stumpCollider: mixColliderRounded(-16, -4, 24, 12, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-16, -4, 24, 12, 7),
	cover: rect(-30, -106, 0, 0),
	variants: times(3, i =>
		({
			stump: sprites.tree_8Stump0,
			stumpWinter: sprites.tree_winter_8Stump0,
			crown: sprites.tree_8Crown0_0,
			crownWinter: sprites.tree_winter_8Crown0_0,
			palette: 0,
			paletteAutumn: treeAutumnPals[i],
			paletteWinter: 0, paletteSpring: 1,
		})),
});

export const [tree, [treeStump1, treeStump2]] = createTree(n('tree'), 80, 162, 30, {
	stumpCollider: mixColliderRounded(-16, -1, 32, 18, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-16, -1, 32, 18, 7),
	cover: rect(-50, -135, 0, 0),
	variants: flatten(times(3, i => [
		{
			stump: sprites.tree_6Stump0,
			stumpWinter: sprites.tree_6StumpWinter0,
			trunk: sprites.tree_6Trunk0,
			trunkWinter: sprites.tree_6Trunk0,
			crown: sprites.tree_6Crown0_0,
			crownWinter: sprites.tree_6Crown0_0,
			webX: 0, webY: 0, spiderHeight: 19,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
			paletteSpring: 5,
		},
		{
			stump: sprites.tree_6Stump1,
			stumpWinter: sprites.tree_6StumpWinter1,
			trunk: sprites.tree_6Trunk1,
			trunkWinter: sprites.tree_6Trunk1,
			crown: sprites.tree_6Crown0_1,
			crownWinter: sprites.tree_6Crown0_1,
			webX: -2, webY: 0, spiderHeight: 19,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
			paletteSpring: 5,
		},
		{
			stump: sprites.tree_6Stump0,
			stumpWinter: sprites.tree_6StumpWinter0,
			trunk: sprites.tree_6Trunk0,
			trunkWinter: sprites.tree_6Trunk0,
			crown: sprites.tree_6Crown1_0,
			crownWinter: sprites.tree_6Crown1_0,
			webX: 0, webY: -4, spiderHeight: 27,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
			paletteSpring: 5,
		},
		{
			stump: sprites.tree_6Stump1,
			stumpWinter: sprites.tree_6StumpWinter1,
			trunk: sprites.tree_6Trunk1,
			trunkWinter: sprites.tree_6Trunk1,
			crown: sprites.tree_6Crown1_1,
			crownWinter: sprites.tree_6Crown1_1,
			webX: -2, webY: -4, spiderHeight: 27,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
			paletteSpring: 5,
		},
	]))
});

const pine1Options = { sprite: sprites.pine_1, dx: 7, dy: 18 };
const pine2Options = { sprite: sprites.pine_2, dx: 10, dy: 35 };

export const pine1 = registerMix(n('pine1'),
	mixDrawSeasonal({
		summer: { ...pine1Options, palette: 0 },
		winter: { ...pine1Options, palette: 0 },
		spring: { ...pine1Options, palette: 1 },
	}));

export const pine2 = registerMix(n('pine2'),
	mixDrawSeasonal({
		summer: { ...pine2Options, palette: 0 },
		winter: { ...pine2Options, palette: 0 },
		spring: { ...pine2Options, palette: 1 },
	}),
	mixColliderRounded(-3, -2, 6, 4, 7));

export const [pine3, [pine3Stump]] = createTree(n('pine3'), 25, 68, 0, {
	stumpCollider: mixColliderRounded(-8, -4, 16, 16, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-14, -4, 29, 16, 7),
	cover: rect(-17, -41, 0, 0),
	variants: [
		{
			stump: sprites.pine_3Stump0,
			stumpWinter: sprites.pine_winter_3Stump0,
			crown: sprites.pine_3Crown0_0,
			crownWinter: sprites.pine_winter_3Crown0_0,
			palette: 0, paletteWinter: 1, paletteSpring: 1,
		},
	]
});

export const [pine4, [pine4Stump]] = createTree(n('pine4'), 41, 104, 0, {
	stumpCollider: mixColliderRounded(-8, -4, 16, 14, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-8, -4, 16, 14, 7),
	cover: rect(-23, -68, 0, 0),
	variants: [
		{
			stump: sprites.pine_4Stump0,
			stumpWinter: sprites.pine_winter_4Stump0,
			crown: sprites.pine_4Crown0_0,
			crownWinter: sprites.pine_winter_4Crown0_0,
			palette: 0, paletteWinter: 1, paletteSpring: 1,
		},
	]
});

export const [pine5, [pine5Stump]] = createTree(n('pine5'), 53, 136, 0, {
	stumpCollider: mixColliderRounded(-4, -8, 16, 16, 7, stumpsTall),
	trunkCollider: mixColliderRounded(-4, -8, 16, 16, 7),
	cover: rect(-38, -95, 0, 0),
	variants: [
		{
			stump: sprites.pine_5Stump0,
			stumpWinter: sprites.pine_winter_5Stump0,
			crown: sprites.pine_5Crown0_0,
			crownWinter: sprites.pine_winter_5Crown0_0,
			palette: 0, paletteWinter: 1, paletteSpring: 1,
		},
	]
});

/*const xmasCrown: ColorShadow = {
	color: sprites.christmastree.color,
	shadow: sprites.pine_6Crown0_0.shadow,
	palettes: sprites.christmastree.palettes,
};*/

export const [pine, [pineStump1, pineStump2]] = createTree(n('pine'), 75, 218, 0, {
	stumpCollider: mixColliderRounded(-12, -6, 24, 20, 7, stumpsTall),
	crownCollider: mixColliderRounded(-10, -4, 20, 16, 7),
	cover: rect(-20, -120, 0, 0),
	variants: [
		{
			stump: sprites.pine_6Stump0,
			stumpWinter: sprites.pine_winter_6Stump0,
			crown: sprites.pine_6Crown0_0,
			crownWinter: sprites.pine_winter_6Crown0_0,
			palette: 0, paletteWinter: 1, paletteSpring: 2,
		},
		{
			stump: sprites.pine_6Stump0,
			stumpWinter: sprites.pine_winter_6Stump0,
			crown: sprites.pine_6Crown0_0,
			crownWinter: sprites.pine_winter_6Crown0_0,
			palette: 1, paletteWinter: 1, paletteSpring: 3,
		},
	]
});


export const xmasTree = doodad(n('xmasTree'), sprites.xmastree, 68, 179, 0,
	mixCover(-55, -166, 106, 150), mixColliderRounded(-77, -45, 155, 46, 7),
	mixLightSprite(sprites.xmastree_lights, 0xecd370ff, 68, 179));
export const xmasTreeStump = doodad(n('xmasTreeStump'), sprites.xmastree_stump, 17, 5, 0);

export const xmasTreeStable = doodad(n('xmasTreeStable'), sprites.xmastree_stable, 41, 95, 0,
	mixColliderRounded(-43, -4, 85, 25, 6),
	mixCover(-23, -68, 0, 0),
	mixFlags(EntityFlags.SeeThrough),
	mixLightSprite(sprites.stablexmastree, WHITE, 41, 95));
//	mixLights(
//	lights(0x446a27ff, 0, 0, 128, 128),
//	lights(0xff5e63ff, -24, -57, 150, 150),
//	lights(0x446a27ff, 0, 0, 128, 128),
//	lights(0x5e5effff, 27, -5, 10, 10)));
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)

export const xmasTreeStableStump = doodad(n('xmasTreeStableStump'),
	sprites.xmastree_stable_stump, 10, 5, 0);
