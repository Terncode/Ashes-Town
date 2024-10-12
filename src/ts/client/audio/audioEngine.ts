import { AudioPoint, Playable } from '../../common/interfaces/interfaces';
import { attachDebugMethod } from '../../common/utils';
import { PonyTownGame } from '../game';
import { EntityNoise } from './entityNoise';
import { AudioMixer } from './soundMixer';
import { SpritePlayer } from './spritePlayer/spritePlayer';
import { VolumeHandler } from './volumeHandler';

export class AudioEngine {
	audioMixer: AudioMixer;
	entityNoise: EntityNoise;
	spritePlayer: SpritePlayer;
	volumeHandler: VolumeHandler;
	constructor(game: PonyTownGame) {
		this.audioMixer = new AudioMixer(game);
		this.spritePlayer = new SpritePlayer(game);
		this.entityNoise = new EntityNoise(game, this.spritePlayer);
		this.volumeHandler = new VolumeHandler(this, game.settings);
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
	playUI(soundFile: Playable) {
		return this.spritePlayer.playUI(soundFile);
	}
	stopAll() {
		this.spritePlayer.stopAll();
		this.entityNoise.clear();
		this.audioMixer.stopAll();
	}
	update() {
		this.spritePlayer.update();
	}
	canPlay(value: boolean) {
		if (!value) {
			this.stopAll();
		}
		this.audioMixer.setCanPlay(value);
	}
	__getDebug() {
		return {
			volume: {
				master: `${this.volumeHandler.getMasterVolume()}%`,
				ambient: `${this.volumeHandler.getAmbientVolume()}%`,
				music: `${this.volumeHandler.getMusicVolume()}%`,
				sprite: `${this.volumeHandler.getSpriteVolume()}%`,
				ui: `${this.volumeHandler.getUIVolume()}%`,
				stereoMode: `${this.volumeHandler.getStereoMode()}`,
			},
			spritePlayer: this.spritePlayer.__getDebug()
		};
	}
}
