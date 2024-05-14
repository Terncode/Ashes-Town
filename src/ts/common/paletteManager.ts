import {  Palette, PaletteManager } from './interfaces/interfaces';

let paletteManager: PaletteManager | undefined;

// This function produces side effects on client side as the game occasionally likes to change global palette manager
// resulting in breaking entities textures. Use game.paletteManager.addArray
export function createPalette(colors: Uint32Array): Palette {
	return { x: 0, y: 0, u: 0, v: 0, refs: 1, colors };
}

export function createPaletteForPaletteManager(palette: Uint32Array | undefined): Palette | undefined {
	return palette && paletteManager && paletteManager.addArray(palette);
}

export const mockPaletteManager: PaletteManager = {
	add(colors: number[]): Palette {
		return this.addArray(new Uint32Array(colors));
	},
	addArray(colors: Uint32Array): Palette {
		return createPalette(colors);
	},
	init() {
	}
};


export function setPaletteManager(manager: PaletteManager | undefined) {
	paletteManager = manager;
}

export function fakePaletteManager<T>(action: () => T): T {
	const tempPaletteManager = paletteManager;
	paletteManager = mockPaletteManager;
	const result = action();
	paletteManager = tempPaletteManager;
	return result;
}
