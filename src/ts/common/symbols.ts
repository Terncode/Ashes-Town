import { attachDebugMethod } from './utils';

export const symGameMap = Symbol(DEVELOPMENT ? 'map'  : undefined);
export const symGameSelected = Symbol(DEVELOPMENT ? 'selected'  : undefined);
export const symGameSocket = Symbol(DEVELOPMENT ? 'socket'  : undefined);

export const symGameServiceSelected = Symbol(DEVELOPMENT ? 'serviceSelected'  : undefined);

export const symModelSavePony = Symbol(DEVELOPMENT ? 'savePony'  : undefined);
export const symModelFriends = Symbol(DEVELOPMENT ? 'friends'  : undefined);

export const symPonyInfo = Symbol(DEVELOPMENT ? 'ponyInfo'  : undefined);
export const symPalettePonyInfo = Symbol(DEVELOPMENT ? 'palettePonyInfo'  : undefined);


if (DEVELOPMENT && !SERVER) {
	[
		symGameMap,
		symGameSelected,
		symGameSocket,
		symGameServiceSelected,
		symModelSavePony,
		symModelFriends,
		symPonyInfo,
		symPalettePonyInfo,
	].forEach((e: any) => attachDebugMethod(e.description, e));
}
