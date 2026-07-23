import { BinaryReader, createBinaryReader, readUint16, readUint32, readUint8, readUint8Array } from '../binary/binaryReader';
import { decodeStringFromUint8Array } from '../binary/binaryUTF8';
import {
	DetailedTrade, IntractableInterface, IntractableInterfaceType, ItemPointerSlot, PickableIntractableInterface,
	PlayerTrade, PlayerTradeIntractableInterface, TradeIntractableInterface, WarpIntractableInterface, WarpPoint
} from '../interfaces/interfaces';
import { decodeItems } from './inventoryDecoder';

export function decodeIntractableInterface(buffer: Uint8Array): IntractableInterface | undefined  {
	const reader = createBinaryReader(buffer);
	const type = readUint8(reader);
	switch (type) {
		case IntractableInterfaceType.Pickable: {
			return decodePickable(reader);
		}
		case IntractableInterfaceType.Trade: {
			return decodeTrade(reader);
		}
		case IntractableInterfaceType.Warp: {
			return decodeWarp(reader);
		}
		case IntractableInterfaceType.PlayerTrade: {
			return decodePlayerTrade(reader);
		}
		case IntractableInterfaceType.None: {
			return undefined;
		}
		default:
			throw new Error(`missing encoding ${type}`);
	}

}

export function decodePickable(reader: BinaryReader): PickableIntractableInterface {
	const id = readUint32(reader);
	const itemsLen = readUint8(reader);
	const items: number[] = [];
	for (let i = 0; i < itemsLen; i++) {
		items.push(readUint32(reader));
	}
	const message = decodeStringFromUint8Array(readUint8Array(reader)) || '';
	return {
		type: 'pickable',
		data: { id, items, message }
	};
}

function decodeTrade(reader: BinaryReader): TradeIntractableInterface {
	const id = readUint32(reader);
	const len = readUint8(reader);
	const trades: DetailedTrade[] = [];
	for (let i = 0; i < len; i++) {
		trades.push(decodeDetailedTrade(reader));
	}
	const message = decodeStringFromUint8Array(readUint8Array(reader)) || '';
	return {
		type:'trade',
		data: { id, trades, message }
	};
}

function decodeDetailedTrade(reader: BinaryReader): DetailedTrade {
	const type = readUint8(reader);
	const id = readUint8(reader);
	const buyPrice = readUint16(reader);
	const sellPrice = readUint16(reader);
	const entity = readUint32(reader);
	const have = readUint8(reader);
	const name = decodeStringFromUint8Array(readUint8Array(reader)) || undefined;
	return {
		id,type,
		buyPrice: buyPrice || undefined,
		entity: entity || undefined,
		have: have || undefined,
		sellPrice: sellPrice || undefined,
		name,
	};
}

function decodeWarp(reader: BinaryReader): WarpIntractableInterface {
	const warps: WarpPoint[] = [];
	const id = readUint8(reader);
	const len = readUint8(reader);
	for (let i = 0; i < len; i++) {
		warps.push(decodeWarpPoint(reader));
	}
	const name = decodeStringFromUint8Array(readUint8Array(reader)) || '';
	return {
		type:'warp',
		data: { id, name, warps	}
	};
}

function decodeWarpPoint(reader: BinaryReader): WarpPoint {
	const id = readUint8(reader);
	const selected = !!readUint8(reader);
	const name = decodeStringFromUint8Array(readUint8Array(reader)) || '';
	const disabled = decodeStringFromUint8Array(readUint8Array(reader)) || undefined;
	return { id, name, selected, disabled };
}

function decodePlayerTrade(reader: BinaryReader): PlayerTradeIntractableInterface {
	const receiver = decodeOneTrade(reader);
	const sender = decodeOneTrade(reader);
	const invalid = !!readUint8(reader);
	const pointers = decodeItemPointers(reader);

	const name = decodeStringFromUint8Array(readUint8Array(reader)) || '';
	const message = decodeStringFromUint8Array(readUint8Array(reader)) || undefined;

	return {
		type: 'playerTrade',
		data: {
			receiver,
			sender,
			name,
			message,
			invalid,
			pointers,
		}
	};
}
function decodeOneTrade(reader:BinaryReader): PlayerTrade {
	const confirmed = !!readUint8(reader);
	const price = readUint16(reader);
	const items = decodeItems(reader);
	return { confirmed, items, price };
}

export function decodeItemPointers(reader: BinaryReader) {
	const pointers: ItemPointerSlot[] = [];
	const len = readUint8(reader);
	for (let i = 0; i < len; i++) {
		pointers.push(decodePointer(reader));
	}
	return pointers;
}

export function decodePointer(reader: BinaryReader): ItemPointerSlot {
	const selfIndex = readUint8(reader);
	const index = readUint8(reader);
	const count = readUint8(reader);
	return { selfIndex, index, count };
}
