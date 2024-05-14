import { BinaryReader, createBinaryReader, readUint16, readUint8 } from '../binary/binaryReader';
import { InventoryItem, InventoryObject } from '../interfaces/interfaces';
import { getInventoryItemByHash } from '../inventory';

export function decodeInventory(buffer: Uint8Array): InventoryObject {
	const reader = createBinaryReader(buffer);
	const inventoryBuilder: InventoryObject = {
		items: decodeItems(reader)
	};
	return inventoryBuilder;
}

export function decodeItems(reader: BinaryReader) {
	const length = readUint8(reader);
	const items: (InventoryItem | null)[] = [];
	for (let i = 0; i < length; i++) {
		items.push(decodeItem(reader));
	}
	return items;
}

export function decodeItem(reader: BinaryReader) {
	const hash = readUint16(reader);
	const countOrDurability = readUint8(reader);
	if (hash) {
		const createInventoryItem = getInventoryItemByHash(hash);
		if (createInventoryItem) {
			if (createInventoryItem.maxDurability) {
				return createInventoryItem(1, countOrDurability);
			} else {
				return createInventoryItem(countOrDurability);
			}
		} else { // Should not happen!
			console.error(`Received none existing hash!`);
		}
	}
	return null;
}
