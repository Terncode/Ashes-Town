import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { EntityFlags } from '../../interfaces/interfaces';
import { array, repeat } from '../../utils';
import { mixAnimation, mixLight, mixLightSprite, mixFlags,
	mixDrawSpider, mixColliderRounded, mixOrder, mixDraw } from '../mixins';
import { registerMix, n } from '../register';

export const firefly = registerMix(n('firefly'),
	mixAnimation(sprites.firefly, 24, 4, 44),
	mixLight(0x446a27ff, 0, 37, 128, 128), // 386a27, 83842a
	mixLightSprite(sprites.firefly_light, WHITE, 2, 40),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));

export const spritebot = registerMix(n('spritebot'),
	mixAnimation(sprites.spritebot, 20, 16, 100, { lightSprite: sprites.spritebot_light }),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));

export const bat = registerMix(n('bat'),
	mixAnimation(sprites.bat, 8, 17, 65, { lightSprite: sprites.bat_light }),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));

export const spider = registerMix(n('spider'),
	(base, options) => base.options = { height: 20, time: 0, ...options },
	mixDrawSpider(sprites.spider, 2, 2),
	mixFlags(EntityFlags.Critter));


// cat

sprites.cat.frames.push(sprites.emptySprite2);
sprites.cat_light.frames.push(sprites.emptySprite);

export const enum CatAnimation {
	Sit = 0,
	Enter = 1,
	Exit = 2,
	Blink = 3,
	Wag = 4,
}

const catSit = [9];
const catEnter = [0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 9];
const catExit = [9, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 8, 17];
const catBlink = [9, 10, 10, 9];
const catWag = [9, 11, 11, 12, 12, 13, 13, 14, 14, 14, 15, 15, 16, 16, 9];

export const cat = registerMix(n('cat'), mixOrder(1),
	mixAnimation(sprites.cat, 24, 17, 37, {
		repeat: false,
		animations: [catSit, catEnter, catExit, catBlink, catWag],
		lightSprite: sprites.cat_light,
	}),
	base => base.chatY = -5);

// radroach
export const enum RadroachAnimation {
	Still = 0,
	Walk = 1,
	HeadIdle = 2,
	WingsIdle = 3,
}

const radroachStill = [8];
const radroachWalk = [8, 9, 10];
const radroachHeadIdle = [0, 1, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0];
const radroachWingsIdle = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, ...repeat(30, 0)];
const radroachDeadIdle = [7];

export const radroach = registerMix(n('radroach'),
	mixAnimation(sprites.radroach, 14, 13, 11, {
		animations: [radroachStill, radroachWalk, radroachHeadIdle, radroachWingsIdle],
	}),
	mixFlags(EntityFlags.Movable | EntityFlags.StaticY));
export const radroachDeath = registerMix(n('radroachDeath'),
	mixAnimation(sprites.radroach_death, 12, 12, 17, {repeat: false}),
	mixFlags(EntityFlags.StaticY));

export const radroachDead = registerMix(n('radroachDead'),
	mixAnimation(sprites.radroach_death, 12, 12, 17,
		{animations: [radroachDeadIdle], repeat: false}),
	mixFlags(EntityFlags.StaticY));

export const radroachXmas = registerMix(n('radroachXmas'),
	mixAnimation(sprites.radroachXmas, 14, 13, 13, {
		animations: [radroachStill, radroachWalk, radroachHeadIdle, radroachWingsIdle],
	}));

//dog bright
export const enum DogBrightAnimation {
    Still = 0,
    Idle = 1,
    Walk = 2,
}

const dogBrightStill = [0];
const dogBrightIdle = [
	0, 0, 0, 0, 8, 9, 10, 11, 12, 13, 13,
	13, 13, 13, 13, 14, 15, 16, 8, 0, ...repeat(40, 0)];
const dogBrightWalk = [1, 2, 3, 4, 5, 6, 7];

export const dogBright = registerMix(n('dogBright'), mixOrder(-1),
	mixAnimation(sprites.dogBright, 14, 16, 39, {
		animations: [dogBrightStill, dogBrightIdle, dogBrightWalk],
	}),
	mixFlags(EntityFlags.Movable | EntityFlags.Interactive));

//dog dark
export const enum DogDarkAnimation {
    dog2Idle = 0,
    dog2Head = 1,
    dog2Pat = 2,
}

const dog2idle = [0];
const dog2head = [0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6, 5, 7, 8, 9, 10, 0];
const dog2pat = [11, 12, 14, 15];

const dogDarkCollider = mixColliderRounded(-12, -2, 26, 4, 5);

export const dogDark = registerMix(n('dogDark'), mixOrder(-1),
	mixAnimation(sprites.dogDark, 14, 16, 35, {
		repeat: false,
		animations: [dog2idle, dog2head, dog2pat],
	}), dogDarkCollider);

export const dogDarkXmas = registerMix(n('dogDarkXmas'), mixOrder(-1),
	mixAnimation(sprites.dogDarkXmas, 14, 16, 35, {
		repeat: false,
		animations: [dog2idle, dog2head, dog2pat],
	}));


export const enum RavenAnimation {
		ravenleft = 0,
		ravenTurnRight,
		ravenRight,
		ravenTurnLeft,
	}
const ravenleft = [0];
const ravenTurnRight = [0, 1, 2, 3, ...array(10, 3)];
const ravenRight = [3];
const ravenTurnLeft = [3, 2, 1, 0, ...array(10, 0)];

export const ravenZ = registerMix(n('ravenZ'),
	mixAnimation(sprites.raven, 8, 9, 51, {
		lightSprite: sprites.raven_light,
		animations: [ravenleft, ravenTurnRight, ravenRight, ravenTurnLeft]}),
	mixFlags(EntityFlags.Critter), mixOrder(1));

export const ravenSaloon = registerMix(n('ravenSaloon'),
	mixAnimation(sprites.raven, 8, 9, 164, {
		lightSprite: sprites.raven_light,
		animations: [ravenleft, ravenTurnRight, ravenRight, ravenTurnLeft]}),
	mixFlags(EntityFlags.Critter), mixOrder(1));

export const ravenSaloonXmas = registerMix(n('ravenSaloonXmas'),
	mixAnimation(sprites.ravenXmas, 9, 10, 169, {
		lightSprite: sprites.ravenXmas_light,
		animations: [ravenleft, ravenTurnRight, ravenRight, ravenTurnLeft]}),
	mixFlags(EntityFlags.Critter), mixOrder(1));

export const bloatnest = registerMix(n('bloatnest'),
	mixDraw(sprites.bloatnest, 19, 57),
	mixLightSprite(sprites.light_bloatnest, 0x061100ff, 15, 41),
	mixLight(0x133600ff, -5, 20, 100, 100), mixColliderRounded(-29, -7, 64, 22, 5)
);

export const enum BloatSpriteAnimation {
	Flying = 0,
}

const bloatSpriteFlying = [0, 1, 2, 3, 4, 5];

export const bloatSprite = registerMix(n('bloat-sprite'),
	mixAnimation(sprites.bloatsprite, 14, 19, 65, {
		animations: [bloatSpriteFlying],
		lightSprite: sprites.bloatsprite_light,
	}),
	mixLight(0xffc11440, 0, 50, 50, 50),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));
