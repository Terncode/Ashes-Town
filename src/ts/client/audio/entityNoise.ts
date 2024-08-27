import { AnimatorState } from '../../common/animator';
import { BodyAnimation, Entity, Pony, /* Season, TileType, MapType, Playable */ } from '../../common/interfaces/interfaces';
import { isPony } from '../../common/entities/entityUtils';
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

export class EntityNoise {
	// private readonly grassSounds: Playable[] = [];
	// private readonly sandSounds: Playable[] =  [];
	// private readonly stoneSounds: Playable[] = [];
	// private readonly woodSounds: Playable[] =  [];
	// private readonly snowSounds: Playable[] =  [];

	private last = new Map<Entity, LastFrame>();
	constructor(/* private game: PonyTownGame, private spritePlayer: SpritePlayer */) {}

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

	private ponyNoises(_pony: Pony) {
		// if (!pony.animator.state)
		// return;

		// const last = this.last.get(pony);

		// if (last && last!.frame === pony.ponyState.animationFrame && last.animation === pony.animator.state)
		// 	return;

		// const lastFrame = (): LastFrame => ({ frame: pony.ponyState.animationFrame, animation: pony.animator.state });

		// if (pony.animator.state === trotting) {
		// 	if (pony.ponyState.animationFrame === 7 || pony.ponyState.animationFrame === 15) {
		// 		const tile = getTile(this.game.map, pony.x, pony.y);
		// 		switch (tile) {
		// 			case TileType.Grass:
		// 			case TileType.Grass2:
		// 				if (this.game.season === Season.Winter) {
		// 					this.play(pony, this.snowSounds, lastFrame());
		// 				} else {
		// 					this.play(pony, this.grassSounds, lastFrame());
		// 				}
		// 				break;
		// 			case TileType.SaloonWood:
		// 			case TileType.Wood:
		// 				this.play(pony, this.woodSounds, lastFrame());
		// 				break;
		// 			case TileType.Dirt:
		// 			case TileType.ElevatedDirt:
		// 				if (this.game.map.type === MapType.Stable) {
		// 					this.play(pony, this.stoneSounds, lastFrame());
		// 				} else {
		// 					this.play(pony, this.sandSounds, lastFrame());
		// 				}
		// 				break;
		// 			default:
		// 				this.play(pony, this.stoneSounds, lastFrame());
		// 				break;
		// 		}
		// 	}
		// }
	}
	private entityNoise(_entity: Entity) {

	}
	// private play(entity: Entity, sounds: Playable[], lastFrame: LastFrame, volume?: number) {
	// 	this.last.set(entity, lastFrame);
	// 	const sound = sample(sounds)!;
	// 	if (this.game.player === entity) {
	// 		this.spritePlayer.playStatic(sound, volume);
	// 	} else {
	// 		this.spritePlayer.playOnEntity(sound, entity.id, volume);
	// 	}
	// }
}
