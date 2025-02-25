import { AudioType, AudioPoint } from '../common/interfaces/interfaces';

export interface AudioData {
    type: AudioType;
	debug?: {
		name: string;
		additionalInfo?: string;
	};
}

export interface AudioLocationStatic extends AudioData {
	type: AudioType.Static;
}
export interface AudioLocationPosition extends AudioData {
	type: AudioType.Position;
	audioPoint: AudioPoint;
}
export interface AudioLocationEntity extends AudioData {
	type: AudioType.Entity;
	entityId: number;
}

export interface AudioLocationUI extends AudioData {
	type: AudioType.UI;
}

export interface AudioLocationNotification extends AudioData {
	type: AudioType.Notification;
}

export interface AudioLocationMusic extends AudioData {
	type: AudioType.Music;
}

export interface AudioLocationAmbient extends AudioData {
	type: AudioType.Ambient;
}

export interface AudioSpriteDefinitions {
    [key: string | number]: [number, number];
}


export const AUDIO_CHANNEL_TYPES = [
	'music', 'ambient', 'entities', 'ui', 'notification'
] as const;
export type AudioChannelType = (typeof AUDIO_CHANNEL_TYPES)[number];

