import { removeItem } from 'ag-sockets/dist/utils';
import { AudioPoint, AudioType, Playable, Point } from '../../common/interfaces';
import { attachDebugMethod, clamp, distance } from '../../common/utils';
import { audioFiles } from '../../generated/audioFiles';
import { PonyTownGame } from '../game';
import { getUrl } from '../rev';
import { Howl } from 'howler';
import { debounce } from 'lodash';

interface Audio {
	audioId: number;
	volume: number;

	debug?: {
		name: string;
		additionalInfo?: string;
	};
}

interface StaticAudioLocation extends Audio {
	type: AudioType.Static;
}
interface PositionAudioLocation extends Audio {
	type: AudioType.Position;
	audioPoint: AudioPoint;
}
interface EntityAudioLocation extends Audio {
	type: AudioType.Entity;
	entityId: number;
}

type AudioLocation = StaticAudioLocation | PositionAudioLocation | EntityAudioLocation;

export class SpritePlayer {
	private playing: AudioLocation[] = [];
	private entityAudio: EntityAudioLocation[] = [];
	private posAudio: PositionAudioLocation[] = [];
	private _volume = 0.25;

	private howl = new Howl({
		src: [getUrl(`sounds/sprites.ogg`), getUrl(`sounds/sprites.m4a`), getUrl(`sounds/sprites.mp3`), getUrl(`sounds/sprites.ac3`)],
		sprite: audioFiles.sprite,
		volume: this._volume,
	});

	constructor(private game: PonyTownGame) {
		attachDebugMethod('audioEngine', this);
		this.load();
		this.howl.on('end', (id => {
			const audio = this.playing.find(e => e.audioId === id);
			removeItem(this.playing, audio);
			if (audio && audio.type === AudioType.Entity) {
				removeItem(this.entityAudio, audio);
			}
			if (audio && audio.type === AudioType.Position) {
				removeItem(this.posAudio, audio);
			}
		}));
	}
	load() {
		return new Promise<void>((resolve, reject) => {
			this.howl.load();
			this.howl.on('load', () => {
				resolve();
			});
			this.howl.on('loaderror', (id, error) => {
				DEVELOPMENT && console.error(error, id);
				reject(error);
			});
		});
	}
	playStatic(soundFile: Playable, volume = 100) {
		const id = this.playFile(soundFile);
		if (!id)
			return false;
		const audio: StaticAudioLocation = {
			audioId: id,
			type: AudioType.Static,
			volume: volume / 100,
		};
		this.debugWrite(audio, soundFile);
		this.playing.push(audio);
		return true;
	}
	playOnEntity(soundFile: Playable, entityId: number, volume = 100) {
		const entity = this.game.map.entitiesById.get(entityId);
		if (!entity)
			return undefined;

		const id = this.playFile(soundFile);
		if (!id)
			return undefined;

		const audio: EntityAudioLocation = {
			type: AudioType.Entity,
			audioId: id,
			entityId: entityId,
			volume: volume / 100,
		};
		this.debugWrite(audio, soundFile);
		this.updateEntityTrack(audio);
		this.playing.push(audio);
		this.entityAudio.push(audio);
		return id;
	}
	playOnPos(soundFile: Playable, audioPoint: AudioPoint, volume = 100) {
		const id = this.playFile(soundFile);
		if (!id)
			return undefined;

		const audio: PositionAudioLocation = {
			type: AudioType.Position,
			audioId: id,
			audioPoint,
			volume: volume / 100,
		};
		this.debugWrite(audio, soundFile);
		this.playing.push(audio);
		this.posAudio.push(audio);
		return id;
	}
	isPlaying(trackId: number) {
		return this.howl.playing(trackId);
	}
	update() {
		const toRemove: EntityAudioLocation[] = [];
		for (const entity of this.entityAudio) {
			if (this.game.map.entitiesById.has(entity.entityId)) {
				this.updateEntityTrack(entity);
			} else {
				toRemove.push(entity);
			}
		}
		for (const entity of this.posAudio) {
			this.updatePositionalAudio(entity);
		}
		for (const item of toRemove) {
			this.howl.stop(item.audioId);
			removeItem(this.entityAudio, item);
		}
	}
	private playFile(soundFile: Playable, volume = 1) {
		if (!soundFile)
			return undefined;
		const id = this.howl.play(soundFile);
		if (!id)
			return undefined;

		this.howl.volume(id, volume * this.howl.volume());
		return id;
	}

	private getXZY(a: Point, b: Point, volume = 1, dist = 30) {
		const maxDistance = dist * volume;

		const distX = a.x - b.x;
		const distY = a.y - b.y;
		const distZ = distance(a, b);

		const x = clamp(distX / maxDistance, -1, 1) * -1;
		const y = clamp(distY / maxDistance, -1, 1) * -1;
		const z = clamp(distZ / maxDistance, -1, 1) * -1;
		return {x, y, z};
	}

	private updateEntityTrack(audio: EntityAudioLocation) {
		const player = this.game.player;
		const entity = this.game.map.entitiesById.get(audio.entityId);
		if (!player || !entity)
			return;

		const { x, y, z } = this.getXZY(player, entity, audio.volume);
		//this.howl.volume(1 - Math.abs(z), audio.audioId);
		DEVELOPMENT && this.debugWrite(audio, `X:${x.toFixed(2)} Y:${y.toFixed(2)} Z:${z.toFixed(2)}`);
		this.howl.pos(x, y, z, audio.audioId);
	}
	private updatePositionalAudio(audio: PositionAudioLocation) {
		const player = this.game.player;
		if (!player)
			return;

		const { x, y, z } = this.getXZY(player, audio.audioPoint, audio.volume, audio.audioPoint.distance);
		this.howl.volume(1 - Math.abs(z), audio.audioId);
		DEVELOPMENT && this.debugWrite(audio, `X:${x.toFixed(2)} Y:${y.toFixed(2)} Z:${z.toFixed(2)}`);
		this.howl.pos(x, y, z, audio.audioId);
	}
	stopAll() {
		for (const track of this.playing) {
			this.howl.stop(track.audioId);
		}
	}
	setVolume(volume: number) {
		const newVolume = volume / 100;
		this._volume = newVolume;
		this.howl.volume(this._volume);
		this.updateAllSounds();
	}
	getVolume() {
		return this.howl.volume();
	}
	// lag killer
	private updateAllSounds = debounce(() => {
		this.updateVolumesOnAllPlayables();
	}, 500);

	private updateVolumesOnAllPlayables() {
		const currentVolume = this.howl.volume();
		for (const track of this.playing) {
			this.howl.volume(track.audioId, track.volume * currentVolume);
		}
	}
	private debugWrite(audio: Audio, fileNameOrInfo: string) {
		if (audio.debug) {
			audio.debug.additionalInfo = fileNameOrInfo;
		} else {
			audio.debug = {
				name: fileNameOrInfo,
			};
		}
	}
}
