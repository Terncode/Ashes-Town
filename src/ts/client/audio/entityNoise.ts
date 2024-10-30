import { AnimatorState } from '../../common/animator';
import { BodyAnimation, Entity, IMap, Playable, Pony, Region, WalkableState,
	/* Season, TileType, MapType, Playable */ } from '../../common/interfaces/interfaces';
import { isPony } from '../../common/entities/entityUtils';
import { trotting, walking } from '../../common/ponyStates';
import { getTile } from '../../common/tileUtils';
import { UnifiedPlayer } from './unifiedPlayer/unifiedPlayer';
import { PonyTownGame } from '../game';
import { sample, random, hasFlag } from '../../common/utils';
import { getWalkablePixel } from '../../common/walkable';
import { getSound } from './tileSounds';
// import { PonyTownGame } from '../game';
// import { trotting } from '../ponyStates';
// import { SpritePlayer } from './spritePlayer';
// import { sample } from 'lodash';
// import { getTile } from '../../common/worldMap';

type AnimationKey = AnimatorState<Readonly<BodyAnimation>>;
interface LastFrame {
	frame: number;
	animation?: AnimationKey;
}
const walkDefs = new Map<AnimatorState<Readonly<BodyAnimation>>, number[]>();
walkDefs.set(trotting, [7, 15]);
walkDefs.set(walking, [4, 10]);

function getWalkableSound(x: number, y: number, map: IMap<Region | undefined>, random: SurfaceSounds) {
	const state = getWalkablePixel(x, y, map);
	if (state !== 0) {
		if (hasFlag(state, WalkableState.Grass)) {
			return random.getRandomGlass();
		} /*else if (hasFlag(state, WalkableState.Sand)) {
			return random.getRandomSand();
		}*/ else if (hasFlag(state, WalkableState.Stone)) {
			return random.getRandomStone();
		} else if (hasFlag(state, WalkableState.Dirt)) {
			return random.getRandomDirt();
		} else if (hasFlag(state, WalkableState.Wood)) {
			return random.getRandomWood();
		} else if (hasFlag(state, WalkableState.WoodSoft)) {
			return random.getRandomWoodSoft();
		} else if (hasFlag(state, WalkableState.Metal)) {
			return random.getRandomMetal();
		} else if (hasFlag(state, WalkableState.MetalSoft)) {
			return random.getRandomMetalSoft();
		}
		// else if (hasFlag(state, WalkableState.Snow)) {
		// 	return random.getRandomSnow();
		// }
	}
	return undefined;
}

class SurfaceSounds {
	private readonly grassSounds: Playable[] = [
		'walkingMoving_playerWalkingGrassClip',
		'walkingMoving_playerWalkingGrassClop'
	];
	private readonly sandSounds: Playable[] =  [
		'walkingMoving_playerWalkingSandClip',
		'walkingMoving_playerWalkingSandClop'
	];
	private readonly stoneSounds: Playable[] = [
		'walkingMoving_playerWalkingHardSurface1',
		'walkingMoving_playerWalkingHardSurface2',
		'walkingMoving_playerWalkingHardSurface3',
		'walkingMoving_playerWalkingHardSurface4'
	];
	private readonly dirtSounds: Playable[] = [
		'walkingMoving_playerWalkingDirt1',
		'walkingMoving_playerWalkingDirt2',
		'walkingMoving_playerWalkingDirt3',
		'walkingMoving_playerWalkingDirt4',
	];
	private readonly woodSounds: Playable[] =  [
		'walkingMoving_playerWalkingWood1',
		'walkingMoving_playerWalkingWood2',
		'walkingMoving_playerWalkingWood3',
		'walkingMoving_playerWalkingWood4'
	];
	private readonly woodSoftSounds: Playable[] =  [
		'walkingMoving_playerWalkingWoodSoft1',
		'walkingMoving_playerWalkingWoodSoft2',
		'walkingMoving_playerWalkingWoodSoft3',
		'walkingMoving_playerWalkingWoodSoft4'
	];
	private readonly metalSounds: Playable[] =  [
		'walkingMoving_playerWalkingMetal1',
		'walkingMoving_playerWalkingMetal2',
		'walkingMoving_playerWalkingMetal3',
		'walkingMoving_playerWalkingMetal4',
	];
	private readonly metalSoftSounds: Playable[] =  [
		'walkingMoving_playerWalkingMetalSoft1',
		'walkingMoving_playerWalkingMetalSoft2',
		'walkingMoving_playerWalkingMetalSoft3',
		'walkingMoving_playerWalkingMetalSoft4',
	];
	getRandomGlass() {
		return sample(this.grassSounds)!;
	}
	getRandomSand() {
		return sample(this.sandSounds)!;
	}
	getRandomStone() {
		return sample(this.stoneSounds)!;
	}
	getRandomDirt() {
		return sample(this.dirtSounds)!;
	}
	getRandomWood() {
		return sample(this.woodSounds)!;
	}
	getRandomWoodSoft() {
		return sample(this.woodSoftSounds)!;
	}
	getRandomMetal() {
		return sample(this.metalSounds)!;
	}
	getRandomMetalSoft() {
		return sample(this.metalSoftSounds)!;
	}
}


export class EntityNoise {
	private surfaces = new SurfaceSounds();
	private last = new Map<Entity, LastFrame>();
	constructor(private __game: PonyTownGame, private unifiedPlayer: UnifiedPlayer) {}

	soudify(entity: Entity) {
		if (isPony(entity)) {
			this.ponyNoises(entity);
		} else {
			this.entityNoise(entity);
		}
	}

	clear() {
		this.last.clear();
	}

	private ponyNoises(pony: Pony) {
		if (!pony.animator.state)
			return;

		const last = this.last.get(pony);

		if (last && last!.frame === pony.ponyState.animationFrame && last.animation === pony.animator.state)
			return;

		const lastFrame = (): LastFrame => ({ frame: pony.ponyState.animationFrame, animation: pony.animator.state });
		const soundFrames = walkDefs.get(pony.animator.state);
		if (soundFrames && soundFrames.includes(pony.ponyState.animationFrame)) {
			const sound = getWalkableSound(pony.x, pony.y, this.__game.__map, this.surfaces);
			if (sound) {
				this.play(pony, sound, lastFrame());
			} else {
				const tile = getTile(this.__game.__map, pony.x, pony.y);
				const sounds = getSound(tile, this.__game.__map.type, this.__game.holiday, this.__game.season, this.__game.__map.state.weather);
				if (sounds) {
					this.play(pony, sample(sounds)!, lastFrame());
				}
			}

		}
	}
	private entityNoise(_entity: Entity) {

	}
	private play(entity: Entity, sound: Playable, lastFrame: LastFrame, volume?: number) {
		this.last.set(entity, lastFrame);

		const pitch = random(0.75, 1.25);
		if (this.__game.__player === entity) {
			this.unifiedPlayer.playStatic(sound, volume, pitch);
		} else {
			this.unifiedPlayer.playOnEntity(sound, entity.id, volume, pitch);
		}
	}
	playOnEntity(entity: Entity, sound: Playable, volume?: number, pitch?: number) {
		if (this.__game.__player === entity) {
			this.unifiedPlayer.playStatic(sound, volume, pitch);
		} else {
			this.unifiedPlayer.playOnEntity(sound, entity.id, volume, pitch);
		}
	}
}
