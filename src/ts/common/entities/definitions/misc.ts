import * as sprites from '../../../generated/sprites';
import { EntityFlags, InteractAction } from '../../interfaces/interfaces';
import { mixPickable, mixFlags, AnimatedRenderable1, mixAnimation, mixInteract, mixInteractAction, mixLight, mixLightSprite, mixOrder, mixInteractAt, mixColliderRect } from '../mixins';
import { collectable, doodad, n, registerMix } from '../register';

export const pan = doodad(n('pan'), sprites.wepmel$blunt_pan, 0, 0, 0, mixPickable(15, 40));
export const pan1 = doodad(n('pan1'), sprites.wepmel$blunt_pan2flip, 9, 27, 0, mixPickable(18, 64), mixFlags(EntityFlags.StaticY));
export const pan2 = doodad(n('pan2'), sprites.wepmel$blunt_pan2, 9, 27, 0, mixPickable(25, 64), mixFlags(EntityFlags.StaticY));
export const wrench = doodad(n('wrench'), sprites.wepmel$blunt_wrench, 0, 0, 0, mixPickable(18, 40));

export const cigar1 = doodad(n('cigar1'), sprites.cigar1, 0, 0, 0, mixPickable(24, 41), mixFlags(EntityFlags.Usable));

export const cigar2 = registerMix(n('cigar2'),
	mixAnimation(sprites.cigar2, 10, 0, 0),
	mixPickable(22, 21),
	mixLightSprite(sprites.light_cigar2, 0x656565ff, -2, -20), mixFlags(EntityFlags.Usable));

export const cigar3 = doodad(n('cigar3'), sprites.cigar3, 0, 0, 0, mixPickable(25, 41));

//export const heldMedkit = doodad(n('heldMedkit'), sprites.misc6_medkitHeld, 0, 0, 0, mixPickable(26, 41));
export const heldMedkit1 = doodad(n('heldMedkit1'), sprites.misc6_medkitHeld1, 0, 0, 0, mixPickable(26, 41));
export const medkitGround1 = doodad(n('medkitGround1'), sprites.misc6_medkitGround1, 7, 2, 0, mixInteractAction(InteractAction.GiveMedkit1), mixInteract(-7, -2, 15, 16, 1));
export const medkitWall1 = doodad(n('medkitWall1'), sprites.misc6_medkitWall1, 7, 38, 0, mixInteractAction(InteractAction.GiveMedkit1), mixInteract(-7, -37, 15, 16, 1), mixOrder(1));

export const heldMedkit2 = doodad(n('heldMedkit2'), sprites.misc6_medkitHeld2, 0, 0, 0, mixPickable(26, 41));
export const medkitGround2 = doodad(n('medkitGround2'), sprites.misc6_medkitGround2, 7, 2, 0, mixInteractAction(InteractAction.GiveMedkit2), mixInteract(-7, -2, 15, 16, 1));
export const medkitWall2 = doodad(n('medkitWall2'), sprites.misc6_medkitWall2, 7, 38, 0, mixInteractAction(InteractAction.GiveMedkit2), mixInteract(-7, -37, 15, 16, 1), mixOrder(1));

export const medkitShelf1 = doodad(n('medkitShelf1'), sprites.misc6_medkitGround1, 7, 21, 0, mixInteractAction(InteractAction.GiveMedkit1), mixInteract(-7, -21, 15, 16, 1), mixOrder(1));

//chemlight
export const chemlightRed = doodad(n('chemlightRed'), sprites.chemlight_red, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0xff2e00fa, -7, 0, 150, 150));

export const chemlightBlue = doodad(n('chemlightBlue'), sprites.chemlight_blue, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0x0062fffa, -7, 0, 150, 150));

export const chemlightGreen = doodad(n('chemlightGreen'), sprites.chemlight_green, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0x01f118fa, -7, 0, 150, 150));

export const chemlightYellow = doodad(n('chemlightYellow'), sprites.chemlight_yellow, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0xffd700fa, -7, 0, 150, 150));

//flare
const flareLightSprite: AnimatedRenderable1 = {
	frames: sprites.flare_light.frames,
};

const flarePickable = mixPickable(12, 41);
const flareOffPickable = mixPickable(31, 43);

export const flare1 = registerMix(n('flare1'),
	mixAnimation(sprites.flare1, 12, 0, 0, { lightSprite: flareLightSprite }),
	mixLight(0xff0000ff, -5, 0, 130, 150),
	flarePickable);

export const flare2 = registerMix(n('flare2'),
	mixAnimation(sprites.flare2, 12, 0, 0, { lightSprite: flareLightSprite }),
	mixLight(0xff0000ff, -5, 0, 130, 150),
	flarePickable);

export const flareOff1 = collectable(n('flareOff1'), sprites.flareoff1, 0, flareOffPickable, mixFlags(EntityFlags.Usable));

export const flareOff2 = collectable(n('flareOff2'), sprites.flareoff2, 0, flareOffPickable, mixFlags(EntityFlags.Usable));


export const hammer = doodad(n('hammer'), sprites.housetools_hammer, 8, 10, 0,
	mixPickable(25, 47),
	mixFlags(EntityFlags.Usable));


export const hammerCampfire = doodad(n('hammer-campfire'), sprites.housetools_hammer, 8, 10, 0,
	mixPickable(25, 47),
	mixFlags(EntityFlags.Usable));
export const shovel = doodad(n('shovel'), sprites.housetools_shovel, 16, 6, 0,
	mixPickable(28, 42),
	mixFlags(EntityFlags.Usable));

export const rake = doodad(n('rake'), sprites.rake, 16, 6, 0,
	mixPickable(30, 42));


export const pickaxe = doodad(n('pickaxe'), sprites.pickaxe, 10, 8, 0,
	mixPickable(28, 42));

export const broom = doodad(n('broom'), sprites.housetools_broom, 16, 6, 0,
	mixPickable(27, 43));

export const saw = doodad(n('saw'), sprites.housetools_saw, 10, 7, 0,
	mixPickable(26, 48));

export const wand = doodad(n('wand'), sprites.housetools_wand, 8, 9, 0, mixPickable(26, 48));
export const screwdriver = doodad(n('screwdriver'), sprites.housetools_screwdriver, 8, 2, 0, mixPickable(26, 43));
export const crowbar = doodad(n('crowbar'), sprites.housetools_crowbar, 9, 2, 0, mixPickable(26, 41));

export const placeEntitiesTool = hammer;
export const placeCampfireTool = hammerCampfire;
export const changeTileTool = shovel;
export const removeEntitiesTool = broom;
export const cloneEntitiesTool = wand;
export const moveEntitiesTool = crowbar;
export const changeWallsTool = saw;
export const colorEntitiesTool = screwdriver;

const toolboxParts = [
	mixColliderRect(-15, -10, 30, 10),
	mixInteractAt(5),
	mixPickable(31, 60),
];

export const toolboxEmpty = doodad(n('toolbox-empty'), sprites.toolbox_empty, 11, 22, 0,
	...toolboxParts);
export const toolboxFull = doodad(n('toolbox-full'), sprites.toolbox_full, 11, 22, 0,
	...toolboxParts,
	base => base.interactRange = 20,
	mixInteractAction(InteractAction.Toolbox),
	mixFlags(EntityFlags.IgnoreTool));

//secret
export const banhammer = doodad(n('banhammer'), sprites.admin_banhammer, 0, 0, 0,
	mixPickable(8, 31),
	mixLight(0xef0000fa, -17, -13, 100, 130));
export const nightvisionAdmin = doodad(n('nightvisionAdmin'), sprites.admin_nightvision, 0, 0, 0,
	mixPickable(25, 30),
	mixLight(0x00ff36fa, -11, -9, 250, 130));
export const pinkAdmin = doodad(n('pinkAdmin'), sprites.admin_pink, 0, 0, 0,
	mixPickable(24, 46),
	mixLight(0xff50abfa, -18, -6, 150, 60));
export const spritebotAdmin = doodad(n('spritebotAdmin'), sprites.admin_spritebot, 0, 0, 0,
	mixPickable(19, 20),
	mixLight(0x00ff36fa, -14, -20, 150, 90));
