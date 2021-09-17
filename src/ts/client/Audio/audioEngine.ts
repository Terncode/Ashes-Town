import { AudioPoint, Playable } from '../../common/interfaces';
import { attachDebugMethod } from '../../common/utils';
import { PonyTownGame } from '../game';
import { EntityNoise } from './entityNoise';
import { SoundMixer } from './soundMixer'; 
import { SpritePlayer } from './spritePlayer';
import { VolumeHandler } from './volumeHandler';

export class AudioEngine {
	soundMixer = new SoundMixer();
	entityNoise: EntityNoise;
	spritePlayer: SpritePlayer;
	volumeHandler: VolumeHandler;

	constructor(game: PonyTownGame) {
		this.spritePlayer = new SpritePlayer(game);
		this.entityNoise = new EntityNoise(/*game, this.spritePlayer*/);
		this.volumeHandler = new VolumeHandler(this, game.settings)
		attachDebugMethod('audioEngine', this);
	}
	playStatic(soundFile: Playable, volume?: number) {
		return this.spritePlayer.playStatic(soundFile, volume);
	}
	playOnEntity(soundFile: Playable, entityId: number, volume?: number) {
		return this.spritePlayer.playOnEntity(soundFile, entityId, volume);
	}
	playOnPos(soundFile: Playable, audioPoint: AudioPoint, volume?: number) {
		return this.spritePlayer.playOnPos(soundFile, audioPoint, volume);
	}
	stopAll() {
		this.spritePlayer.stopAll();
		this.entityNoise.clear();
		this.soundMixer.stopAll();
	}
	update() {
		this.spritePlayer.update();
	}
}
