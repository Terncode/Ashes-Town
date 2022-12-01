import { BinaryWriter, createBinaryWriter, getWriterBuffer, writeUint16, writeUint8 } from 'ag-sockets/dist/browser';

import { InventoryItem, InventoryObject } from '../interfaces';
import { getInventoryItemById } from '../inventory';
import { OFFSET_UINT8, OFFSET_UINT16 } from './encodeHelpers';

export const ITEM_OFFSET_SIZE = OFFSET_UINT16 + OFFSET_UINT8; /* hash damage */
export function getItemsBufferSize(items: (InventoryItem | null)[]) {
	return (items.length * ITEM_OFFSET_SIZE) + OFFSET_UINT8 /* len */;
}

export function encodeInventory(inventory: InventoryObject) {
	const writer = createBinaryWriter(getItemsBufferSize(inventory.items));

	encodeItems(writer, inventory.items);
	return getWriterBuffer(writer);
}

export function encodeItems(writer: BinaryWriter, items: (InventoryItem | null)[]) {
	writeUint8(writer, items.length);

	for (let i = 0; i < items.length; i++) {
		encodeItem(writer, items[i]);
	}
}

export function encodeItem(writer: BinaryWriter, item: (InventoryItem | null)) {
	if (item) {
		const des = getInventoryItemById(item.id)!;
		writeUint16(writer, des.hash); // offset 2
		writeUint8(writer, des.maxDurability ? item.damage! : item.quantity); // count or durability ); // offset 1
	} else {
		writeUint16(writer, 0);
		writeUint8(writer, 0);
	}
}

