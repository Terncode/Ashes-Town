import { Rect } from './interfaces/interfaces';

export enum TriggerType {
	Goto = 'goto',
    Teleport = 'tp',
}

export interface TriggerBase {
    bounds: Rect,
    tall: boolean;
}

export interface TriggerGoto extends TriggerBase {
    type: TriggerType.Goto,
    map: string;
    x: number;
    y: number;
}

export interface TriggerTeleport extends TriggerBase {
    type: TriggerType.Teleport,
    x: number;
    y: number;
}

export type TriggerData = TriggerGoto | TriggerTeleport;

