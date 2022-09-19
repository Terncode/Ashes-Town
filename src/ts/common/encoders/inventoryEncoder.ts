import { createBinaryReader, createBinaryWriter, getWriterBuffer, readUint16, readUint8, writeUint16, writeUint8 } from 'ag-sockets/dist/browser';
import { INVENTORY_ROW_SIZE, SUPPORTED_INV_ROWS } from '../constants';
import { InventoryObject } from '../interfaces';
import { getInventoryItemByHash, getInventoryItemById } from '../inventory';

const BUFFER_SIZE = (SUPPORTED_INV_ROWS.supporter3 + 1) * INVENTORY_ROW_SIZE * 3/* 2(unit16) + 1(unit1) */ + 1;
export function encodeInventory(inventory: InventoryObject) {
	const writer = createBinaryWriter(BUFFER_SIZE);

	writeUint8(writer, inventory.items.length);

	for (let i = 0; i < inventory.items.length; i++) {
		const item = inventory.items[i];
		if (item) {
			const des = getInventoryItemById(item.id)!;
			writeUint16(writer, des.hash); // offset 2
			writeUint8(writer, des.maxDurability ? item.damage! : item.quantity); // count or durability ); // offset 1
		} else {
			writeUint16(writer, 0);
			writeUint8(writer, 0);
		}
	}
	return getWriterBuffer(writer);
}

export function decodeInventory(buffer: Uint8Array): InventoryObject {
	const reader = createBinaryReader(buffer);
	const inventoryBuilder: InventoryObject = {
		items: []
	};
	const length = readUint8(reader);

	for (let i = 0; i < length; i++) {
		const hash = readUint16(reader);
		const countOrDurability = readUint8(reader);
		if (hash) {
			const createInventoryItem = getInventoryItemByHash(hash);
			if (createInventoryItem) {
				if (createInventoryItem.maxDurability) {
					inventoryBuilder.items.push(createInventoryItem(1, countOrDurability));
				} else {
					inventoryBuilder.items.push(createInventoryItem(countOrDurability));
				}
			} else { // Should not happen!
				console.error(`Received none existing hash!`);
				inventoryBuilder.items.push(null);
			}
		} else {
			inventoryBuilder.items.push(null);
		}
	}

	return inventoryBuilder;
}
