import {
	PonyEye, PalettePonyInfo, PaletteSpriteSet, Palette, HeadAnimationFrame,
	Eye, Iris, ColorExtraSets, ExpressionExtra, BodyAnimationFrame, DrawPonyOptions, Muzzle, BodyShadow, DrawOptions,
	NoDraw, PaletteSpriteBatch, defaultDrawOptions, PonyStateFlags, PaletteManager, Matrix2D, HeadAnimationProperties,
	getEyeOpenness, Expression, getMuzzleOpenness, Entity, SwimType, TileType, getClosedMouth,
	EntityEffectLifetime,
} from '../common/interfaces/interfaces';
import { WHITE, SHINES_COLOR, FAR_COLOR, TRANSPARENT, fillToOutlineColor, getTileColor } from '../common/colors';
import { toInt, hasFlag, /*repeat,*/ flatten, point, includes } from '../common/utils';
import * as sprites from '../generated/sprites';
import * as offsets from '../common/offsets';
import { defaultHeadAnimation, defaultBodyFrame, defaultHeadFrame, boopSit, boopLie} from '../common/ponyAnimations';
import { toWorldX, toWorldY } from '../common/positionUtils';
import {
	frontHooves, PONY_WIDTH, PONY_HEIGHT, wings, chestBehind, tails, chest, waistAccessories,
	SLEEVED_ACCESSORIES, blinkFrames, flipIris, claws, Sets, backAccessories, SLEEVED_BACK_ACCESSORIES,
	flipFaceAccessoryType, flipFaceAccessoryPattern,
	NO_MANE_HEAD_ACCESSORIES, NO_EARS_HEAD_ACCESSORIES, backHoovesInFront, frontHoovesInFront, LEG_ACCESSORY_IN_FRONT,
	HAT_ACCESSORY, BATTLE_SADDLE, waistBattleAccessories, waistBattleAccessoriesBehind, HIDEABLE_EAR_HAT_ACCESSORY, FORCE_NO_EARS_HAT_ACCESSORY,
	NO_EAR_MASK_ACCESSORY, FRONT_NECK_ACCESSORIES, SHOW_BACKMANE_HAT_ACCESSORY
} from './ponyUtils';
import { HEAD_ACCESSORY_OFFSETS, EAR_ACCESSORY_OFFSETS, EXTRA_ACCESSORY_OFFSETS } from '../common/offsets';
import { createMat2D, identityMat2D, translateMat2D, copyMat2D, rotateMat2D, scaleMat2D } from '../common/mat2d';
import { nightvisionAdmin } from '../common/entities';
import { addRectSprite, rect } from '../common/rect';
import { darkenForOutline } from '../common/color';
import { getPonyAnimationFrame } from '../common/entities/entityUtils';
import { Season } from '../common/interfaces/commonInterfaces';
import { PonyState } from '../common/ponyHelpers';

type Batch = PaletteSpriteBatch;
type Info = Readonly<PalettePonyInfo>;
type State = Readonly<PonyState>;
type Options = Readonly<DrawPonyOptions>;

const holdingDrawOptions: DrawOptions = {
	...defaultDrawOptions,
	shadowColor: TRANSPARENT,
};

const flashDrawOptionsTemplate: DrawOptions = {
	...defaultDrawOptions,
	shadowColor: TRANSPARENT,
};


function checker(parts: number[]) {
	const set = new Set(parts);
	return (part: number) => set.has(part);
}

function partChecker(parts: number[]) {
	const check = checker(parts);
	return (set: PaletteSpriteSet | undefined) => set !== undefined && !!set.type && check(set.type);
}

const SHADOW_OX = 20;
const SHADOW_OY = 64;
const FAR_OX = -3;
const FAR_OY = -1;
const FAR_WING_OX = -4;
const FAR_WING_OY = 0;

const hasNoMane = checker(NO_MANE_HEAD_ACCESSORIES);
//edit
const hasNoEars = checker(NO_EARS_HEAD_ACCESSORIES);

const sleevedAccessory = partChecker(SLEEVED_ACCESSORIES);
const sleevedBackAccessory = partChecker(SLEEVED_BACK_ACCESSORIES);
const gunAccessory = partChecker(BATTLE_SADDLE);
const legAccessoryInFront = partChecker(LEG_ACCESSORY_IN_FRONT);
const hatAccessory = partChecker(HAT_ACCESSORY);
const noEarHatAccessory = partChecker(HIDEABLE_EAR_HAT_ACCESSORY);
const noForceEarHatAccessory = partChecker(FORCE_NO_EARS_HAT_ACCESSORY);
const noEarMaskAccessory = partChecker(NO_EAR_MASK_ACCESSORY);
const frontNeckAccessory = partChecker(FRONT_NECK_ACCESSORIES);
const showBackmaneHatAccessory = partChecker(SHOW_BACKMANE_HAT_ACCESSORY);
const hideableEarsAccessory = partChecker(HIDEABLE_EAR_HAT_ACCESSORY);

const pointZero = point(0, 0);

const headFlipOffsetX = 35.5;
const headFlipOffsetY = 42;

const headTransform = createMat2D();

function clamp(value: number, min: number, max: number): number {
	return value > min ? (value < max ? value : max) : min;
}

function at<T>(items: T[], index: any): T | undefined {
	// if (DEVELOPMENT) {
	// 	if (items.length === 0) {
	// 		console.warn(`Empty array at: ${getStackLocation(2)} / ${getStackLocation(3)}`);
	// 	} else if (index < 0 || index >= items.length) {
	// 		console.warn(`Index out of range ${index} of 0..${items.length} at: ${getStackLocation(2)} / ${getStackLocation(3)}`);
	// 	}
	// }

	return items[clamp(index | 0, 0, items.length - 1)];
}

function att<T>(items: T[] | undefined, index: any): T | undefined {
	return items && items[clamp(index | 0, 0, items.length - 1)];
}

function atDef<T>(items: T[] | undefined, index: number, def: T): T {
	return (items && items.length > 0 && index >= 0 && index < items.length) ? items[index | 0] : def;
}


function getHeadXY(x: number, y: number, turned: boolean, frame: BodyAnimationFrame, headFrame: HeadAnimationFrame) {
	const headOffset = at(offsets.headOffsets, frame.body)!;
	const headX = x + frame.headX + (headFrame.headX * (turned ? -1 : 1)) + headOffset.x;
	const headY = y + frame.headY + headFrame.headY + headOffset.y;
	return { headX, headY };
}

export function getPonyHeadPosition(state: State, ponyX: number, ponyY: number) {
	const frame = getPonyAnimationFrame(state.animation, state.animationFrame, defaultBodyFrame);
	const headFrame = getPonyAnimationFrame(state.headAnimation || defaultHeadAnimation, state.headAnimationFrame, defaultHeadFrame);
	const baseX = ponyX - PONY_WIDTH / 2;
	const baseY = ponyY - PONY_HEIGHT;
	const x = baseX + frame.bodyX;
	const y = baseY + frame.bodyY;
	const { headX, headY } = getHeadXY(x, y, state.headTurned, frame, headFrame);
	return { x: headX, y: headY };
}

export function createHeadTransform(
	originalTransform: Matrix2D | undefined, headX: number, headY: number, { headTilt, headTurned }: State
) {
	if (originalTransform !== undefined) {
		copyMat2D(headTransform, originalTransform);
	} else {
		identityMat2D(headTransform);
	}

	translateMat2D(headTransform, headTransform, headX + headFlipOffsetX, headY + headFlipOffsetY);

	if (headTilt) {
		rotateMat2D(headTransform, headTransform, headTilt * 0.1);
	}

	scaleMat2D(headTransform, headTransform, headTurned ? -1 : 1, 1);
	translateMat2D(headTransform, headTransform, -headFlipOffsetX, -headFlipOffsetY);
	return headTransform;
}


const defaultShadow: BodyShadow = { frame: 0, offset: 0 };
/*const hairOffsets = [
	0, 0, 0, 0,
	-1, -1, 0, 0,
	0, 0, 0, -1,
	-1, 0, 0, 0,
	0, 0, 0, 0,
	...repeat(100, 0),
]; */

function draw(options: Options, flag: NoDraw) {
	if (TOOLS) {
		return !hasFlag(options.no, flag);
	} else {
		return true;
	}
}

const headOffsetsX = [0, 1, 1, 1, 1, 1, 0];
const headOffsetsY = [0, 0, 1, 1, 0, 0, 0];

let toys: (PaletteSpriteSet | undefined)[] = [];

export function initializeToys(paletteManager: PaletteManager) {
	function set(type: number, pattern: number, colors: number[]): PaletteSpriteSet {
		const palette = [
			TRANSPARENT,
			...flatten(colors.map(color => [color, darkenForOutline(fillToOutlineColor(color))]))
		];

		return { type, pattern, palette: paletteManager.add(palette) };
	}

	toys = [
		undefined,
		// hat
		set(2, 0, [0xffffffff, 0xff2525ff]),
		set(2, 0, [0xffffffff, 0x22ac22ff]),
		set(2, 0, [0xffffffff, 0x2e58f4ff]),
		set(2, 0, [0xffffffff, 0xff71ffff]),
		// snowpony
		set(3, 0, [0xffffffff, 0x000000ff, 0xff9100ff, 0xff0000ff]),
		set(4, 0, [0xffffffff, 0x000000ff, 0xff9100ff, 0xff0000ff]),
		set(4, 0, [0x404040ff, 0xff0000ff, 0x000000ff, 0xff0000ff]),
		// gift
		set(6, 0, [0xcf1717ff, 0xecd132ff]),
		set(6, 0, [0xdfc588ff, 0xe7559bff]),
		set(6, 0, [0x7fc484ff, 0x4a79daff]),
		set(6, 0, [0xe586dfff, 0x9553c1ff]),
		set(6, 0, [0x445b7eff, 0xc8b756ff]), //stable colored
		// hanging thing
		set(5, 0, [0x91622fff, 0xc02455ff, 0x429a51ff, 0xb9c0d8ff, 0xffd94fff, 0xeca242ff]), // bell
		set(7, 0, [0x91622fff, 0xc02455ff, 0x429a51ff, 0xb9c0d8ff, 0xc0ccc4ff]), // mistletoe
		set(17, 0, [0x91622fff, 0xc02455ff, 0x429a51ff, 0x000000ff, 0xe7b86fff, 0x3f1d0fff]), // cookie
		set(10, 0, [0x91622fff, 0xc02455ff, 0x429a51ff, 0x000000ff]), // spider
		// teddy
		set(8, 0, [0xa86230ff, 0xdfbe8bff, TRANSPARENT, TRANSPARENT]), // brown
		set(8, 0, [0xa86230ff, 0xdfbe8bff, 0xffa500ff, 0xffffffff]), // brown angel
		set(8, 0, [0x474444ff, 0x96623eff, TRANSPARENT, TRANSPARENT]), // black
		set(8, 0, [0x474444ff, 0x96623eff, 0xffa500ff, 0xffffffff]), // black angel
		set(9, 1, [0xa86230ff, 0xdfbe8bff, 0xff0000ff, TRANSPARENT, 0xf5f5f5ff]), // brown clothes
		set(9, 1, [0x474444ff, 0x96623eff, 0xff0000ff, TRANSPARENT, 0xf5f5f5ff]), // black clothes
		set(9, 0, [0xdce5edff, 0xffffffff, 0xff0000ff, 0xdfbe8bff, 0x645137ff]), // white santa
		// xmas tree
		set(11, 0, [0x1a9b2fff, 0x56c7ffff, 0xde4d68ff, 0xf1d224ff]),
		set(11, 1, [0x1a9b2fff, 0xf1d224ff, 0x1a9b2fff, 0xde4d68ff]),
		// deer
		set(12, 0, [0x7b4b24ff, 0xcf0e0eff, 0xbfaa8cff]),
		set(16, 0, [0x7b4b24ff, 0xcf0e0eff, 0xbfaa8cff, 0xffffffff, 0x56c7ffff, 0xf1d224ff]),
		// candy horns
		set(13, 0, [0xffffffff, 0xff1b1bff, TRANSPARENT, TRANSPARENT]), // one
		set(13, 0, [0xffffffff, 0xff1b1bff, 0xffffffff, 0xff1b1bff]), // two
		set(13, 0, [0x58df6aff, 0xffffffff, 0x3387e9ff, 0xffffffff]), // two (alt)
		// star
		set(14, 0, [0xffd94fff, 0xeca242ff]),
		// halo
		set(15, 0, [0xffd94fff, 0xeca242ff]),
		// kepler
		set(18, 0, [0x424138ff, 0xffc018ff, 0x415474ff, 0xb3c16aff, 0x666161ff]),
		set(19, 0, [0x424138ff, 0xffc018ff, 0x262626ff, 0xed8900ff]),
		set(20, 0, [0x424138ff, 0xffc018ff, 0xff2626ff, 0xfefeffff]),
		// stuff
		set(21, 0, [0x91622fff, 0xc02455ff, 0x429a51ff, 0xb9c0d8ff, 0xb889bfff, 0xf3b5fcff]), //cap
		set(22, 0, [0x91622fff, 0xc02455ff, 0x429a51ff, 0xb9c0d8ff, 0x59685aff, 0xda8c2fff]), //landmine
		set(23, 0, [0x91622fff, 0xc02455ff, 0x429a51ff, 0xb9c0d8ff, 0x9e9e9eff, 0x303030ff]), //grenade
		set(24, 0, [0x545454ff, 0xffc018ff, 0x181818ff, 0x282828ff, 0x212121ff, 0x1d1d1dff]), //raven
		set(25, 0, [0x161817ff, 0x4d261bff, 0x492e1aff, 0x684f2fff, 0x887f6aff]), //radroach

		set(26, 0, [0xa9a694ff, 0x642f04ff, 0xe68e4aff, 0xbf6936ff, 0x9b4e2eff]), //pumpkin
		set(27, 0, [0xa9a694ff, 0x642f04ff, 0xe68e4aff, 0xbf6936ff, 0x9b4e2eff, 0x551e14ff]), //jacko
		set(28, 0, [0xc8001dff, 0x2e2e2eff, 0xffffffff]), //bloodwing

		set(29, 0, [0xf6a6aaff, 0xbcaf3dff, 0x848f8fff]), //rat gray
		set(29, 0, [0xf6a6aaff, 0x3db42fff, 0x896d50ff]), //rat brown
		set(29, 0, [0xf6a6aaff, 0x69000fff, 0xffffffff]), //rat albino

		set(30, 0, [0xffc255ff, 0xf49744ff, 0xe26b3fff, 0xc54341ff, 0xfff786ff]), //normal phoenix
		set(30, 0, [0x92c049ff, 0x71a448ff, 0x508a42ff, 0x396e41ff, 0xcdfb36ff]), //balefire phoenix
		//cockatrice
		set(31, 0, [0xf15240ff, 0xfce2f6ff, 0xffc71fff, 0xcaaecaff, 0x5a3a66ff]),
		set(32, 0, [0xf15240ff, 0xe7e3cfff, 0xffc71fff, 0x3c8581ff]),
		//skulls
		set(33, 0, [0xcdc9afff, 0xbaad96ff, 0x8a6a65ff, 0x67474aff]),
		set(33, 1, [0xcdc9afff, 0xbaad96ff, 0x8a6a65ff, 0x67474aff, 0x965050ff, 0xc7724bff, 0xf9ad52ff, 0xffdb6eff]),
		//unicorn skulls
		set(34, 0, [0xcdc9afff, 0xbaad96ff, 0x8a6a65ff, 0x67474aff]),
		set(34, 1, [0xcdc9afff, 0xbaad96ff, 0x8a6a65ff, 0x67474aff, 0x965050ff, 0xc7724bff, 0xf9ad52ff, 0xffdb6eff]),
		//spider
		set(35, 0, [0x575851ff, 0x2c2929ff, 0xe65348ff]),
		//candles
		set (36, 0, [0xC09674ff, 0xAC7869ff, 0xDEC381ff, 0x8D595Aff, 0xFFFFFFff, 0xFFDB6Eff, 0xF9AD52ff, 0xC7724Bff]),
		set (36, 1, [0x393346ff, 0x2B2437ff, 0x5D5056ff, 0x1D1824ff, 0xFFFFFFff, 0xFFDB6Eff, 0xF9AD52ff, 0xC7724Bff]),
		set (36, 2, [0xA93443ff, 0x8A243Dff, 0xC44E2Eff, 0x6A1A36ff, 0xFFFFFFff, 0xFFDB6Eff, 0xF9AD52ff, 0xC7724Bff]),
		set (36, 3, [0x34A936ff, 0x248A3Bff, 0x7DC42Eff, 0x1A6A36ff, 0xFFFFFFff, 0xFFDB6Eff, 0xF9AD52ff, 0xC7724Bff]),
		//string lights
		set (37, 0, [0x373534ff, 0xFF7084ff, 0xFFA4B1ff, 0xFFF6F6ff, 0xF0003Aff, 0x7BFF6Fff, 0xB7FFB1ff, 0x00CC47ff]),
		set (37, 1, [0x373534ff, 0xFFE670ff, 0xFFFDA4ff, 0xFFFFECff, 0xF08200ff, 0x6F9AFFff, 0xB1FFF7ff, 0x4140DAff]),
		set (37, 2, [0x373534ff, 0xFF70EEff, 0xFFA4F6ff, 0xFBE2FFff, 0xF00063ff, 0xA86FFFff, 0xE4B1FFff, 0x5E41C7ff]),

		set (38, 0, [0xE4EEFBff, 0xC8D7ECff, 0xB8C9E2ff, 0xA5B7CCff, 0x93A5BAff]), //snow pile
		set (39, 0, [0xFFE85Eff, 0xFBC646ff, 0xE7AF2Bff, 0xA57B18ff]), //star topper
		set (40, 0, [0xB0A294ff, 0x877C71ff, 0x6F655Bff, 0x47413Bff, 0xD9D900ff, 0xAEAE00ff]), //bomb
		set (41, 0, [0x8B4141ff, 0xA35252ff, 0x672F2Fff, 0xD07C7Cff, 0x4B1E27ff, 0xE3D3BFff, 0x8B8072ff]), //meat
		set (42, 0, [0x434343ff, 0x818B96ff, 0xCCB87Cff, 0x30CC30ff, 0x7BBC7Bff, 0x1D781Dff]), //spritebot
		//bloatsprite
		set (43, 0, [0xF8AD12ff, 0xFFC03Eff, 0xE38123ff, 0x8A4F24ff, 0x85867Bff, 0xA6A898ff, 0x9A9B8Bff]),
		set (44, 0, [0x6A8B5Dff, 0x83A774ff, 0x45583Dff, 0x85867Bff, 0xA6A898ff, 0x9A9B8Bff]),

	];
}

let guns: (PaletteSpriteSet | undefined)[] = [];

export function initializeGuns(paletteManager: PaletteManager) {
	function set(type: number, pattern: number, colors: number[]): PaletteSpriteSet {
		const palette = [
			TRANSPARENT,
			...flatten(colors.map(color => [color, darkenForOutline(fillToOutlineColor(color))]))
		];

		return { type, pattern, palette: paletteManager.add(palette) };
	}

	guns = [
		// assult rifle
		set(0, 0,  [0x686a52ff, 0x28281fff, 0x846c34ff, 0x393833ff, 0x686a52ff]), //assult rifle
		set(1, 0,  [0x583d2cff, 0x282b28ff, 0x191b19ff, 0x6b6766ff, 0x1f221eff, 0x393d38ff]), //shotgun
		set(2, 0,  [0x472717ff, 0x626162ff, 0x282728ff]), //rifle
		set(3, 0,  [0x774a47ff, 0x636262ff, 0x2f2e2eff]), //rifle
		set(4, 0,  [0x2e2e2eff, 0x404040ff]), //sniper
		set(5, 0,  [0x472717ff, 0x373737ff, 0x333333ff, 0x000000ff, 0xabababff, 0x343906ff]), //gauss
		set(6, 0,  [0x612323ff, 0x5f5f5fff, 0x777777ff, 0xcbd133ff]), //machinegun
		set(7, 0,  [0x2f2f2fff, 0x272320ff, 0x4c4637ff, 0x34332eff, 0x090706ff, 0x2c2a27ff]), // minigun
		set(8, 0,  [0x7e7e66ff, 0x565d5bff]), //rocket launcher
		set(9, 0,  [0x8f5950ff, 0x4f4746ff, 0x191919ff, 0xb53622ff]), //flame
		set(10, 0, [0xc66b35ff, 0x777473ff, 0x6c5450ff, 0xa13228ff]), //flame big
		set(11, 0, [0x5d5341ff, 0x444544ff, 0x131313ff]), //inci
		set(12, 0, [0x9e6d28ff, 0x495958ff, 0x40433eff, 0xdfc383ff, 0x89c69aff, 0x4aa600ff]), //plasma
		set(13, 0, [0x432011ff, 0x595959ff, 0x0f0f0fff]), //gauss
		set(14, 0, [0x414b50ff, 0x3e5055ff, 0x616871ff, 0x666158ff]), // kakasnikov
		set(15, 0, [0x7f5f4aff, 0x4d4d4dff, 0x171717ff, 0x1e1f21ff]), // genrenad lananca
		set(16, 0, [0x4d4d4dff, 0x2b2b2bff, 0x716563ff, 0xa19796ff, 0x136bffff]), // oilien lobster
		set(17, 0, [0x3d4035ff, 0x4e4e4eff, 0x4f4440ff, 0x494a4eff, 0x030305ff, 0x25221dff, 0x6e674bff, 0xedeeeeff]), // zebeb pewpew
		set(18, 0, [0x3d4035ff, 0x4e4e4eff, 0x4f4440ff, 0x494a4eff, 0x030305ff, 0x25221dff, 0x6e674bff, 0xedeeeeff]), // zebeb pewpew2
		set(19, 0, [0x7b6150ff, 0x5f5b50ff, 0x443e3cff, 0x5f5b50ff, 0xa79c98ff]), // rifle
		set(20, 0, [0x56381eff, 0x40423fff, 0x92948fff]), // ass sault caribean
		set(21, 0, [0x53301fff, 0xc2c0bfff, 0x3c3e3aff, 0x191619ff]), // shotty
		set(22, 0, [0x9e492aff, 0x353128ff, 0xd9d4d0ff, 0x6c6d6fff, 0x626456ff]), //assault rifle replaceament
		set(23, 0, [0xc2c6c3ff, 0x4c4c54ff, 0x3c3c3aff, 0x383c3fff, 0x404145ff, 0x5b5c5eff]), //weird scope
		set(24, 0, [0x424242ff, 0x212121ff, 0x616161ff]), //gauss
		set(25, 0, [0x323d39ff, 0x8b6f30ff, 0x868221ff, 0x595651ff, 0x772823ff]), //imma firin my lazo
		set(26, 0, [0x4d4e48ff, 0x604c38ff, 0x93674cff]), //shotty
		set(27, 0, [0x4e5954ff, 0x553617ff, 0x808681ff, 0x242a24ff, 0x343334ff, 0x34382bff]), //antimaterial scopeless
		set(28, 0, [0x553617ff, 0x232323ff, 0x868585ff]), //wood rifle
		set(29, 0, [0x774a47ff, 0x625f68ff, 0x7a6769ff, 0x414040ff]), //wood rifle2
		set(30, 0, [0x693a35ff, 0x636262ff]), //sniper rifle
		set(31, 0, [0x693a35ff, 0x3f3f3fff, 0x3b4443ff, 0x424347ff]), //ppsh
		set(32, 0, [0x53301fff, 0x322b23ff, 0x454442ff, 0x2f2f31ff, 0x2f3033ff]), //vampyr rifle
		set(33, 0, [0x4e4e4eff, 0x3c3c3cff]), //shotty
		set(34, 0, [0x35322dff, 0x36393cff, 0x747267ff, 0x636458ff, 0x2b2720ff]), //borzar
		set(35, 0, [0x876339ff, 0x685a2fff]), //scrap
		set(36, 0, [0x623727ff, 0x725a4eff, 0x252726ff]), //gun
		set(37, 0, [0x3b3938ff, 0x6c3b25ff, 0x373737ff, 0x514642ff]), //bar
		set(38, 0, [0x7a7878ff, 0x462914ff, 0x1b0e02ff, 0x1e1a18ff, 0x2d2314ff, 0xbc9725ff]), //bear gun brush gun
		set(39, 0, [0x131313ff, 0x424242ff, 0x212121ff]), //stonner
		set(40, 0, [0x774a47ff, 0x131313ff, 0x424242ff, 0x212121ff]), //gun1
		set(41, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //cheeselegs
		set(42, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //korovin
		set(43, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //mp40
		set(44, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //china
		set(45, 0, [0x131313ff, 0x424242ff, 0x212121ff]), //ag206
		set(46, 0, [0x131313ff, 0x424242ff, 0x212121ff]), //lodka
		set(47, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //gun4
		set(48, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //gun5
		set(49, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //avalache
		set(50, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //gun7
		set(51, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //gun8
		set(52, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //gun9
		set(53, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //ak1
		set(54, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //shotgun
		set(55, 0, [0x2a58a1ff, 0x329a80ff, 0x5a3813ff, 0x5a4f13ff, 0x131313ff, 0x424242ff, 0x212121ff, 0x474747ff]), //gauss
		set(56, 0, [0x04ff04ff, 0x131313ff, 0x424242ff, 0x212121ff, 0x090909ff]), //rainboom
		set(57, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //ak2
		set(58, 0, [0x131313ff, 0x424242ff, 0x212121ff]), //beaklaw
		set(59, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //zdrada
		set(60, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //wonderthunder
		set(61, 0, [0x56381eff, 0xbc9725ff, 0x2b1c0bff, 0x131313ff, 0x424242ff, 0x212121ff]), //vdokh
		set(62, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //scavvy
		set(63, 0, [0x56381eff, 0x131313ff, 0x424242ff, 0x212121ff]), //lullaby
		set(64, 0, [0x131313ff, 0x424242ff, 0x212121ff, 0xbbbbbbff, 0x454545ff]), //krylorez
	];
}

const zeroPoint = point(0, 0);
const wakes = [
	{ ox: 21, oy: 60, behind: sprites.pony_wake_4, front: sprites.pony_wake_3 },
	{ ox: 24, oy: 60, behind: sprites.pony_wake_6, front: sprites.pony_wake_5 },
	{ ox: 24, oy: 60, behind: sprites.pony_wake_10, front: sprites.pony_wake_9 },
	{ ox: 18, oy: 51, behind: sprites.pony_wake_8, front: sprites.pony_wake_7 },
	{ ox: 18, oy: 51, behind: sprites.pony_wake_2, front: sprites.pony_wake_1 },
];

// swimming effects of different size; add value per tail
const wakeIndices = [
	0, 3, 2, 3, 3, 2, 3, 0, 3, 3, 3, 2, 4, 3, 2, 2, 0, 2, 2, 2, 3, 3, 2, 3, 3, 2, 2, 3, 4, 4,
	2, 3, 0, 0, 4, 3, 3, 4, 4, 0, 2, 2, 0, 0, 0, 4, 3, 3, 4, 3, 4, 3, 4, 4, 3, 3, 4, 0, 0, 0,
	0, 0, 0, 0
];

function getWakeIndex(info: Info) {
	const tail = info.tail && info.tail.type || 0;
	return wakeIndices[tail];
}


function getWakeColor(swimType: SwimType) {
	switch (swimType) {
		case SwimType.Sewer:
			return getTileColor(TileType.SewerWater, Season.Summer);
		case SwimType.Swamp:
			return getTileColor(TileType.SwampWater, Season.Summer);
		case SwimType.Radioactive:
			return 0x1ad91aff;
	}
	return WHITE;
}

const drawEarAccessoriesBehindManes = [
	3, 4, 5, 10, 11, 12, 13, 18, 20, 21, 22, 25, 35,
	36, 39, 43, 45, 46, 47, 49, 76, 77, 78, 81, 89, 90, 94, 106, 107];
const neckAccessoryPioneerFrameArray = [
	1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
	15, 16, 17, 18, 19, 20, 24, 25, 41, 42, 43, 44, 45, 46, 47, 48
];
const neckAccessoryAboveCape2 = [
	2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 15, 19, 20, 25, 26
];

const masksThatDoNotCoverMouth = [6, 7, 17];
const headAMasksThatCoverMouth = [24, 33, 35, 40, 43, 54, 55, 56, 57, 58, 62];
const maneTypeCase0 = [4, 14, 24];
const maneTypeCase1 = [1, 2, 11, 17, 18, 23];
const maneTypeCase3 = [0, 16, 86];
const maneTypeCase4 = [20, 21, 26, 29, 35, 36, 38, 40, 45, 46];
const maneTypeCase5 = [22, 25];
const behindToyTypes = [41, 42, 43, 49, 50, 51, 52, 53, 54, 55];
const headAccessoriesCoveringEars = [
	21, 22, 23, 24, 25, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40,
	41, 53, 54, 55, 56, 57, 57, 59, 60, 61, 62
];

const transformCache = new Map<number, Float32Array>();

export function drawPony(batch: Batch, info: Info, state: State, ponyX: number, ponyY: number, options: Options) {
	const frame = getPonyAnimationFrame(state.animation, state.animationFrame, defaultBodyFrame);
	const headFrame = getPonyAnimationFrame(state.headAnimation || defaultHeadAnimation,
		state.headAnimationFrame, defaultHeadFrame);
	const headAnimationProperties = (state.headAnimation || defaultHeadAnimation).properties;
	const baseX = ponyX - PONY_WIDTH / 2;
	const baseY = ponyY - PONY_HEIGHT;
	const x = baseX + frame.bodyX;
	const y = baseY + frame.bodyY;
	const body = frame.body;
	const { headX, headY } = getHeadXY(x, y, state.headTurned, frame, headFrame);
	const frontLegOffset = at(offsets.frontLegOffsets, body)!;
	const backLegOffset = at(offsets.backLegOffsets, body)!;
	const wingOffset = at(offsets.wingOffsets, body)!;
	const chestOffset = at(offsets.chestAccessoryOffsets, body)!;
	let chestX = x + chestOffset.x;
	const chestY = y + chestOffset.y;
	const hasFrontNeckAccessory = frontNeckAccessory(info.neckAccessory);

	// waist accessory
	const waistFrame = frame.wing > 2 ? 16 : body;
	const waistOffset = at(offsets.waistAccessoryOffsets, waistFrame)!;
	const hasGun = gunAccessory(info.waistBattleAccessory);
	const gun = att(guns, info.waistGunAccessory !== undefined && info.waistGunAccessory.type);
	//const waistAccessory = info.waistAccessory ? info.waistAccessory.type : -1;
	//const waistAccessoryBack = waistAccessory === 3 || waistAccessory === 7 ;

	const maskType = info.masks ? info.masks.type : -1;
	const headAccessoriesType = info.headAccessory ? info.headAccessory.type : -1;
	const hoodieMask = maskType === 17;
	const useOtherDrawMethod = hasGun || hoodieMask;
	//mlem
	//const chestOffset2 = at(offsetsExtra.chestAccessoryHugeCoatOffsets, body)!;
	//const chestX2 = x + chestOffset2.x;
	//const chestY2 = y + chestOffset2.y;

	// neck accessory


	if (options.size && options.size !== 1) {
		batch.save();
		let sizeMat = transformCache.get(options.size);
		if (!sizeMat) {
			sizeMat = createMat2D();
			scaleMat2D(sizeMat, sizeMat, options.size, options.size);
			transformCache.set(options.size, sizeMat);
		}
		batch.multiplyTransform(sizeMat);
	}

	if (info.chestAccessory ? info.chestAccessory.type === 12 : false) {
		chestX += 10;
	} else if (info.chestAccessory ? info.chestAccessory.type === 13 : false) {
		chestX += 6;
	}

	const shadow = atDef(state.animation.shadow, state.animationFrame, defaultShadow);
	const backOffset = at(offsets.backAccessoryOffsets, body)!;
	const wing = at(wings, state.wingFrameOverride ? state.wingFrameOverride | 0 : frame.wing);
	const wingRight = at(wings, state.wingFrameRightOverride ? state.wingFrameRightOverride | 0 : frame.wing);

	const flipped = options.flipped;

	const headOffset = clamp(state.headTurn, 0, headOffsetsX.length - 1);
	const headOffsetX = headOffsetsX[headOffset];
	const headOffsetY = headOffsetsY[headOffset];

	const headTotalY = headY + headOffsetY;
	const headTransform = createHeadTransform(undefined, headX + headOffsetX, headTotalY, state);
	const headCropY = 42 - ((headTotalY + headFlipOffsetY) - baseY);
	const cropW = 80;
	const cropH = 65;

	const shadowX = baseX + shadow.offset + SHADOW_OX;
	const shadowY = baseY + SHADOW_OY;

	const wake = wakes[getWakeIndex(info)];
	const wakeX = baseX + wake.ox;
	const wakeY = baseY + wake.oy;
	const wakeFrame = Math.floor(options.gameTime * 7 / 1000) % wake.behind.frames.length;
	const swimming = options.swimming;
	const wakeColor = getWakeColor(swimming);
	if (swimming) {
		batch.drawSprite(wake.behind.frames[wakeFrame], wakeColor, info.waterPalette, wakeX, wakeY);
		batch.crop(-40, -70, cropW, cropH);
	}
	// selection
	if (options.selected) {
		const sprite = at(sprites.ponySelections, shadow.frame);
		sprite && batch.drawSprite(sprite, WHITE, info.defaultPalette, shadowX, shadowY);
	}

	// shadow
	if (options.shadow) {
		const sprite = at(sprites.ponyShadows, shadow.frame);
		sprite && batch.drawSprite(sprite, options.shadowColor, info.defaultPalette, shadowX, shadowY);
	}

	// head accessory
	//const bounce = BETA && options.bounce;
	const maneOffsetY = /*bounce ? hairOffsets[state.animationFrame] : */0;
	const maneBehindOffsetY = /*bounce ? hairOffsets[state.animationFrame] : */0;
	const hatOffsetY = maneBehindOffsetY;
	let hatOffset = at(HEAD_ACCESSORY_OFFSETS, info.mane ? info.mane.type : 0)!;
	const hasHatAccessory = hatAccessory(info.headAccessory);
	const hasNoEarHatAccessory = noEarHatAccessory(info.headAccessory);
	const hasNoEarMaskAccessory = noEarMaskAccessory(info.masks);
	const noMane = !info.mane || hasNoMane(info.mane.type);
	//edit
	const noEars = !info.ears || hasNoEars(info.ears.type);

	// temp front layer hat test
	if (hasHatAccessory) {
		hatOffset = zeroPoint;
	}

	if (info.headAccessory !== undefined && info.headAccessory.type === 20) {
		hatOffset = point(0, 1);
	}

	if (info.headAccessory !== undefined && info.headAccessory.type === 47) {
		hatOffset = point(0, 1);
	}

	if (noMane && info.headAccessory !== undefined && info.headAccessory.type === 68) {
		hatOffset = point(1, 1);
	}

	//behind
	//if (!info.matchWaistAccessories && waistAccessoryBack) {
	//	drawSet(batch, waistAccessories[waistFrame], flipped ? info.waistAccessory : info.waistAccessoryRight, x + waistOffset.x, y + waistOffset.y, FAR_COLOR);
	//} else if ((info.matchWaistAccessories && waistAccessoryBack) || !(waistAccessoryBack)) {
	//	drawSet(batch, waistAccessories[waistFrame], flipped ? info.waistAccessory : info.waistAccessoryRight, x - 3 + waistOffset.x, y - 1 + waistOffset.y, FAR_COLOR);
	//}
	drawSet(batch, waistAccessories[waistFrame],
		flipped ? info.waistAccessory : info.waistAccessoryRight, x + waistOffset.x,
		y + waistOffset.y, FAR_COLOR);

	if (draw(options, NoDraw.Behind)) {
		// far wing
		drawSet(batch, flipped ? wing : wingRight,
			info.wings, x + FAR_WING_OX + wingOffset.x,
			y + FAR_WING_OY + wingOffset.y,
			FAR_COLOR);


		batch.save();
		batch.multiplyTransform(headTransform);

		if (swimming) {
			// batch.drawRect(0xffff0066, 0, headCropY, cropW, cropH);
			batch.crop(0, headCropY, cropW, cropH);
		}

		if (noMane) {
			drawSet(batch, sprites.headAccessoriesBehind, info.headAccessory, hatOffset.x,
				hatOffset.y + hatOffsetY, WHITE);
		}
		//edit
		if (noEars) {
			drawSet(batch, sprites.headAccessoriesBehind, info.headAccessory, hatOffset.x,
				hatOffset.y + hatOffsetY, WHITE);
		}

		if (draw(options, NoDraw.FarEar)) {
			const earAccessoryOffset = at(EAR_ACCESSORY_OFFSETS, info.ears && info.ears.type)!;
			drawSet(batch, sprites.earAccessoriesBehind, info.earAccessory, earAccessoryOffset.x,
				earAccessoryOffset.y, WHITE);
		}
	}

	const earsShown = info.showEarsWithHat;
	const hasHideableEars = hideableEarsAccessory(info.headAccessory);
	const hasForceNoEarHatAccessory = noForceEarHatAccessory(info.headAccessory);
	if (draw(options, NoDraw.Body) && draw(options, NoDraw.FarEar) && !hasNoEarMaskAccessory && ((hasHideableEars && earsShown) || !hasHideableEars) && !hasForceNoEarHatAccessory) {
		drawSet(batch, sprites.earsFar, info.ears, 0, 0, draw(options, NoDraw.FarEarShade) ? FAR_COLOR : WHITE);
	}

	const hasShowBackmaneHatAccessory = showBackmaneHatAccessory(info.headAccessory);

	if (draw(options, NoDraw.Behind)) {
		drawSet(batch, sprites.hornsBehind, info.horn, 0, 0, WHITE);

		if (!noMane) {
			drawSet(batch, sprites.headAccessoriesBehind, info.headAccessory, hatOffset.x, hatOffset.y + hatOffsetY, WHITE);
		}

		if (hasHatAccessory) {
			drawSet(batch, sprites.backBehindManes, info.backMane, 0, maneBehindOffsetY, WHITE);
		} else {
			drawSet(batch, sprites.backBehindManes, info.backMane, 0, maneBehindOffsetY, WHITE);
		}

		if (!state.headTurned && !hasShowBackmaneHatAccessory) {
			drawSet(batch, sprites.behindManes, info.mane, 0, maneBehindOffsetY, WHITE);
		}

		batch.restore();

		// chest accessory behind
		drawSet(batch, chestBehind[body], info.chestAccessory, chestX, chestY, WHITE);
	}

	// legs
	const behindX = x + FAR_OX;
	const behindY = y + FAR_OY;
	const backAccessoryType = info.backAccessory ? info.backAccessory.type : -1;
	const backAccNone = backAccessoryType === 0 || backAccessoryType === -1;
	const backAccBow = backAccessoryType === 1;
	const chestAccessoryType = info.chestAccessory ? info.chestAccessory.type : -1;
	const chestAccCoat = (chestAccessoryType === 9) || (chestAccessoryType === 12) || (chestAccessoryType === 13);
	const isChestAccessoryCape = chestAccessoryType === 1;
	const hasChestAndBack = doesSetExist(info.chestAccessory) && doesSetExist(info.backAccessory);
	const hasSleeves = sleevedAccessory(info.chestAccessory);
	const hasBackSleeves = sleevedBackAccessory(info.backAccessory);
	const hasLegAccessoryInFront = legAccessoryInFront(info.frontLegAccessory);
	const hasLegAccessoryInFrontRight = legAccessoryInFront(info.frontLegAccessoryRight);

	const neckAccessory = info.neckAccessory ? info.neckAccessory.type : -1;
	const neckAccessoryPioneer = neckAccessory === 11;
	const neckAccessoryAboveCape = neckAccessoryAboveCape2.includes(neckAccessory);
	const animBoopSit = state.animation === boopSit;
	const animBoopLie = state.animation === boopLie;
	const animBoopSitLie = animBoopSit || animBoopLie;

	const frontBehindX = behindX + frontLegOffset.x + frame.frontFarLegX;
	const frontBehindY = behindY + frontLegOffset.y + frame.frontFarLegY;
	const backBehindX = behindX + backLegOffset.x + frame.backFarLegX;
	const backBehindY = behindY + backLegOffset.y + frame.backFarLegY;
	const wearsPants = info.backAccessory && info.backAccessory.type === 5 ||
	info.backAccessory && info.backAccessory.type === 6;
	const wearsCoat = info.chestAccessory && info.chestAccessory.type === 9;

	// far leg back
	if (draw(options, NoDraw.BackFarLeg)) {
		drawLeg(batch, backBehindX, backBehindY, frame.backFarLeg, sprites.backLegs,
			sprites.backLegHooves, sprites.backLegAccessories,
		flipped ? info.backLegs : info.backLegRight || info.backLegs,
		flipped ? info.backLegAccessory : info.backLegAccessoryRight,
		flipped ? info.backHooves : info.backHoovesRight || info.backHooves, backHoovesInFront, FAR_COLOR,
		undefined, false, 0, 0);
	}

	// far leg front
	if (draw(options, NoDraw.FrontFarLeg)) {
		drawLeg(batch, frontBehindX, frontBehindY, frame.frontFarLeg, sprites.frontLegs,
			frontHooves, sprites.frontLegAccessories,
			flipped ? info.frontLegs : info.frontLegRight || info.frontLegs,
			flipped ? info.frontLegAccessory : info.frontLegAccessoryRight,
			flipped ? info.frontHooves : info.frontHoovesRight || info.frontHooves,
			frontHoovesInFront, FAR_COLOR,undefined, false, 0, 0);
	}

	// far leg back sleeve
	if (draw(options, NoDraw.FarSleeves) && hasBackSleeves) {
		drawSet(batch, at(sprites.backLegSleeves, frame.backFarLeg),
			info.backLegSleeves, backBehindX, backBehindY, FAR_COLOR);
	}

	// far leg front sleeve
	if (draw(options, NoDraw.FarSleeves) && hasSleeves) {
		drawSet(batch, at(sprites.frontLegSleeves, frame.frontFarLeg),
		flipped ? info.sleeveAccessory : info.sleeveAccessoryRight,
		frontBehindX, frontBehindY, FAR_COLOR);
	}

	// far leg accessory in front
	if (draw(options, NoDraw.FrontFarLeg) && (hasLegAccessoryInFront || hasLegAccessoryInFrontRight)) {
		drawSet(batch, at(sprites.frontLegAccessoriesFront, frame.frontFarLeg),
		flipped ? info.frontLegAccessory : info.frontLegAccessoryRight,
		frontBehindX, frontBehindY, FAR_COLOR);
	}

	// far leg front extra
	if (draw(options, NoDraw.FrontFarLeg)) {
		drawSet(batch, at(sprites.frontLegExtraAccessories, frame.frontFarLeg),
		flipped ? info.frontLegExtraAccessory : info.frontLegExtraAccessoryRight,
		frontBehindX, frontBehindY, FAR_COLOR);
	}

	// far leg armor extra top
	if (draw(options, NoDraw.FrontFarLeg)) {
		drawSet(batch, at(sprites.frontLegArmorAccessories, frame.frontFarLeg),
		flipped ? info.frontLegArmorAccessory : info.frontLegArmorAccessoryRight,
		frontBehindX, frontBehindY, FAR_COLOR);
	}

	// far leg armor extra bottom
	if (draw(options, NoDraw.FrontFarLeg)) {
		drawSet(batch, at(sprites.bottomFrontLegArmorAccessories, frame.frontFarLeg),
		flipped ? info.bottomFrontLegArmorAccessory : info.bottomFrontLegArmorAccessoryRight,
		frontBehindX, frontBehindY, FAR_COLOR);
	}

	// far leg armor extra top back
	if (draw(options, NoDraw.BackFarLeg)) {
		drawSet(batch, at(sprites.backLegArmorAccessories, frame.backFarLeg),
		flipped ? info.backLegArmorAccessory : info.backLegArmorAccessoryRight,
		backBehindX, backBehindY, FAR_COLOR);
	}

	// far leg armor extra bottom back
	if (draw(options, NoDraw.BackFarLeg)) {
		drawSet(batch, at(sprites.bottomBackLegArmorAccessories, frame.backFarLeg),
		flipped ? info.bottomBackLegArmorAccessory : info.bottomBackLegArmorAccessoryRight,
		backBehindX, backBehindY, FAR_COLOR);
	}

	// tail
	const tailOffset = at(offsets.tailOffsets, body)!;
	const tailX = x + tailOffset.x;
	const tailY = y + tailOffset.y;
	const tailFrame = hasFlag(state.flags, PonyStateFlags.CurlTail) ? 1 : frame.tail;

	drawSet(batch, at(tails, tailFrame), info.tail, tailX, tailY, WHITE);

	//neck accessory behind
	drawSet(batch, sprites.neckAccessoriesBehind[body], info.neckAccessory, x + (at(offsets.neckAccessoryOffsets, body)!).x, y + (at(offsets.neckAccessoryOffsets, body)!).y, WHITE);

	// tail accessory
	if (draw(options, NoDraw.BackAccessory) && backAccBow) {
		drawSet(batch, backAccessories[body], info.backAccessory, x + backOffset.x, y + backOffset.y, WHITE);
	}
	// body
	if (draw(options, NoDraw.Body) && draw(options, NoDraw.BodyOnly)) {
		drawSet(batch, sprites.body[body], info.body, x, y, WHITE);
	}

	const frontX = x + frontLegOffset.x + frame.frontLegX;
	const frontY = y + frontLegOffset.y + frame.frontLegY;
	const backX = x + backLegOffset.x + frame.backLegX;
	const backY = y + backLegOffset.y + frame.backLegY;
	const cmOffset = at(offsets.cmOffsets, body)!;
	const hooves = (TOOLS && options.useAllHooves) ? sprites.frontLegHooves : frontHooves;
	const neckOffset = at(offsets.neckAccessoryOffsets, body)!;

	// close legs back
	if (draw(options, NoDraw.BackLeg)) {
		drawLeg(
			batch, backX, backY, frame.backLeg, sprites.backLegs, sprites.backLegHooves, sprites.backLegAccessories,
			flipped ? info.backLegRight : info.backLegs, flipped ? info.backLegAccessoryRight : info.backLegAccessory,
			flipped ? info.backHoovesRight : info.backHooves, backHoovesInFront, WHITE,
			info.cmPalette, flipped && !!info.cmFlip, x + cmOffset.x, y + cmOffset.y);
	}

	if ((backAccBow || !hasChestAndBack) && !chestAccCoat) {
		drawSet(batch, sprites.bodyExtrasBehind[body], info.bodyExtras, chestX, chestY, WHITE);
	}
	if (!wearsPants) {
		legsRearArmor(options, batch, frame, info, flipped, backX, backY);
	}

	// back accessory
	if (draw(options, NoDraw.BackAccessory) && !backAccBow) {
		drawSet(batch, backAccessories[body], info.backAccessory, x + backOffset.x, y + backOffset.y, WHITE);
	}
	// close leg back sleeves
	if (draw(options, NoDraw.CloseSleeves) && hasBackSleeves) {
		drawSet(batch, at(sprites.backLegSleeves, frame.backLeg), info.backLegSleeves, backX, backY, WHITE);
	}


	if (wearsPants) {
		legsRearArmor(options, batch, frame, info, flipped, backX, backY);
	}
	//changeling
	if (!chestAccCoat && (backAccNone || backAccBow)) {
		drawSet(batch, sprites.bodyExtrasOptional[body], info.bodyExtras, chestX, chestY, WHITE);
		//drawSet(batch, sprites.bodyExtrasFront[body], info.bodyExtras, chestX, chestY, WHITE);

	}

	// chest accessory
	if (!isChestAccessoryCape && draw(options, NoDraw.Front)) {
		drawSet(batch, chest[body], info.chestAccessory, chestX, chestY, WHITE);
	}

	drawSet(batch, sprites.waistAccessoriesBehind[waistFrame],
		flipped ? info.waistAccessoryRight : info.waistAccessory, x + waistOffset.x,
		y + waistOffset.y, WHITE);
	//behind front leg
	if (!(neckAccessoryPioneer && (includes(neckAccessoryPioneerFrameArray, frame.frontLeg)) && !animBoopSitLie) && !(isChestAccessoryCape && neckAccessoryAboveCape)) {
		drawSet(batch, sprites.neckAccessoriesMiddle[body], info.neckAccessory, x + neckOffset.x, y + neckOffset.y, WHITE);
	}
	/* mlem
	if (!isChestAccessoryCape && draw(options, NoDraw.Front) && !wearsBigCoat) {
		drawSet(batch, chest[body], info.chestAccessory, chestX, chestY, WHITE);
	}
	if (!isChestAccessoryCape && draw(options, NoDraw.Front) && wearsBigCoat) {
		drawSet(batch, chest[body], info.chestAccessory, chestX2, chestY2, WHITE);
	}*/

	// close legs front
	if (draw(options, NoDraw.FrontLeg)) {
		drawLeg(
			batch, frontX, frontY, frame.frontLeg, sprites.frontLegs, hooves, sprites.frontLegAccessories,
			flipped ? info.frontLegRight || info.frontLegs : info.frontLegs,
			flipped ? info.frontLegAccessoryRight : info.frontLegAccessory,
			flipped ? info.frontHoovesRight || info.frontHooves : info.frontHooves, frontHoovesInFront, WHITE,
			undefined, false, 0, 0);
	}

	//robolegs clipping fix
	const sleeveType = info.sleeveAccessory ? info.sleeveAccessory.type : -1;
	const sleeverobocompatible1 = sleeveType === 2 || sleeveType === -1;
	const sleeverobocompatible2 = sleeveType === 3 || sleeveType === -1;
	const frontLegAccessoryType = info.frontLegAccessory ? info.frontLegAccessory.type : -1;
	const roboleg = frontLegAccessoryType === 4;
	if (roboleg && sleeverobocompatible1) {
		if (draw(options, NoDraw.FrontLeg)) {
			drawSet(batch, at(sprites.robolegs1, frame.frontLeg),
			flipped ? info.frontLegAccessoryRight : info.frontLegAccessory, frontX, frontY, WHITE);
			drawSet(batch, at(sprites.robolegs2, frame.frontLeg),
			flipped ? info.frontLegAccessoryRight : info.frontLegAccessory, frontX, frontY, WHITE);
		}
	}
	if (roboleg && (sleeverobocompatible2)) {
		if (draw(options, NoDraw.FrontLeg)) {
			drawSet(batch, at(sprites.robolegs2, frame.frontLeg),
			flipped ? info.frontLegAccessoryRight : info.frontLegAccessory, frontX, frontY, WHITE);
		}
	}

	// close legs front sleeves
	if (draw(options, NoDraw.CloseSleeves) && hasSleeves) {
		drawSet(batch, at(sprites.frontLegSleeves, frame.frontLeg),
		flipped ? info.sleeveAccessoryRight : info.sleeveAccessory, frontX, frontY, WHITE);
	}

	// leg accessory in front
	if (draw(options, NoDraw.FrontLeg) && (hasLegAccessoryInFront || hasLegAccessoryInFrontRight)) {
		drawSet(batch, at(sprites.frontLegAccessoriesFront, frame.frontLeg),
		flipped ? info.frontLegAccessoryRight : info.frontLegAccessory, frontX, frontY, WHITE);
	}

	// close legs front extra
	if (draw(options, NoDraw.FrontLeg)) {
		drawSet(batch, at(sprites.frontLegExtraAccessories, frame.frontLeg),
		flipped ? info.frontLegExtraAccessoryRight : info.frontLegExtraAccessory, frontX, frontY, WHITE);
	}

	// close legs front armor top
	if (draw(options, NoDraw.FrontLeg)) {
		drawSet(batch, at(sprites.frontLegArmorAccessories, frame.frontLeg),
		flipped ? info.frontLegArmorAccessoryRight : info.frontLegArmorAccessory, frontX, frontY, WHITE);
	}

	// close legs front armor bottom
	if (draw(options, NoDraw.FrontLeg)) {
		drawSet(batch, at(sprites.bottomFrontLegArmorAccessories, frame.frontLeg),
		flipped ? info.bottomFrontLegArmorAccessoryRight : info.bottomFrontLegArmorAccessory,
		frontX, frontY, WHITE);
	}


	// back legs masked
	const backLegFramesMasked = [22, 23, 24, 25, 26];
	if (draw(options, NoDraw.BackLeg) && includes(backLegFramesMasked, frame.backLeg)) {
		drawLeg(
			batch, backX, backY, frame.backLeg, sprites.backLegs2, sprites.backLegHooves2, sprites.backLegAccessories2,
			flipped ? info.backLegRight : info.backLegs,
			flipped ? info.backLegAccessoryRight : info.backLegAccessory,
			flipped ? info.backHoovesRight : info.backHooves, backHoovesInFront, WHITE,
			undefined, false, 0, 0);
	}

	if (wearsPants) {
		// close legs front armor bottom back
		if (draw(options, NoDraw.BackLeg)) {
			drawSet(batch, at(sprites.bottomBackLegArmorAccessories, frame.backLeg), flipped ? info.bottomBackLegArmorAccessoryRight : info.bottomBackLegArmorAccessory, backX, backY, WHITE);
		}
	}

	// close legs back sleeves mask
	if (draw(options, NoDraw.CloseSleeves) && hasBackSleeves && includes(backLegFramesMasked, frame.backLeg)) {
		drawSet(batch, at(sprites.backLegSleeves2, frame.backLeg), info.backLegSleeves, backX, backY, WHITE);
	}

	// pants pocket
	if (draw(options, NoDraw.CloseSleeves) && wearsPants && !wearsCoat) {
		drawSet(batch, sprites.backAccessoriesPocket[body], info.backAccessory, x + backOffset.x,
			y + backOffset.y, WHITE);
	}

	// close legs back armor mask
	if (draw(options, NoDraw.BackLeg) && includes(backLegFramesMasked, frame.backLeg)) {
		drawSet(batch, at(sprites.bottomBackLegArmorAccessoriesMask, frame.backLeg),
		flipped ? info.bottomBackLegArmorAccessoryRight : info.bottomBackLegArmorAccessory, backX, backY, WHITE);
	}

	drawSet(batch, waistBattleAccessoriesBehind[waistFrame],
		info.waistBattleAccessory, x + waistOffset.x, y + waistOffset.y, WHITE);

	// in front of front leg
	drawSet(batch, sprites.neckAccessories[body], info.neckAccessory, x + neckOffset.x,
		y + neckOffset.y, WHITE);
	if (neckAccessoryPioneer && (includes(neckAccessoryPioneerFrameArray, frame.frontLeg)) &&
	!animBoopSitLie && !(isChestAccessoryCape && neckAccessoryAboveCape)) {
		drawSet(batch, sprites.neckAccessoriesMiddle[body], info.neckAccessory, x + neckOffset.x,
			y + neckOffset.y, WHITE);
	}
	// chest accessory #1 (cape)
	if (isChestAccessoryCape && draw(options, NoDraw.Front)) {
		drawSet(batch, chest[body], info.chestAccessory, chestX, chestY, WHITE);
	}
	if (isChestAccessoryCape && neckAccessoryAboveCape) {
		drawSet(batch, sprites.neckAccessories[body], info.neckAccessory,
			x + neckOffset.x, y + neckOffset.y, WHITE);
		drawSet(batch, sprites.neckAccessoriesMiddleFixForCape[body], info.neckAccessory,
			x + neckOffset.x, y + neckOffset.y, WHITE);
	}


	drawSet(batch, waistAccessories[waistFrame],
		flipped ? info.waistAccessoryRight : info.waistAccessory, x + waistOffset.x,
		y + waistOffset.y, WHITE);


	if (draw(options, NoDraw.Front)) {
		drawSet(batch, sprites.masksBehindBehind, info.masks, headX, headY, WHITE);
	}
	// head
	const headTurned = state.headTurned;
	const headFlip = headTurned ? !flipped : flipped;
	const headSprite = headFlip ? sprites.head0[frame.head] : sprites.head1[frame.head];



	if (!useOtherDrawMethod) {

		if (gun !== undefined && hasGun) {
			drawSet(batch, sprites.waistGunAccessories[waistFrame], gun, x, y, WHITE);
		} else if (hasGun) {
			drawSet(batch, sprites.waistGunAccessories[waistFrame],
				info.waistGunAccessory, x, y, WHITE);
		}

		drawSet(batch, waistBattleAccessories[waistFrame],
			info.waistBattleAccessory, x + waistOffset.x, y + waistOffset.y, WHITE);

		drawSet(batch, flipped ? wingRight : wing,
			info.wings, x + wingOffset.x, y + wingOffset.y, WHITE);

		if (swimming) {
			batch.clearCrop();
		}
	}

	batch.save();
	batch.multiplyTransform(headTransform);

	if (swimming) {
		//batch.crop(0, headCropY, cropW, cropH);
		const increasedWidth = 70;
		batch.crop(-increasedWidth / 2, headCropY, cropW + increasedWidth, cropH);
	}

	if (headTurned && !hasShowBackmaneHatAccessory) {
		drawSet(batch, sprites.behindManes, info.mane, 0, maneBehindOffsetY, WHITE);
	}

	const extraOffset = at(EXTRA_ACCESSORY_OFFSETS, info.mane && info.mane.type) || pointZero;
	let extraX = extraOffset.x;
	let extraY = extraOffset.y;
	const toy = att(toys, options.toy);
	let inFront = true;

	if (info.headAccessory !== undefined) { // TODO: find better solution instead of using giant switch statement
		switch (info.headAccessory.type) {
			case 20:
			case 47:
			case 23:
			case 24:
			case 41:
			case 62:
			case 59:
			case 60:
			case 61:
			case 63:
				extraX = 0;
				extraY = 3;
				break;
			case 21:
			case 22:
			case 31:
			case 36:
			case 37:
			case 38:
			case 39:
			case 51:
			case 52:
				extraX = 0;
				extraY = 4;
				break;
			case 25:
				extraX = 0;
				extraY = 2;
				break;
			case 26:
			case 27:
				extraX = 0;
				extraY = 8;
				break;
			case 28:
			case 29:
				extraX = 0;
				extraY = 8;
				inFront = false;
				break;
			case 30:
			case 32:
			case 46:
				extraX = -1;
				extraY = 5;
				break;
			case 33:
				extraX = -1;
				extraY = 6;
				break;
			case 34:
			case 42:
			case 43:
			case 53:
			case 54:
			case 57:
				extraX = 0;
				extraY = 6;
				break;
			case 35:
				//	case 61:
				extraX = 0;
				extraY = 5;
				inFront = false;
				break;
			case 40:
				extraX = 0;
				extraY = 8;
				break;
			case 44:
				extraX = -2;
				extraY = 4;
				break;
			case 45:
				extraX = -1;
				extraY = 3;
				break;
			case 48:
			case 49:
			case 50:
				extraY = 4;
				extraX = 0;
				break;
			case 58:
				extraX = 0;
				extraY = 5;
				break;
			case 55:
			case 56:
				extraX = -1;
				extraY = 7;
				break;

		}
	}
	const behindToyTypes = [41, 42, 43];
	const pumpkinToyTypes = [41, 42];
	const cockatriceToyTypes = [49, 50];
	const skullToyTypes = [51, 52, 53, 54, 55];
	const candleToyTypes = [56, 57, 58, 59];
	const stringlightToyTypes = [60, 61, 62];
	const bloatspriteToyType = [68, 69];
	//0
	if (includes(maneTypeCase0, info.mane?.type) &&
		includes(behindToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraY = 0;
	}
	//1
	if (includes(maneTypeCase1, info.mane?.type) &&
		includes(behindToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraY = 1;
	}
	//5
	if (includes(maneTypeCase3, info.mane?.type) && includes(behindToyTypes, options.toy) &&
		!hasNoEarHatAccessory) {
		extraX = -1;
		extraY = 6;
	}
	//special
	if (info.mane?.type === 12 && options.toy === 43 && !hasNoEarHatAccessory) { //bloodwing
		extraX = 3;
		extraY = 0;
	}
	if (info.mane?.type === 12 && includes([41, 42], options.toy) && !hasNoEarHatAccessory) { //pumpkin and jacko
		extraX = 4;
		extraY = 1;
	}
	if (info.mane?.type === 12 && options.toy === 43 && !hasNoEarHatAccessory) { //bloodwing
		extraX = 3;
		extraY = -1;
	}
	if (info.mane?.type === 49 && includes(behindToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraX = -3;
		extraY = 3;
	}

	if (info.mane?.type === 24 && includes(pumpkinToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraX = 0;
		extraY = 1;
	}
	if (includes(maneTypeCase4, info.mane?.type) && options.toy === 43 && !hasNoEarHatAccessory) { //bloodwing
		extraY = 1;
	}
	if (includes(maneTypeCase5, info.mane?.type) && options.toy === 43 && !hasNoEarHatAccessory) { //bloodwing
		extraY = 0;
	}
	if (info.mane?.type === 22 && includes(pumpkinToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraX = 2;
		extraY = 0;
	}
	if (info.mane?.type === 25 && includes(pumpkinToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraY = 1;
	}
	if (includes(maneTypeCase3, info.mane?.type) &&
		includes(cockatriceToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraX = -1;
		extraY = 5;
	}
	if (includes(maneTypeCase3, info.mane?.type) &&
		includes(skullToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraY = 5;
	}
	if (includes(maneTypeCase3, info.mane?.type) &&
		includes(candleToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraX = -2;
		extraY = 5;
	}
	if (includes(maneTypeCase3, info.mane?.type) &&
		includes(stringlightToyTypes, options.toy) && !hasNoEarHatAccessory) {
		extraX = -2;
		extraY = 5;
	}
	if (includes(maneTypeCase3, info.mane?.type) && options.toy === 63 && !hasNoEarHatAccessory) { //snow pile
		extraY = 6;
	}
	if (includes(maneTypeCase3, info.mane?.type) && options.toy === 65 && !hasNoEarHatAccessory) { //bomb
		extraY = 6;
	}
	if (includes(maneTypeCase3, info.mane?.type) && options.toy === 66 && !hasNoEarHatAccessory) { //meat
		extraX = -2;
		extraY = 7;
	}
	if (includes(maneTypeCase3, info.mane?.type) &&
		includes(bloatspriteToyType, options.toy) && !hasNoEarHatAccessory) {
		extraX = -2;
		extraY = 5;
	}
	//const toyType = info.extraAccessory ? info.extraAccessory.type : -1;

	if (toy !== undefined) {
		drawSet(batch, sprites.extraAccessoriesBehind, toy, extraX, extraY, WHITE);
	} else if (options.extra && draw(options, NoDraw.Behind)) {
		drawSet(batch, sprites.extraAccessoriesBehind, info.extraAccessory, extraX, extraY, WHITE);
	}

	let shouldDrawMouthAfterGun = true;

	if ((maskType !== -1 && !includes(masksThatDoNotCoverMouth, maskType)) ||
		headAccessoriesType  !== -1 && includes(headAMasksThatCoverMouth, headAccessoriesType) ||
		info.facialHair) {
		shouldDrawMouthAfterGun = false;
	}

	drawHead(batch, info, 0, 0, headSprite, headSprite, headFrame, headAnimationProperties, state, options,
		headFlip, maneOffsetY, extraX, extraY, inFront, state.headEffects.effects, !hasGun || !shouldDrawMouthAfterGun);
	//drawSet(batch, sprites.headAccessories, info.headAccessory, hatOffset.x, hatOffset.y + hatOffsetY, WHITE);

	//above head neck shields
	if (hasFrontNeckAccessory) {
		batch.restore();
		drawSet(batch, sprites.neckAccessories[body], info.neckAccessory, x + neckOffset.x, y + neckOffset.y, WHITE);
		batch.save();
		batch.multiplyTransform(headTransform);
		if (swimming) {
			//batch.crop(0, headCropY, cropW, cropH);
			const increasedWidth = 70;
			batch.crop(-increasedWidth / 2, headCropY, cropW + increasedWidth, cropH);
		}
	}

	if (toy !== undefined && !shouldDrawToyBehind(options.toy, info.headAccessory?.type)) {
		drawSet(batch, sprites.extraAccessories, toy, extraX, extraY, WHITE);
	} else if (options.extra && draw(options, NoDraw.Front) && inFront) {
		drawSet(batch, sprites.extraAccessories, info.extraAccessory, extraX, extraY, WHITE);
	}

	if (hasHatAccessory) {
		drawSet(batch, sprites.horns, info.horn, 0, 0, WHITE);
	}
	batch.restore();

	if (useOtherDrawMethod) {
		if (gun !== undefined && hasGun) {
			drawSet(batch, sprites.waistGunAccessories[waistFrame], gun, x, y, WHITE);
		} else if (hasGun) {
			drawSet(batch, sprites.waistGunAccessories[waistFrame], info.waistGunAccessory, x, y, WHITE);
		}

		drawSet(batch, waistBattleAccessories[waistFrame], info.waistBattleAccessory, x + waistOffset.x, y + waistOffset.y, WHITE);

		drawSet(batch, flipped ? wingRight : wing, info.wings, x + wingOffset.x, y + wingOffset.y, WHITE);

		/*if (!(hasFrontNeckAccessory || hasMaskAboveSnout || hasHatAboveSnout)) {
			batch.save();
			batch.multiplyTransform(headTransform);
			const { holding, expression } = state;
			drawMouth(batch, info, options, holding, expression, headFrame, headAnimationProperties, 0, 0);
			batch.restore();
		}*/
		if (shouldDrawMouthAfterGun) {
			batch.save();
			batch.multiplyTransform(headTransform);
			const { holding, expression } = state;
			drawMouth(batch, info, options, holding, expression, headFrame,
				headAnimationProperties, 0, 0, state.headEffects.effects);
			batch.restore();
		}

		if (swimming) {
			batch.clearCrop();
			const increasedWidth = 70;
			batch.crop(-increasedWidth / 2, headCropY, cropW + increasedWidth, cropH);
		}

		if (shouldDrawMouthAfterGun) {
			batch.save();
			batch.multiplyTransform(headTransform);
			const { holding, expression } = state;
			drawMouth(batch, info, options, holding, expression, headFrame,
				headAnimationProperties, 0, 0, state.headEffects.effects);
			batch.restore();
		}
		if (swimming) {
			batch.drawSprite(wake.front.frames[wakeFrame], wakeColor, info.waterPalette, wakeX, wakeY);
		}
	} else if (swimming) {
		batch.drawSprite(wake.front.frames[wakeFrame], wakeColor, info.waterPalette, wakeX, wakeY);
	}
	drawEffects(batch, state.bodyEffects.effects, x, y, options);
	if (options.size && options.size !== 1) {
		batch.restore();
	}
}

function legsRearArmor(
	options: DrawPonyOptions, batch: PaletteSpriteBatch, frame: BodyAnimationFrame,
	info: PalettePonyInfo, flipped: boolean, backX: number, backY: number
) {
	// close legs armor top
	if (draw(options, NoDraw.BackLeg)) {
		drawSet(batch, at(sprites.backLegArmorAccessories, frame.backLeg), flipped ? info.backLegArmorAccessoryRight : info.backLegArmorAccessory, backX, backY, WHITE);
	}
	// close legs armor bottom
	if (draw(options, NoDraw.BackLeg)) {
		drawSet(batch, at(sprites.bottomBackLegArmorAccessories, frame.backLeg), flipped ? info.bottomBackLegArmorAccessoryRight : info.bottomBackLegArmorAccessory, backX, backY, WHITE);
	}
}


export function drawHead(
	batch: Batch, info: Info, x: number, y: number, headSprites: ColorExtraSets,
	markings: ColorExtraSets | undefined, headFrame: HeadAnimationFrame,
	animationProperties: HeadAnimationProperties,
	{ blinkFrame, expression, holding, blushColor, drawFaceExtra }: State,
	options: Options, flip: boolean, maneOffsetY: number, extraX: number, extraY: number,
	inFront: boolean, effectEntities: EntityEffectLifetime[], shouldDrawMouth = true
) {

	if (draw(options, NoDraw.Body)) {
		if (draw(options, NoDraw.Head)) {
			drawSet(batch, headSprites, info.head, x, y, WHITE);
		}
		const hasExtraFaceMarkings = info.hasExtraFaceMarkings;
		if ((draw(options, NoDraw.Head)) && hasExtraFaceMarkings) {
			drawSet(batch, markings, info.extraFaceMarkings, x, y, WHITE);
		}

		let eyeLeftBase = -1;
		let eyeRightBase = -1;
		let irisLeft = Iris.Forward;
		let irisRight = Iris.Forward;

		if (expression !== undefined) {
			if (hasFlag(expression.extra, ExpressionExtra.Blush)) {
				batch.drawSprite(sprites.blush, blushColor, info.defaultPalette, x, y);
			}

			eyeLeftBase = expression.left;
			eyeRightBase = expression.right;
			irisLeft = expression.leftIris;
			irisRight = expression.rightIris;

			// make sure eyes are closed if sleeping
			if (hasFlag(expression.extra, ExpressionExtra.Zzz)) {
				if (getEyeOpenness(eyeLeftBase) !== 0) {
					eyeLeftBase = Eye.Closed;
				}

				if (getEyeOpenness(eyeRightBase) !== 0) {
					eyeRightBase = Eye.Closed;
				}
			}
		}

		const eyeRight = getEyeFrame(info.eyeOpennessRight || 1, eyeRightBase, headFrame.right, animationProperties, blinkFrame);
		const eyeLeft = getEyeFrame(info.eyeOpennessLeft || 1, eyeLeftBase, headFrame.left, animationProperties, blinkFrame);
		const eyeFrameLeft = flip ? eyeRight : eyeLeft;
		const eyeFrameRight = flip ? eyeLeft : eyeRight;
		const eyeColorLeft = flip ? info.eyeColorRight : info.eyeColorLeft;
		const eyeColorRight = flip ? info.eyeColorLeft : info.eyeColorRight;
		const eyePaletteLeft = flip ? info.eyePalette : info.eyePaletteLeft;
		const eyePaletteRight = flip ? info.eyePaletteLeft : info.eyePalette;
		const eyeIrisLeft = flip ? flipIris(irisRight) : irisLeft;
		const eyeIrisRight = flip ? flipIris(irisLeft) : irisRight;
		const eyeLeftSprites = sprites.eyeLeft;
		const eyeRightSprites = sprites.eyeRight;

		if (draw(options, NoDraw.Eyes)) {
			drawEye(
				batch, att(at(eyeLeftSprites, eyeFrameLeft), info.eyelashes),
				eyeIrisLeft, info, eyeColorLeft, eyePaletteLeft, x, y);
			drawEye(
				batch, att(at(eyeRightSprites, eyeFrameRight), info.eyelashes),
				eyeIrisRight, info, eyeColorRight, eyePaletteRight, x, y);
		}
	}

	if (draw(options, NoDraw.Front)) {
		drawSet(batch, sprites.facialHairBehind, info.facialHair, x, y, WHITE);
	}

	if (draw(options, NoDraw.Front)) {
		drawSet(batch, sprites.masksBehind, info.masks, x, y, WHITE);
	}

	if (drawFaceExtra !== undefined) {
		drawFaceExtra(batch);
	}

	const faceAccessory = info.faceAccessory;
	let faceAccessoryType = 0;
	let faceAccessoryPattern = 0;
	const faceAccAboveMask = info.faceAccAboveMask;
	const masks = info.masks;
	const maskType = info.masks ? info.masks.type : -1;
	const maskType2 = info.masks ? info.masks.type : 0;
	const maskEarAboveMane = [6, 7];
	let showFaceAcc2 = false;

	if (faceAccessory !== undefined) {
		faceAccessoryType = flip ? flipFaceAccessoryType(faceAccessory.type) : faceAccessory.type;
		faceAccessoryPattern = flip ? flipFaceAccessoryPattern(
			faceAccessoryType, faceAccessory.pattern) : faceAccessory.pattern;
		if (draw(options, NoDraw.FaceAccessory1) && (!faceAccAboveMask ||
			(faceAccAboveMask && !maskType2) || (faceAccAboveMask &&
				includes(masksThatDoNotCoverMouth, maskType))) && !showFaceAcc2) {
			drawTypePattern(
				batch, sprites.faceAccessories, faceAccessoryType, faceAccessoryPattern,
				faceAccessory.palette, faceAccessory.extraPalette, x, y, WHITE);
		} else {
			showFaceAcc2 = true;
		}
	}
	if (shouldDrawMouth) {
		drawMouth(
			batch, info, options, holding, expression, headFrame,
			animationProperties, x, y, effectEntities);
	}

	if (draw(options, NoDraw.Front2)) {
		drawSet(batch, sprites.facialHair, info.facialHair, x, y, WHITE);
	}

	if (masks !== undefined) {
		if (draw(options, NoDraw.Front2)) {
			drawTypePattern(
				batch, sprites.masks, masks.type, masks.pattern,
				masks.palette, masks.extraPalette, x, y, WHITE);
		}
	}

	//face accessory above masks
	if (faceAccessory !== undefined && showFaceAcc2) {
		drawTypePattern(
			batch, sprites.faceAccessories, faceAccessoryType, faceAccessoryPattern,
			faceAccessory.palette, faceAccessory.extraPalette, x, y, WHITE);
	}

	if (draw(options, NoDraw.FrontMane)) {
		drawSet(batch, sprites.backFrontManes, info.backMane, x, y + maneOffsetY, WHITE);
	}

	const hasHatAccessory = hatAccessory(info.headAccessory);
	//const hasNoEarHatAccessory = noEarHatAccessory(info.headAccessory);
	const hasForceNoEarHatAccessory = noForceEarHatAccessory(info.headAccessory);
	const hasNoEarMaskAccessory = noEarMaskAccessory(info.masks);

	if (draw(options, NoDraw.TopMane) && !hasHatAccessory) {
		drawSet(batch, sprites.topManes, info.mane, x, y, WHITE);
	}

	if (draw(options, NoDraw.Front)) {
		drawSet(batch, sprites.horns, info.horn, x, y, WHITE);
	}


	const toy = att(toys, options.toy);
	if (toy !== undefined && shouldDrawToyBehind(options.toy, info.headAccessory?.type)) {
		drawSet(batch, sprites.extraAccessories, toy, extraX, extraY, WHITE);
	} else if (options.extra && draw(options, NoDraw.Front) && inFront) {
		drawSet(batch, sprites.extraAccessories, info.extraAccessory, extraX, extraY, WHITE);
	}

	const earsShown = info.showEarsWithHat;
	const hasHideableEars = hideableEarsAccessory(info.headAccessory);
	if (draw(options, NoDraw.Body) && draw(options, NoDraw.CloseEar) && !options.noEars &&
	!hasNoEarMaskAccessory && !hasForceNoEarHatAccessory && !hasHideableEars) {
		drawSet(batch, sprites.ears, info.ears, x, y, WHITE);
	}

	if (masks !== undefined && includes(maskEarAboveMane, maskType)) {
		drawSet(batch, sprites.masks, info.masks, x, y, WHITE);
	}

	if (faceAccessory !== undefined && draw(options, NoDraw.FaceAccessory2)) {
		drawTypePattern(
			batch, sprites.faceAccessories2, faceAccessoryType, faceAccessoryPattern,
			faceAccessory.palette, faceAccessory.extraPalette, x, y, WHITE);
	}

	const frontEarAccessory = info.mane && !includes(drawEarAccessoriesBehindManes, info.mane.type); // info.earAccessory !== undefined && info.earAccessory.type === 13;
	const earAccessoryOffset = at(EAR_ACCESSORY_OFFSETS, info.ears && info.ears.type)!;
	const earType = info.ears ? info.ears.type : -1;
	const earAccessoryType = info.earAccessory ? info.earAccessory.type : -1;
	const isEarFloppy = (earType === 13) || (earType === 14);
	const isEarAccessoryFixFloppy = (earAccessoryType === 1) || (earAccessoryType === 2) ||
	(earAccessoryType === 3) || (earAccessoryType === 4) || (earAccessoryType === 9) ||
	(earAccessoryType === 15);
	const earAccessoryinFront = earAccessoryType === 18;

	if (!frontEarAccessory && draw(options, NoDraw.Front) && draw(options, NoDraw.CloseEar) &&
	!(isEarAccessoryFixFloppy && isEarFloppy)) {
		drawSet(batch, sprites.earAccessories, info.earAccessory, x + earAccessoryOffset.x,
			y + earAccessoryOffset.y, WHITE);
	} else if (!frontEarAccessory && draw(options, NoDraw.Front) &&
	draw(options, NoDraw.CloseEar) && (isEarFloppy && isEarAccessoryFixFloppy)) {
		//not `else if` as it still checks other flags
		drawSet(batch, sprites.earAccessories, info.earAccessory,
			x + earAccessoryOffset.x, y + earAccessoryOffset.y + 2, WHITE);
	}

	if (draw(options, NoDraw.FrontMane) && !hasHatAccessory) {
		drawSet(batch, sprites.frontManes, info.mane, x, y + maneOffsetY, WHITE);
	}

	if (frontEarAccessory && draw(options, NoDraw.Front) && draw(options, NoDraw.CloseEar) &&
	!(isEarAccessoryFixFloppy && isEarFloppy) || earAccessoryinFront) {
		drawSet(batch, sprites.earAccessories, info.earAccessory, x + earAccessoryOffset.x,
			y + earAccessoryOffset.y, WHITE);
	} else if (frontEarAccessory && draw(options, NoDraw.Front) && draw(options, NoDraw.CloseEar)
		&& (isEarFloppy && isEarAccessoryFixFloppy) || earAccessoryinFront) { //not `else if` as it still checks other flags
		drawSet(batch, sprites.earAccessories, info.earAccessory, x + earAccessoryOffset.x,
			y + earAccessoryOffset.y + 2, WHITE);
	}

	const headAccessory = info.headAccessory;

	if (headAccessory) {
		drawTypePattern(
			batch, sprites.headAccessories, headAccessory.type, headAccessory.pattern,
			headAccessory.palette, headAccessory.extraPalette, x, y, WHITE);
	}

	if (draw(options, NoDraw.Body) && draw(options, NoDraw.CloseEar) && !options.noEars &&
	!hasNoEarMaskAccessory && (hasHideableEars && earsShown) && !hasForceNoEarHatAccessory) {
		drawSet(batch, sprites.ears, info.ears, x, y, WHITE);
	}

	if (frontEarAccessory && draw(options, NoDraw.Front) && draw(options, NoDraw.CloseEar) &&
	!(isEarAccessoryFixFloppy && isEarFloppy) && !options.noEars && !hasNoEarMaskAccessory &&
	(hasHideableEars && earsShown) && !hasForceNoEarHatAccessory) {
		drawSet(batch, sprites.earAccessories,
			info.earAccessory, x + earAccessoryOffset.x, y + earAccessoryOffset.y, WHITE);
	} else if (frontEarAccessory && draw(options, NoDraw.Front) &&
	draw(options, NoDraw.CloseEar) && (isEarFloppy && isEarAccessoryFixFloppy) &&
		!options.noEars && !hasNoEarMaskAccessory && (hasHideableEars && earsShown) &&
		!hasForceNoEarHatAccessory) { //not `else if` as it still checks other flags
		drawSet(batch, sprites.earAccessories, info.earAccessory, x + earAccessoryOffset.x,
			y + earAccessoryOffset.y + 2, WHITE);
	}

	if (headAccessory && hasHideableEars && earsShown) {
		drawTypePattern(
			batch, sprites.headAccessoriesEarsMask, headAccessory.type, headAccessory.pattern,
			headAccessory.palette, headAccessory.extraPalette, x, y, WHITE);
	}
}

function drawMouth(
	batch: Batch, info: Info, options: Options, holding: Entity | undefined,
	expression: Expression | undefined, headFrame: HeadAnimationFrame,
	animationProperties: HeadAnimationProperties, x: number, y: number,
	entityEffects: EntityEffectLifetime[]
) {
	if (draw(options, NoDraw.Body) && draw(options, NoDraw.Nose)) {
		const muzzle = getMouthFrame(!(!holding ||
			(holding && holding.type === nightvisionAdmin.type)), expression, headFrame.mouth,
		info.muzzle, animationProperties);
		const noses = at(sprites.noses, muzzle);
		const nose = att(noses, info.nose && info.nose.type)![0];
		nose.mouth && batch.drawSprite(nose.mouth, WHITE, info.defaultPalette, x, y);

		drawHoldItem(batch, holding, x, y);
		drawEffects(batch, entityEffects, x, y, options);

		drawSet(batch, noses, info.nose, x, y, WHITE);

		if (info.fangs && nose.fangs) {
			batch.drawSprite(nose.fangs, WHITE, info.defaultPalette, x, y);
		}
	}
}

function drawEffects(
	batch: Batch, effectEntities: EntityEffectLifetime[],
	x: number, y: number, options: Options
) {

	for (let i = 0; i < effectEntities.length; i++) {
		const entity = effectEntities[i].entity;
		if (entity.draw) {
			entity.x = toWorldX(x + toInt(entity.pickableX));
			entity.y = toWorldY(y + toInt(entity.pickableY));
			flashDrawOptionsTemplate.gameTime = options.gameTime;
			entity.draw(batch, flashDrawOptionsTemplate);
		}
	}
}

function shouldDrawToyBehind(toy: number, headAccessoriesType?: number) {
	if (includes(behindToyTypes, toy)) {
		if (headAccessoriesType && includes(headAccessoriesCoveringEars, headAccessoriesType)) {
			return false;
		}
		return true;
	}
	return false;
}

function drawHoldItem(batch: Batch, holding: Entity | undefined, x: number, y: number) {
	if (holding !== undefined && holding.draw !== undefined) {
		holding.x = toWorldX(x + toInt(holding.pickableX));
		holding.y = toWorldY(y + toInt(holding.pickableY));
		holding.draw(batch, holdingDrawOptions);
	}
}

function drawLeg(
	batch: Batch, x: number, y: number, frame: number, leg: Sets, hoof: Sets, sock: Sets,
	legSet: PaletteSpriteSet | undefined, sockSet: PaletteSpriteSet | undefined,
	hoofSet: PaletteSpriteSet | undefined, hoovesInFront: boolean[], color: number,
	cmPalette: Palette | undefined, cmFlip: boolean, cmX: number, cmY: number
) {
	const hoofInFront = hoofSet !== undefined && !!hoovesInFront[hoofSet.type];

	drawSet(batch, at(leg, frame), legSet, x, y, color);

	if (!hoofInFront) {
		drawSet(batch, at(hoof, frame), hoofSet, x, y, color);
	}

	// CM
	if (cmPalette !== undefined) {
		const cm = cmFlip ? sprites.cmsFlip : sprites.cms;
		batch.drawSprite(cm, WHITE, cmPalette, cmX, cmY);
	}

	drawSet(batch, at(sock, frame), sockSet, x, y, color);

	if (hoofInFront) {
		const hasClaws = hoofSet && hoofSet.type === 3 && hoof === frontHooves;
		const hasSocks = !!(sockSet && sockSet.type > 0);
		const hoofSprites = (hasClaws && hasSocks) ? claws : hoof;
		drawSet(batch, at(hoofSprites, frame), hoofSet, x, y, color);
	}
}

function getEyeFrame(
	base: Eye, expression: Eye | -1, anim: Eye | -1,
	animationProperties: HeadAnimationProperties, blinkFrame: number
) {
	const frame = expression === -1 ? base : expression;

	if (anim !== -1) {
		if (hasFlag(animationProperties, HeadAnimationProperties.DontIncreaseEyeOpenness)) {
			if (getEyeOpenness(anim) > getEyeOpenness(frame)) {
				return frame;
			}
		}
		return anim;
	}

	const blink = blinkFrames[frame];

	if (blinkFrame > 1 && blink) {
		const frameOffset = 6 - blinkFrame;

		if (frameOffset < blink.length) {
			return blink[blink.length - frameOffset - 1];
		}
	}

	return frame;
}

function getMouthFrame(holding: boolean, expression: Expression | undefined,
	headFrameMuzzle: Muzzle | -1, currentMuzzle: Muzzle | undefined,
	properties: HeadAnimationProperties
) {
	if (holding) {
		if (expression) {
			return getClosedMouth(expression.muzzle);
		  } else if (currentMuzzle) {
			return getClosedMouth(currentMuzzle);
		  } else {
			return Muzzle.Neutral;
		  }
	}

	let applyMuzzle = currentMuzzle;
	if (expression) {
		applyMuzzle = expression.muzzle;
	}

	if (headFrameMuzzle !== -1) {
		if (applyMuzzle) {
			if (hasFlag(properties, HeadAnimationProperties.DontChangeMouth)) {
				return applyMuzzle;
			} else if (hasFlag(properties, HeadAnimationProperties.DontDecreaseMouthOpenness)) {
				if (getMuzzleOpenness(headFrameMuzzle) < getMuzzleOpenness(applyMuzzle)) {
					return applyMuzzle;
				}
			}
		}
		return headFrameMuzzle;
	}

	return applyMuzzle;
}

function drawEye(
	batch: Batch, eye: PonyEye | undefined, iris: Iris, info: Info, palette: Palette | undefined,
	eyePalette: Palette, x: number, y: number
) {
	if (eye !== undefined) {
		if (info.eyeshadow === true) {
			eye.shadow && batch.drawSprite(eye.shadow, WHITE, info.eyeshadowColor, x, y);
			eye.shine && batch.drawSprite(eye.shine, SHINES_COLOR, info.defaultPalette, x, y);
		}

		eye.base && batch.drawSprite(eye.base, WHITE, eyePalette, x, y);
		const sprite = at(eye.irises, iris);
		sprite && batch.drawSprite(sprite, WHITE, palette, x, y);
	}
}

function drawSet(
	batch: Batch, sprites: ColorExtraSets, set: PaletteSpriteSet | undefined,
	x: number, y: number, tint: number
) {
	if (set !== undefined) {
		const patterns = att(sprites, set.type);

		if (patterns !== undefined) {
			const patternSprite = at(patterns, set.pattern);

			if (patternSprite !== undefined) {
				batch.drawSprite(patternSprite.color, tint, set.palette, x, y);
			}
		}
	}
}

function drawTypePattern(
	batch: Batch, sprites: ColorExtraSets, type: number, pattern: number, palette: Palette,
	extraPalette: Palette | undefined, x: number, y: number, tint: number
) {
	const patterns = att(sprites, type);

	if (patterns !== undefined) {
		const patternSprite = at(patterns, pattern);

		if (patternSprite !== undefined) {
			batch.drawSprite(patternSprite.color, tint, palette, x, y);

			if (patternSprite.extra !== undefined && extraPalette !== undefined) {
				batch.drawSprite(patternSprite.extra, WHITE, extraPalette, x, y);
			}
		}
	}
}

function doesSetExist(set: PaletteSpriteSet | undefined) {
	return set ? !!set.type : false;
}

export function drawToy(batch: PaletteSpriteBatch, toyIndex: number, bufferSize: number) {
	const toy = att(toys, toyIndex);

	if (toy) {
		const accessories = [sprites.extraAccessories, sprites.extraAccessoriesBehind];
		for (const accessory of accessories) {
			const patterns = att(accessory, toy.type);
			if (patterns !== undefined) {
				const patternSprite = at(patterns, toy.pattern);

				if (patternSprite !== undefined) {
					const bounds = rect(0, 0, 0, 0);
					addRectSprite(bounds, patternSprite.color);
					addRectSprite(bounds, patternSprite.extra);

					if (patternSprite.colorMany) {
						patternSprite.colorMany.forEach(c => addRectSprite(bounds, c));
					}

					const offset = point(0, 0);
					switch (toyIndex) {
						case 13:
						case 14:
						case 15:
						case 16:
						case 36:
						case 37:
							offset.x = 7;
							break;
						case 38:
							offset.x = 7;
							offset.y = 1;
							break;
						case 39:
							offset.x = 2;
							offset.y = 5;
							break;

					}

					const x = Math.round((bufferSize - bounds.w) / 2 - bounds.x) + offset.x;
					const y = Math.round((bufferSize - bounds.h) / 2 - bounds.y) + offset.y;

					if (patternSprite.colorMany) {
						for (const color of patternSprite.colorMany) {
							batch.drawSprite(color, WHITE, toy.palette, x, y);
						}
					} else {
						batch.drawSprite(patternSprite.color, WHITE, toy.palette, x, y);
					}
				}
			}
		}
	}
}
