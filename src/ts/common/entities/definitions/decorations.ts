import * as sprites from '../../../generated/sprites';
import { mixAnimation, mixOrder } from '../mixins';
import { doodad, n, registerMix } from '../register';

//graffiti
export const graffitiA1 = doodad(n('graffitiA1'),
	sprites.graffiti_warneverchanges, 0, 34, 0, mixOrder(5));
export const graffitiA2 = doodad(n('graffitiA2'),
	sprites.graffiti_counting, 0, 34, 0, mixOrder(5));
export const graffitiA3 = doodad(n('graffitiA3'),
	sprites.graffiti_skull, 0, -12, 0, mixOrder(5));
export const graffitiA4 = doodad(n('graffitiA4'),
	sprites.graffiti_bringiton, 0, 58, 0, mixOrder(5));
export const graffitiA5 = doodad(n('graffitiA5'),
	sprites.graffiti_peacesign, 14, 36, 0, mixOrder(5));
export const graffitiA6 = doodad(n('graffitiA6'),
	sprites.graffiti_slavery, 0, 40, 0, mixOrder(5));
export const graffitiA7 = doodad(n('graffitiA7'),
	sprites.graffiti_hero, 0, 23, 0, mixOrder(5));
export const graffitiA8 = doodad(n('graffitiA8'),
	sprites.graffiti_33, 14, 44, 0, mixOrder(5));
export const graffitiCafe = doodad(n('graffitiCafe'),
	sprites.graffiti_cafe, -51, 101, 0, mixOrder(5));
export const graffitiShop = doodad(n('graffitiShop'),
	sprites.graffiti_shop, -8, 11, 0, mixOrder(5));
export const graffitiCybermancy = doodad(n('graffitiCybermancy'),
	sprites.graffiti_cybermancy, -8, 56, 0, mixOrder(5));
export const graffitiToys = doodad(n('graffitiToys'),
	sprites.graffiti_toys, 5, 19, 0, mixOrder(5));
export const graffitiPayne = doodad(n('graffitiPayne'),
	sprites.graffiti_payne, 5, 47, 0, mixOrder(5));
export const graffitiGrippa = doodad(n('graffitiGrippa'),
	sprites.graffiti_deathgrip, 5, 34, 0, mixOrder(5));

export const enum ParticleRadiationAnimation {
	particlesRadiationFrames2 = 0,
	particlesRadiationFrames2back = 1,
}

const particlesRadiationFrames1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0];
const particlesRadiationFrames1back = [0, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
const particlesRadiationFrames2 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const particlesRadiationFrames2back = [0, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

export const particlesRadiation = registerMix(n('particlesRadiation'),
	mixAnimation(sprites.particles_radiation2, 6, 0, 25, {
		repeat: false,
		animations: [particlesRadiationFrames2, particlesRadiationFrames2back],
		lightSprite: sprites.radiation2_light,
	}));

export const particlesRadiation1 = registerMix(n('particlesRadiation1'),
	mixAnimation(sprites.particles_radiation1, 6, 0, 25, {
		animations: [particlesRadiationFrames1, particlesRadiationFrames1back],
	}));

export const particlesRadiation2 = registerMix(n('particlesRadiation2'),
	mixAnimation(sprites.particles_radiation2, 6, 0, 25, {
		animations: [particlesRadiationFrames2, particlesRadiationFrames2back],
		lightSprite: sprites.radiation2_light,
	}));
