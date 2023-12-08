import * as sprites from '../../../generated/sprites';
import { YELLOW, RED, PURPLE, BLUE, GREEN, CYAN, WHITE } from '../../colors';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixLightSprite, mixFlags, mixColliderRect, mixOrder, mixLight } from '../mixins';
import { decal, doodad, n } from '../register';

export const devPoleYellow = doodad(n('devPoleYellow'), sprites.dev_pole, 3, 14, 0, mixLightSprite(sprites.light_dev_pole, YELLOW, 3, 14), mixFlags(EntityFlags.Debug));
export const devPoleRed = doodad(n('devPoleRed'), sprites.dev_pole, 3, 14, 1, mixLightSprite(sprites.light_dev_pole, RED, 3, 14), mixFlags(EntityFlags.Debug));
export const devPolePurple = doodad(n('devPolePurple'), sprites.dev_pole, 3, 14, 2, mixLightSprite(sprites.light_dev_pole, PURPLE, 3, 14), mixFlags(EntityFlags.Debug));
export const devPoleBlue = doodad(n('devPoleBlue'), sprites.dev_pole, 3, 14, 3, mixLightSprite(sprites.light_dev_pole, BLUE, 3, 14), mixFlags(EntityFlags.Debug));
export const devPoleGreen = doodad(n('devPoleGreen'), sprites.dev_pole, 3, 14, 4, mixLightSprite(sprites.light_dev_pole, GREEN, 3, 14), mixFlags(EntityFlags.Debug));
export const devTeleporter = doodad(n('devTeleporter'), sprites.dev_teleporter, 32, 2, 0, mixLightSprite(sprites.light_dev_teleporter, CYAN, 29, -1));
export const devTeleporter2 = doodad(n('devTeleporter2'), sprites.dev_teleporter, 32, 2, 1, mixLightSprite(sprites.light_dev_teleporter, RED, 29, -1));
export const devTeleporter3 = doodad(n('devTeleporter3'), sprites.dev_teleporter, 32, 2, 2);
export const devNPCSpawn = doodad(n('devNPCSpawn'), sprites.dev_npcSpawn, 0, 0, 0, mixLightSprite(sprites.light_dev_npcSpawn, 0x0000ffff, 0, 0), mixFlags(EntityFlags.Debug | EntityFlags.StaticY));
export const devNPCBound = doodad(n('devNPCBound'), sprites.dev_npcBound, 0, 0, 0, mixLightSprite(sprites.light_dev_npcBound, 0xff0000ff, 0, 0), mixFlags(EntityFlags.Debug | EntityFlags.StaticY));
export const DEVColiderfencePole = doodad(n('dev_barberPole'), sprites.parkfence_pole1, 2, 23, 0, mixOrder(1), mixColliderRect(-6, -4, 13, 9, true));


export const iconMapStable = doodad(n('iconMapStable'), sprites.icons_redo, 0, 0, 0);
export const iconMapSaloon = doodad(n('iconMapSaloon'), sprites.icons$map_saloon, 0, 0, 0);


export const iconMapPartyHouse = doodad(n('iconMap-1'), sprites.icons_house, 0, 0, 0);
export const iconMapPartyIsland = doodad(n('iconMap-2'), sprites.icons_house, 0, 0, 0);
export const iconMapSpawn = doodad(n('iconMap-3'), sprites.icons_house, 0, 0, 0);
export const iconMapDocks = doodad(n('iconMap-4'), sprites.icons_house, 0, 0, 0);
export const iconMapGraveyardSaloon = doodad(n('iconMap-5'), sprites.icons_house, 0, 0, 0);
export const iconMapGraveyardPark = doodad(n('iconMap-6'), sprites.icons_house, 0, 0, 0);
export const iconMapPark = doodad(n('iconMap-7'), sprites.icons_house, 0, 0, 0);
export const iconMapJail = doodad(n('iconMap-8'), sprites.icons_house, 0, 0, 0);
export const iconMapNitro = doodad(n('iconMap-9'), sprites.icons_house, 0, 0, 0);
export const iconMapCaps = doodad(n('iconMap-10'), sprites.icons_house, 0, 0, 0);
export const iconMapCamps = doodad(n('iconMap-12'), sprites.icons_house, 0, 0, 0);
export const iconMapSewers = doodad(n('iconMap-13'), sprites.icons_house, 0, 0, 0);
export const iconMapHouseInterior = doodad(n('iconMap-14'), sprites.icons_house, 0, 0, 0);
export const iconMapMilitaryBase = doodad(n('iconMap-15'), sprites.icons_house, 0, 0, 0);
export const iconMapRaiders = doodad(n('iconMap-16'), sprites.icons_house, 0, 0, 0);
export const iconMapGhouls = doodad(n('iconMap-17'), sprites.icons_house, 0, 0, 0);


//export const tiletransp1 = doodad(n('tiletransp1'), sprites.dev_tiletransp1, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp2 = doodad(n('tiletransp2'), sprites.dev_tiletransp2, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp3 = doodad(n('tiletransp3'), sprites.dev_tiletransp3, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp4 = doodad(n('tiletransp4'), sprites.dev_tiletransp4, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp5 = doodad(n('tiletransp5'), sprites.dev_tiletransp5, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp6 = doodad(n('tiletransp6'), sprites.dev_tiletransp6, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp7 = doodad(n('tiletransp7'), sprites.dev_tiletransp7, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp8 = doodad(n('tiletransp8'), sprites.dev_tiletransp8, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp9 = doodad(n('tiletransp9'), sprites.dev_tiletransp9, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp10 = doodad(n('tiletransp10'), sprites.dev_tiletransp10, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));


export const meter = doodad(n('meter'), sprites.dev_meter, 0, 0, 0);
export const tile = decal(n('tile'), sprites.dev_tile);
export const testmap = doodad(n('testmap'),   sprites.dev_testmap, 44, 124, 0, mixLightSprite(sprites.light_dev_testmap, WHITE, 44, 124), mixLight(0x916a32ff, 0, 0, 384, 288), mixOrder(5));
export const tileTest = decal(n('tileTest'), sprites.dev_tile, 0); //decals are broken?
export const tileTest2 = doodad(n('tileTest2'), sprites.dev_tile, 0, 0, 0);
export const center = doodad(n('center'), sprites.dev_center, 0, -32, 0);
