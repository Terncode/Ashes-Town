import { BYTE_LEN_UINT16, BYTE_LEN_UINT8 } from '../binary/binaryConstants';
import { BinaryWriter, createBinaryWriter, getWriterBuffer, writeUint16, writeUint8 } from '../binary/binaryWriter';
import { InventoryItem, InventoryObject } from '../interfaces/interfaces';
import { getInventoryItemById } from '../inventory';

export const BYTE_LEN_INV_ITEM = BYTE_LEN_UINT16 + BYTE_LEN_UINT8; /* hash damage */
export function getItemsBufferSize(items: (InventoryItem | null)[]) {
	return (items.length * BYTE_LEN_INV_ITEM) + BYTE_LEN_UINT8 /* len */;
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

