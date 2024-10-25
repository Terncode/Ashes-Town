import { AnimatorState } from '../../common/animator';
import { BodyAnimation, Entity, Playable, Pony, TileType,
	/* Season, TileType, MapType, Playable */ } from '../../common/interfaces/interfaces';
import { isPony } from '../../common/entities/entityUtils';
import { Season, MapType } from '../../common/interfaces/commonInterfaces';
import { trotting, walking } from '../../common/ponyStates';
import { getTile } from '../../common/tileUtils';
import { UnifiedPlayer } from './unifiedPlayer/unifiedPlayer';
import { PonyTownGame } from '../game';
import { sample } from '../../common/utils';
import { random } from 'lodash';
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


export class EntityNoise {
	private readonly grassSounds: Playable[] = [
		'walkingMoving_playerWalkingGrassClip',
		'walkingMoving_playerWalkingGrassClop'
	];
	private readonly sandSounds: Playable[] =  [
		'walkingMoving_playerWalkingSandClip',
		'walkingMoving_playerWalkingSandClop'
	];
	private readonly stoneSounds: Playable[] = [
		'walkingMoving_playerWalkingHardSurfaceClip',
		'walkingMoving_playerWalkingHardSurfaceClop'
	];
	private readonly woodSounds: Playable[] =  [
		'walkingMoving_playerWalkingWoodClip',
		'walkingMoving_playerWalkingWoodClop'
	];
	private readonly snowSounds: Playable[] =  [];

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
			const tile = getTile(this.__game.__map, pony.x, pony.y);
			switch (tile) {
				case TileType.Grass:
				case TileType.Grass2:
					if (this.__game.season === Season.Winter) {
						this.play(pony, this.snowSounds, lastFrame());
					} else {
						this.play(pony, this.grassSounds, lastFrame());
					}
					break;
				case TileType.SaloonWood:
				case TileType.Wood:
					this.play(pony, this.woodSounds, lastFrame());
					break;
				case TileType.Dirt:
					if (this.__game.__map.type === MapType.Stable) {
						this.play(pony, this.grassSounds, lastFrame());
					} else {
						this.play(pony, this.sandSounds, lastFrame());
					}
					break;
				case TileType.ElevatedDirt:
					if (this.__game.__map.type === MapType.Stable) {
						this.play(pony, this.stoneSounds, lastFrame());
					} else {
						this.play(pony, this.sandSounds, lastFrame());
					}
					break;
				default:
					this.play(pony, this.stoneSounds, lastFrame());
					break;
			}
		}
	}
	private entityNoise(_entity: Entity) {

	}
	private play(entity: Entity, sounds: Playable[], lastFrame: LastFrame, volume?: number) {
		this.last.set(entity, lastFrame);
		const sound = sample(sounds)!;
		const pitch = random(0.75, 1.25);
		if (sound) {
			if (this.__game.__player === entity) {
				this.unifiedPlayer.playStatic(sound, volume, pitch);
			} else {
				this.unifiedPlayer.playOnEntity(sound, entity.id, volume, pitch);
			}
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
