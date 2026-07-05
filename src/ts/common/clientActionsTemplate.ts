import { Method, SocketClient, Bin, getMethods } from 'ag-sockets/dist/browser';
import {
	MapInfo, WorldState, Action, NotificationFlags, LeaveReason,
	SayData, MapState, PonyData, FriendStatusData,
	AudioType,
} from './interfaces/interfaces';
import { AudioSprite } from '../generated/audioFiles';

const BinEntityId = Bin.U32;
const BinEntityPlayerState = Bin.U8;
const BinNotificationId = Bin.U16;
const BinSayDatas = [BinEntityId, Bin.Str, Bin.U8];

export class ClientActionsTemplate implements SocketClient {
	constructor() {}
	connected() {}
	disconnected() {}
	invalidVersion() {}
	@Method({ binary: [Bin.U32] })
	queue(_place: number) {	}
	@Method({ binary: [Bin.Obj, Bin.Bool] })
	worldState(_state: WorldState, _initial: boolean) {	}
	@Method({ binary: [Bin.Obj, Bin.Obj] })
	mapState(_info: MapInfo, _state: MapState) {	}
	@Method({ binary: [Bin.Obj] })
	mapUpdate(_state: MapState) {	}
	@Method({ binary: [] })
	mapSwitching() {	}
	@Method({ binary: [Bin.I32, Bin.I32, Bin.U8Array] })
	mapTest(_width: number, _height: number, _buffer: Uint8Array) {	}
	@Method({ binary: [BinEntityId, Bin.Str, Bin.Str, Bin.Str, Bin.U16] })
	myEntity(_id: number, _name: string, _info: string, _characterId: string, _crc: number) {	}
	@Method({ binary: [[Bin.U8], [Bin.U8Array], Bin.U8Array, [Bin.U8Array], BinSayDatas] })
	update(_unsubscribes: number[], _subscribes: Uint8Array[], _updates: Uint8Array | null, _regions: Uint8Array[], _says: SayData[]) {	}
	@Method({ binary: [Bin.F32, Bin.F32, Bin.Bool, Bin.Bool] })
	fixPosition(_x: number, _y: number, _safe: boolean, _resetVelocity: boolean) {	}
	@Method({ binary: [BinEntityId, Bin.U8, Bin.Obj, Bin.Str, Bin.Str] })
	actionParam(_id: number, _action: Action, _param: any, _string?: string, _banTimer?: string) {}
	@Method({ binary: [Bin.U16, Bin.U8, Bin.U8, Bin.U8,  Bin.U16,  Bin.U16] })
	sound(_sprite: AudioSprite, _audioType: AudioType, _volume?: number, _x?: number, _y?: number, _distance?: number) {}
	@Method({ binary: [Bin.U8] })
	left(_reason: LeaveReason) {	}
	@Method({ binary: [BinNotificationId, BinEntityId, Bin.Str, Bin.Str, Bin.Str, Bin.U8, Bin.U16, Bin.U8Array] })
	addNotification(_id: number, _entityId: number, _name: string, _message: string, _note: string,
		_flags: NotificationFlags, _playable: number, _fallbackPonyInfo?: Uint8Array) {}
	@Method({ binary: [BinNotificationId] })
	removeNotification(_id: number) {	}
	@Method({ binary: [BinEntityId, BinEntityId] })
	updateSelection(_currentId: number, _newId: number) {}
	@Method({ binary: [Bin.U8Array] })
	updateParty(_party: Uint8Array | undefined) {	}
	@Method({ binary: [[BinEntityId, Bin.Obj, Bin.U8Array, Bin.U8Array, BinEntityPlayerState, Bin.Bool]] })
	updatePonies(_ponies: PonyData[]) {	}
	@Method({ binary: [Bin.Obj, Bin.Bool] })
	updateFriends(_friends: FriendStatusData[], _removeMissing: boolean) {	}
	@Method({ binary: [BinEntityId, Bin.Str, Bin.U32, Bin.Bool] })
	entityInfo(_id: number, _name: string, _crc: number, _nameBad: boolean) {	}
	@Method({ binary: [Bin.U8Array] })
	interactableInterface(_buffer: Uint8Array ) {	}
	@Method({ binary: [Bin.Obj, Bin.Bool] })
	entityList(_value: { name: string; x: number; y: number; }[], _screen: boolean) {}
	@Method({ binary: [Bin.U8Array] })
	syncInventory(_inventoryBuffer: Uint8Array) {}
	@Method({binary: [BinEntityId, Bin.Str]})
	announceDeath(_id: number, _message?: string) {}
	@Method({ binary: [Bin.Obj] })
	testPositions(_data: { frame: number; x: number | undefined; y: number | undefined; moved: boolean; }[]) {}
	@Method({ binary: [BinEntityId, Bin.U16, Bin.Bool, Bin.Bool, Bin.F32, Bin.I8] })
	entityShoot(_id: number, _hold: number, _broke: boolean, _mouth: boolean, _newX: number, _laserType: number) {}
	@Method({ binary: [Bin.U8, Bin.Bool, Bin.Bool] })
	syncFirearmState(_type: number, _reloading: boolean, _rapidShooting: boolean) {}
}

/* istanbul ignore next */
if (DEVELOPMENT) {
	getMethods(ClientActionsTemplate)
		.filter(m => !m.options.binary)
		.forEach(m => console.error(`Missing binary encoding for ClientActions.${m.name}()`));
}
