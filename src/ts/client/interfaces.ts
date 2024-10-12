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
