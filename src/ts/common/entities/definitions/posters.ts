import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixFlags, mixOrder, mixCover, mixLightSprite, mixLight } from '../mixins';
import { doodad, n } from '../register';

export const posterPeace = doodad(n('poster-peace'), sprites.poster_peace, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterPeaceTall = doodad(n('poster-peace-tall'), sprites.poster_peace, 18, 63, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterHardwork = doodad(n('poster-hardwork'), sprites.poster_hardwork, 14, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterHardworkTall = doodad(n('poster-hardwork-tall'),
	sprites.poster_hardwork, 14, 61, 0, mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
	mixOrder(1));

export const posterPinkie = doodad(n('poster-pinkie'), sprites.poster_pinkie, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterPinkieTall = doodad(n('poster-pinkie-Tall'), sprites.poster_pinkie, 18, 63, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterSafe = doodad(n('poster-safe'), sprites.poster_safe, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterSafeTall = doodad(n('poster-safe-Tall'), sprites.poster_safe, 18, 63, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterTwilight = doodad(n('poster-twilight'), sprites.poster_twilight, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterTwilightTall = doodad(n('poster-twilight-Tall'),
	sprites.poster_twilight, 18, 63, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterVictory = doodad(n('poster-victory'), sprites.poster_victory, 0, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterVictoryTall = doodad(n('poster-victory-tall'),
	sprites.poster_victory, 18, 55, 0, mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
	mixOrder(1));

export const posterVictory2 = doodad(n('poster-victory2'), sprites.poster_victory2, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterVictory2Tall = doodad(n('poster-victory2-Tall'),
	sprites.poster_victory2, 18, 65, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterVictoryTall2 = doodad(n('posterVictoryTall2'),
	sprites.poster_victory, 18, 51, 0, mixOrder(1),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const posterVictory2Tall2 = doodad(n('posterVictory2Tall2'),
	sprites.poster_victory2, 18, 55, 0, mixOrder(1),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const posterHangTall = doodad(n('posterHangTall'), sprites.poster_hang, 18, 63, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterPoolTall = doodad(n('posterPoolTall'), sprites.poster_pool, 18, 63, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterWoodenboard = doodad(n('poster-woodenboard'),
	sprites.poster_woodenboard, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterWoodenboardTall = doodad(n('poster-woodenboard-Tall'),
	sprites.poster_woodenboard, 18, 55, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
	mixCover(-18, -44, 0, 0), mixOrder(1));

export const posterWoodenboardTallSecurity = doodad(n('poster-woodenboard-Tall-Security'),
	sprites.poster_woodenboard, 18, 52, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
	mixCover(-22, -57, 0, 0), mixOrder(1));

export const posterWoodenboardTallSecurityNoCover = doodad(
	n('posterWoodenboardTallSecurityNoCoverNoCover'), sprites.poster_woodenboard, 18, 52, 0,
	mixOrder(1), mixFlags(EntityFlags.SeeThrough));

export const posterholder = doodad(n('posterholder'), sprites.misc3_posterholder, 22, 68, 0,
	mixLightSprite(sprites.posterholder, WHITE, 5, 63), mixOrder(2),
	mixLight(0xffffff20, 0, 40, 109, 107), mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const posterholderSafe = doodad(n('posterholderSafe'),
	sprites.misc3_posterholder, 22, 68, 0,
	mixLightSprite(sprites.posterholder, WHITE, 5, 65), mixOrder(2),
	mixLight(0xffffff20, 0, 40, 109, 107), mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const posterholderwork = doodad(n('posterholderwork'),
	sprites.misc3_posterholderwork, 18, 66, 0,
	mixLightSprite(sprites.posterholderwork, WHITE, 4, 61), mixOrder(2),
	mixLight(0xffffff20, 0, 40, 101, 105), mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const posterSaloon = doodad(n('posterSaloon'), sprites.posterSaloon, 18, 60, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterSport = doodad(n('posterSport'), sprites.poster_sport, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterSportTall = doodad(n('posterSportTall'), sprites.poster_sport, 18, 63, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1));

export const posterHospitalxray1 = doodad(n('posterHospitalxray1'),
	sprites.misc1_xray1, 28, 54, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const posterHospitalxray2 = doodad(n('posterHospitalxray2'),
	sprites.misc1_xray2, 28, 54, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
