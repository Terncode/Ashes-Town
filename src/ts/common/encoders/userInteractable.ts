import { createBinaryReader, createBinaryWriter, getWriterBuffer, readUint16, readUint32, readUint8, writeUint16, writeUint32, writeUint8 } from 'ag-sockets/dist/browser';
import { PlayerTradeDeal, PlayerTradeType, TradeDeal } from '../interfaces';
import { OFFSET_UINT16, OFFSET_UINT32, OFFSET_UINT8 } from './encodeHelpers';
import { decodeItemPointers } from './interactableDecoder';
import { encodeItemPointers } from './interactableEncoder';

const TRADE_BUFFER_SIZE = OFFSET_UINT16 + OFFSET_UINT8;
export function encodeTradeHash(price: number, sell: boolean) {
	const writer = createBinaryWriter(TRADE_BUFFER_SIZE);
	writeUint16(writer, price);
	writeUint8(writer, sell ? 1 : 0);

	return getWriterBuffer(writer);
}

export function decodeTradeHash(buffer: Uint8Array): TradeDeal {
	const reader = createBinaryReader(buffer);
	const price = readUint16(reader);
	const sell = !!readUint8(reader);
	return { price, sell };
}

export function encodePlayerDeal(data: PlayerTradeDeal) {
	switch (data.type) {
		case 'cancel': {
			const writer = createBinaryWriter(OFFSET_UINT8);
			writeUint8(writer, PlayerTradeType.Cancel);
			return getWriterBuffer(writer);
		}
		case 'confirm': {
			const writer = createBinaryWriter(OFFSET_UINT8 + OFFSET_UINT8 + OFFSET_UINT32);
			writeUint8(writer, PlayerTradeType.Confirm);
			writeUint8(writer, data.value ? 1 : 0);
			writeUint32(writer, data.hash || 0);
			return getWriterBuffer(writer);
		}
		case 'price': {
			const writer = createBinaryWriter(OFFSET_UINT8 + OFFSET_UINT32);
			writeUint8(writer, PlayerTradeType.Price);
			writeUint32(writer, data.value);
			return getWriterBuffer(writer);
		}
		case 'inventory': {
			const writer = createBinaryWriter(OFFSET_UINT8 + OFFSET_UINT8 + (data.value.length * (OFFSET_UINT8 * 3)));
			writeUint8(writer, PlayerTradeType.Inventory);
			encodeItemPointers(writer, data.value);
			return getWriterBuffer(writer);
		}
		default: {
			throw new Error('Unknown encoder');
		}
	}
}


export function decodePlayerTradeDeal(buffer: Uint8Array): PlayerTradeDeal {
	const reader = createBinaryReader(buffer);
	const type = readUint8(reader) as PlayerTradeType;
	switch (type) {
		case PlayerTradeType.Cancel: {
			return { type: 'cancel' };
		}
		case PlayerTradeType.Confirm: {
			const value = !!readUint8(reader);
			const hash = readUint32(reader);
			return { type: 'confirm', value, hash };
		}
		case PlayerTradeType.Price: {
			const value = readUint32(reader);
			return { type: 'price', value };
		}
		case PlayerTradeType.Inventory: {
			const value = decodeItemPointers(reader);
			return { type: 'inventory', value };
		}
		default:
			throw new Error('Invalid player deal enum');
	}
}
