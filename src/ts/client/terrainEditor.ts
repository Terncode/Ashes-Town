import { StorageService } from '../components/services/storageService';
import { PonyTownGame } from './game';

export class TerrainEditor {

	constructor(_game: PonyTownGame, _storage: StorageService) {}

	tick(..._args: any[]) {}
	initRenderer(..._args: any[]) {}
	render(..._args: any[]) {}
	renderOverlays(..._args: any[]) {}
	cycleColor() {}
	onEntityMoved(..._args: any[]) {}
	dispose() {}
	initMap() {}
	reject() {}
	onTileUpdate() {}
	onWallUpdated() {}
	isMobilePlacement() {}
	isMovementLocked = () => {
		return false;
	};
	setObjectColor() {}
	onEntitySelect(..._args: any[]) {}
	onTileSelect(..._args: any[]) {}
	onWallSelect(..._args: any[]) {}
	setEntityByType(..._args: any[]) {}
	setEntity(..._args: any[]) {}
	setTileByType(..._args: any[]) {}
	setTile(..._args: any[]) {}
	setWallByType(..._args: any[]) {}
	setWall(..._args: any[]) {}
	setPlaceEntity(..._args: any[]) {}
	retrieveColorVariantsForType(..._args: any[]) {}
	retrieveColorRandomsForType(..._args: any[]) {}
	reapply() {}
	revert() {}
	saveColorVariant(..._args: any[]) {}

	get isCampfirePlacement() {
		return false;
	}
	get tintedEntities(): any[] {
		return [];
	}

	get enabledPlaceEntities(): any[] {
		return [];
	}

	get enabledPlaceTiles(): any[] {
		return [];
	}

	get enabledPlaceWalls(): any[] {
		return [];
	}

	get setRandoms() {
		return false;
	}

	set setRandoms(_value: boolean) {}
}
