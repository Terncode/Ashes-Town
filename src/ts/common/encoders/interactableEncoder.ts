import { BYTE_LEN_UINT8, BYTE_LEN_UINT32, BYTE_LEN_UINT16 } from '../binary/binaryConstants';
import { getBufferLengthWithLength } from '../binary/binaryLength';
import { encodeString } from '../binary/binaryUTF8';
import { BinaryWriter, createBinaryWriter, getWriterBuffer, writeBoolean, writeUint16,
	writeUint32, writeUint8, writeUint8Array } from '../binary/binaryWriter';
import {
	DetailedTrade, IntractableInterface, IntractableInterfaceType, PickableIntractableInterface,
	TradeIntractableInterface, PlayerTradeIntractableInterface, WarpIntractableInterface, WarpPoint,
	PlayerTrade, ItemPointerSlot } from '../interfaces';
import { encodeItems, BYTE_LEN_INV_ITEM } from './inventoryEncoder';

function closeInteraction() {
	const writer = createBinaryWriter(BYTE_LEN_UINT8);
	writeUint8(writer, IntractableInterfaceType.None);
	return getWriterBuffer(writer);
}

export const INTERACTION_CLOSE = closeInteraction();
export function encodeIntractableInterface(data?: IntractableInterface): Uint8Array {
	if (!data) {
		return INTERACTION_CLOSE;
	}

	switch (data.type) {
		case 'pickable': {
			return encodePickable(data);
		}
		case 'trade': {
			return encodeTrade(data);
		}
		case 'warp': {
			return encodeWarp(data);
		}
		case 'playerTrade': {
			return encodePlayerTrade(data);
		}
		default: {
			throw new Error(`Missing encoder for ${data}`);
		}
	}
}

export function encodePickable(pickable: PickableIntractableInterface) {
	const data = pickable.data;
	const message = pickable.data.message || '';
	const stringBuffer = encodeString(message);
	const bufferSize = BYTE_LEN_UINT8 /* type */ + BYTE_LEN_UINT32 /* id */ + BYTE_LEN_UINT8 /* len */ + (data.items.length * BYTE_LEN_UINT32) + (getBufferLengthWithLength(stringBuffer));
	const writer = createBinaryWriter(bufferSize);
	writeUint8(writer, IntractableInterfaceType.Pickable);
	writeUint8(writer, data.id);
	writeUint8(writer, data.items.length);
	for (let i = 0; i < data.items.length; i++) {
		writeUint32(writer, data.items[i]);
	}
	writeUint8Array(writer, stringBuffer!);

	return getWriterBuffer(writer);
}

const detailedTradeOffset = BYTE_LEN_UINT8 + BYTE_LEN_UINT8 + BYTE_LEN_UINT16 + BYTE_LEN_UINT16 + BYTE_LEN_UINT32 + BYTE_LEN_UINT8;
export function encodeTrade(trade: TradeIntractableInterface) {
	const data = trade.data;
	const message = encodeString(data.message || '');
	const names = data.trades.map(t => encodeString(t.name || ''));
	let stringBuffers = getBufferLengthWithLength(message);
	for (let i = 0; i < names.length; i++) {
		stringBuffers += getBufferLengthWithLength(names[i]);
	}

	const bufferSize = BYTE_LEN_UINT8 + BYTE_LEN_UINT8 + BYTE_LEN_UINT8 + (detailedTradeOffset * data.trades.length) + stringBuffers;
	const writer = createBinaryWriter(bufferSize);
	writeUint8(writer, IntractableInterfaceType.Trade);
	writeUint8(writer, data.id);
	writeUint8(writer, data.trades.length);
	for (let i = 0; i < data.trades.length; i++) {
		encodeDetailedTrade(writer, data.trades[i], names[i]);
	}
	writeUint8Array(writer, message);
	return getWriterBuffer(writer);
}

function encodeDetailedTrade(writer: BinaryWriter, detailed: DetailedTrade, name: (Uint8Array | null)) {
	writeUint8(writer, detailed.type);
	writeUint8(writer, detailed.id);
	writeUint16(writer, detailed.buyPrice || 0);
	writeUint16(writer, detailed.sellPrice || 0);
	writeUint32(writer, detailed.entity || 0);
	writeUint8(writer, detailed.have || 0);
	writeUint8Array(writer, name);
}

const warpsSize = BYTE_LEN_UINT8 + BYTE_LEN_UINT8;
function encodeWarp(warp: WarpIntractableInterface) {
	const data = warp.data;
	const strings = data.warps.map(w => [encodeString(w.name), encodeString(w.disabled || '')]);
	const msg = encodeString(data.name);
	let stringBufferSize = getBufferLengthWithLength(msg);
	for (let i = 0; i < strings.length; i++) {
		stringBufferSize += getBufferLengthWithLength(strings[i][0]) + getBufferLengthWithLength(strings[i][1]);
	}
	const bufferSize = BYTE_LEN_UINT8 + BYTE_LEN_UINT8 + BYTE_LEN_UINT8 + (warpsSize * data.warps.length) + stringBufferSize;
	const writer = createBinaryWriter(bufferSize);
	writeUint8(writer, IntractableInterfaceType.Warp);
	writeUint8(writer, data.id);
	writeUint8(writer, data.warps.length);
	for (let i = 0; i < data.warps.length; i++) {
		encodeWarpPoint(writer, data.warps[i], strings[i]);
	}
	writeUint8Array(writer, msg);
	return getWriterBuffer(writer);
}

function encodeWarpPoint(writer: BinaryWriter, warpPoint: WarpPoint, strings: (Uint8Array | null)[]) {
	writeUint8(writer, warpPoint.id);
	writeUint8(writer, warpPoint.selected ? 1 : 0);
	writeUint8Array(writer, strings[0]);
	writeUint8Array(writer, strings[1]);
}
//                          confirmed               price               itemsLen
const playerTradeEncode = (BYTE_LEN_UINT8 * 2) + (BYTE_LEN_UINT16 * 2) + (BYTE_LEN_UINT8 * 2);
const itemPointersOffset = BYTE_LEN_UINT8 * 3;
function encodePlayerTrade(playerTrade: PlayerTradeIntractableInterface) {
	const data = playerTrade.data;
	const itemsLen = BYTE_LEN_UINT8 + (data.receiver.items.length * BYTE_LEN_INV_ITEM) + BYTE_LEN_UINT8 + (data.sender.items.length * BYTE_LEN_INV_ITEM) + playerTradeEncode;
	const pointerLen = data.pointers.length * itemPointersOffset;
	const name = encodeString(data.name);
	const message = encodeString(data.message || '');
	const bufferSize = BYTE_LEN_UINT8 + itemsLen + BYTE_LEN_UINT8 + pointerLen + getBufferLengthWithLength(name) + getBufferLengthWithLength(message);
	const writer = createBinaryWriter(bufferSize);
	writeUint8(writer, IntractableInterfaceType.PlayerTrade);
	encodeOnePlayerTrade(writer, data.receiver);
	encodeOnePlayerTrade(writer, data.sender);
	writeBoolean(writer, !!data.invalid);

	encodeItemPointers(writer, data.pointers);
	writeUint8Array(writer, name);
	writeUint8Array(writer, message);
	return getWriterBuffer(writer);
}

function encodeOnePlayerTrade(writer: BinaryWriter, playerTrade: PlayerTrade) { // uint8 + uint16 + uint8 * 16 * 18
	writeUint8(writer, playerTrade.confirmed ? 1 : 0);
	writeUint16(writer, playerTrade.price);
	encodeItems(writer, playerTrade.items);
}

export function encodeItemPointers(writer: BinaryWriter, pointers: ItemPointerSlot[]) {
	writeUint8(writer, pointers.length);
	for (let i = 0; i < pointers.length; i++) {
		encodeItemPointer(writer, pointers[i]);
	}
}

export function encodeItemPointer(writer: BinaryWriter, pointer: ItemPointerSlot) {
	writeUint8(writer, pointer.selfIndex);
	writeUint8(writer, pointer.index);
	writeUint8(writer, pointer.count);
}
