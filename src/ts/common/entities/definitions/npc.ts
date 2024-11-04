import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { Season } from '../../interfaces/commonInterfaces';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixOrder, AnimatedRenderable1, mixAnimation, mixColliderRounded,
	mixDrawSeasonal, mixDrawShadow, mixFlags, mixHardcodeChatBounds,
	mixInteract, mixLightSprite } from '../mixins';
import { doodad, n, registerMix } from '../register';


export const enum NpcAttackJumpingAnim {
	npcAttackJumpingFrames = 0,
}
const npcAttackJumpingFrames = [
	22, 22, 22, 22, 22, 22, 22, 22, 1, 2, 3, 4, 5, 6,
	7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22
];
const npcAttackLandingAttackFrames = [
	1, 2, 3, 4, 5, 5, 6, 6, 7, 7,
	8, 8, 9, 9, 10, 10, 11, 11, 11,
	11, 12, 12, 12, 12, 13, 13, 13, 13,
	13, 14, 14, 14, 14, 14, 15
];
export const npcAttackLanding = registerMix(n('npcAttackLanding'),
	mixAnimation(sprites.npc_attackLanding, 70, 225, 168, {
		repeat: false,
		//lightSprite: sprites.light_landmineExplosion,
		animations: [npcAttackLandingAttackFrames],
	}));
export const npcAttackJumping = registerMix(n('npcAttackJumping'),
	mixAnimation(sprites.npc_attackJumping, 22, 26, 26, {
		repeat: false,
		animations: [npcAttackJumpingFrames],
	}));
export const npcAttackLandingSnowCrash = registerMix(n('npcAttackLandingSnowCrash'),
	mixAnimation(sprites.npc_attackLanding_snowCrash, 12, 16, 24, {
		repeat: false
	}));
export const npcAttackJumpingTile = doodad(n('npcAttackJumpingTile'), sprites.npc_enemyGroundAttack, 0, -12, 0);


export const enum NpcGrinchDeathAnim {
	npcGrinchDeathFrames = 0,
}
const npcGrinchDeathFrames = [
	1, 1, 1, 2, 3, 4, 5, 6, 7, 7, 7, 7,
	7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7,
	7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7,
	7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8
];
export const npcGrinchSpawn1 = doodad(n('npcGrinchSpawn1'),
	sprites.xmasTreeTiny_grinchspawn, 10, 42, 0,
	mixColliderRounded(-18, -4, 36, 10, 5),
	mixLightSprite(sprites.light_grinchspawn, WHITE, 10, 42),
	mixFlags(EntityFlags.Interactive));
export const npcGrinchSpawn2 = doodad(n('npcGrinchSpawn2'),
	sprites.xmasTreeTiny_grinchspawn2, 10, 42, 0,
	mixColliderRounded(-18, -4, 36, 10, 5));
export const npcGrinchBag = doodad(n('npcGrinchBag'),
	sprites.grinchbag, 23, 14, 0, mixColliderRounded(-27, -7, 52, 16, 5));
export const npcGrinchDeath = registerMix(n('npcGrinchDeath'),
	mixAnimation(sprites.npc_deathGrinch, 8, 20, 104, {
		repeat: false, animations: [npcGrinchDeathFrames] }));


// Robot NPC
export const npcRobot = doodad(n('npcRobot'), sprites.npc_robot, 15, 36, 0, mixOrder(2));
const npcRobotVisorFrames = [0, 1, 2, 1];
const npcRobotVisorLight: AnimatedRenderable1 = { frames: sprites.npc_robot_visor_light.frames, };
const npcRobotPixel: AnimatedRenderable1 = { frames: sprites.pixel_light.frames, };
export const npcRobotVisor = registerMix(n('npcRobotVisor'),
	mixAnimation(sprites.npc_robot_visor, 4, 14, 41, {
		lightSprite: npcRobotVisorLight, animations: [npcRobotVisorFrames] }), mixOrder(3));
export const npcRobotGreen = registerMix(n('npcRobotGreen'),
	mixAnimation(sprites.npc_robot_pixelgreen, 1.2, 1, 30, {
		lightSprite: npcRobotPixel}), mixOrder(3));
export const npcRobotRed = registerMix(n('npcRobotRed'),
	mixAnimation(sprites.npc_robot_pixelred, 1, 1, 32, {
		lightSprite: npcRobotPixel}), mixOrder(3));
// robot end

export const npcOvermareTable = doodad(n('overmareTable'),
	sprites.npc_overmareTable, 43, 33, 0, mixColliderRounded(-50, -20, 106, 49, 6), mixOrder(1));
export const npcOvermareChair = doodad(n('npcOvermareChair'),
	sprites.npc_overmareChair, 14, 27, 0, mixOrder(-1));


export const enum TraderAnimation {
	Stand = 0,
	Blink = 1,
}

const traderStand = [0];
const traderBlinking = [0, 1, 2, 3, 4, 3, 2, 1, 0];

export const npcTraderBlink = registerMix(n('traderBlink'),
	mixAnimation(sprites.npc_trader_blink, 39, 5, 20, {
		repeat: false,
		animations: [ traderStand, traderBlinking]
	}),
	mixOrder(2));

export const npcTrader = registerMix(n('npcTrader'),
	mixDrawSeasonal({
		summer: { sprite: sprites.npc_trader, dx: 14, dy: 38, palette: 0 },
		winter: { sprite: sprites.npc_traderWinter, dx: 14, dy: 38, palette: 0 },
		halloween:  { season: Season.Autumn,
			sprite: sprites.npc_traderHalloween, dx: 14, dy: 38, palette: 0 },
	}),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-16, -36, 32, 60, 3),
	mixHardcodeChatBounds(-20, -40, 40, 50),
);

export const npcTrader2 = registerMix(n('npcTrader2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.npc_trader2, dx: -19, dy: 24, palette: 0 },
		winter: { sprite: sprites.npc_trader2Winter, dx: -19, dy: 24, palette: 0 },
	}), mixOrder(1));

export const tradePost = doodad(n('tradePost'), sprites.wood_tradePost, 4, 101, 0,
	mixOrder(2), mixColliderRounded(-10, -3, 20, 6, 5));
export const tradePostBanner = doodad(n('tradePostBanner'), sprites.wood_tradeBanner, 3, 95, 0,
	mixOrder(3), mixFlags(EntityFlags.SeeThrough));
export const tradePostShadow = registerMix(n('tradePostShadow'),
	mixDrawShadow(sprites.wood_tradeshadow, 0, -5));


export const toytraderToy1 = doodad(n('toytraderToy1'), sprites.toy1, 4, 48, 0, mixOrder(2));
export const toytraderToy2 = doodad(n('toytraderToy2'), sprites.toy2, 4, 31, 0, mixOrder(1));
export const toytraderToy3 = doodad(n('toytraderToy3'), sprites.toy3, 3, 10, 0, mixOrder(1));
