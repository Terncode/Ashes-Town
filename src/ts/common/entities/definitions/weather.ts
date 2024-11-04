import * as sprites from '../../../generated/sprites';
import { CLOUD_SHADOW_COLOR } from '../../colors';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixAnimation, mixDrawRain, mixDrawShadow, mixFlags } from '../mixins';
import { registerMix, n, doodad } from '../register';


// rain

const rainColor = 0xffffff77; // 48
export const rain = registerMix(n('rain'),
	mixAnimation(sprites.rain, 12, 16, 350, { color: rainColor }));

export const raindrop = registerMix(n('raindrop'),
	mixAnimation(sprites.raindrop, 12, 4, 0, { color: rainColor }));

export const weatherRain = registerMix(n('weather-rain'), mixDrawRain());

//original green fog color:
const fogColor = 0x9bc798b5;
//gray for for NIGHTMARE NIGHT HALLOWEEN:
//const fogColor = 0x3c3c3cb5;
//export const FOG_HEIGHT = 150;
export const FOG_WIDTH = 50;
export const fog = registerMix(n('fog'),
	mixAnimation(sprites.fog, 4, FOG_WIDTH, 450, {
		color: fogColor,
		repeat: false,
	}), mixFlags(EntityFlags.StaticY));

export const canada = registerMix(n('canada'), mixAnimation(sprites.afookenleaf, 12, 4, 72));
export const canada2 = registerMix(n('canada2'), mixAnimation(sprites.afookenleaf2, 12, 4, 72));

export const snowflake1 = doodad(n('snowflake1'), sprites.snow_snowflake1, 0, 200, 0,
	mixFlags(EntityFlags.StaticY));
export const snowflake2 = doodad(n('snowflake2'), sprites.snow_snowflake2, 0, 200, 0,
	mixFlags(EntityFlags.StaticY));
export const snowflake3 = doodad(n('snowflake3'), sprites.snow_snowflake3, 0, 200, 0,
	mixFlags(EntityFlags.StaticY));

export const snowflakeGroup1 = doodad(n('snowflake-group1'),
	sprites.snow_snowflakeGroup1, 0, 200, 0, mixFlags(EntityFlags.StaticY));
// export const snowflakeGroup2 = doodad(n('snowflake-group2'),
	//sprites.snow_snowflakeGroup2, 0, 200, 0, mixFlags(EntityFlags.StaticY));
// export const snowflakeGroup3 = doodad(n('snowflake-group3'),
	//sprites.snow_snowflakeGroup3, 0, 200, 0, mixFlags(EntityFlags.StaticY));

// clouds

const cloudSprite = sprites.cloud.shadow;

export const cloud = registerMix(n('cloud'),
	mixDrawShadow(sprites.cloud, Math.floor(cloudSprite.w / 2),
		cloudSprite.h, CLOUD_SHADOW_COLOR),
	mixFlags(EntityFlags.StaticY | EntityFlags.Decal | EntityFlags.Movable));

