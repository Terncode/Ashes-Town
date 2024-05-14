import { BinaryWriter, writeUint16 } from 'ag-sockets';
import { BYTE_LEN_INT8, BYTE_LEN_UINT16, BYTE_LEN_UINT32, BYTE_LEN_UINT8 } from '../binary/binaryConstants';
import { getLength } from '../binary/binaryLength';
import { createBinaryWriter, getWriterBuffer, writeBoolean, writeLength, writeUint32, writeUint8 } from '../binary/binaryWriter';
import { PartyFlags } from '../interfaces/interfaces';
import { PartyUpdate } from './partyDecoder';

export function encodePartyNormal(clients: [number, PartyFlags][], pending: [number, PartyFlags][]) {
	const arrLen = clients.length + pending.length;
	const bufferLen = (arrLen * BYTE_LEN_UINT32) + (arrLen * BYTE_LEN_UINT8);
	const lenSize = getLength(arrLen);
	const writer = createBinaryWriter(BYTE_LEN_INT8 + lenSize + bufferLen);
	writeUint8(writer, PartyUpdate.FullNormal);
	writeLength(writer, arrLen);
	writePartyMembers(writer, clients);
	writePartyMembers(writer, pending);

	return getWriterBuffer(writer);
}

export function encodePartyPvp(clients: [number, PartyFlags, number, number, number][], pending: [number, PartyFlags][]) {
	const bufferLen0 = (clients.length * BYTE_LEN_UINT32) + (clients.length * BYTE_LEN_UINT8) + (clients.length * BYTE_LEN_UINT16 * 3);
	const bufferLen1 = (pending.length * BYTE_LEN_UINT32) + (pending.length * BYTE_LEN_UINT8);
	const lenSize0 = getLength(clients.length);
	const lenSize1 = getLength(pending.length);
	const writer = createBinaryWriter(BYTE_LEN_INT8 + lenSize0 + lenSize1 + bufferLen0 + bufferLen1);
	writeUint8(writer, PartyUpdate.FullPvp);
	writeLength(writer, clients.length);
	writePartyPvpMembers(writer, clients);
	writeLength(writer, pending.length);
	writePartyMembers(writer, pending);

	return getWriterBuffer(writer);
}


const partialPartyUpdateWriterSize = BYTE_LEN_UINT8 + BYTE_LEN_UINT32+ BYTE_LEN_UINT16 + BYTE_LEN_UINT16;
export function encodePartyPvpUpdate(client: number, death: number, kills: number, killedBy?: number) {
	const writer = createBinaryWriter(killedBy ? partialPartyUpdateWriterSize + BYTE_LEN_UINT32 :  partialPartyUpdateWriterSize);
	writeUint8(writer, PartyUpdate.PvpStatusUpdate);
	writeUint32(writer, client);
	writeUint16(writer, death);
	writeUint16(writer, kills);
	if (killedBy) {
		writeUint32(writer, killedBy);
	}
	return getWriterBuffer(writer);
}

const partialPartyUpdateHealthWriterSize = BYTE_LEN_UINT8 + BYTE_LEN_UINT32 + BYTE_LEN_UINT16;
export function encodePartyHealthUpdate(client: number, health: number) {
	const writer = createBinaryWriter(partialPartyUpdateHealthWriterSize);
	writeUint8(writer, PartyUpdate.HealthUpdate);
	writeUint32(writer, client);
	writeUint16(writer, health);
	return getWriterBuffer(writer);
}

export function encodeAnnouncement(on: boolean) {
	const writer = createBinaryWriter(BYTE_LEN_INT8 + BYTE_LEN_INT8);

	writeUint8(writer, PartyUpdate.PvpAnnounce);
	writeBoolean(writer, on);

	return getWriterBuffer(writer);
}

export function writePartyMembers(writer: BinaryWriter, clients: [number, PartyFlags][],) {
	for (const [id, flags] of clients) {
		writeUint32(writer, id);
		writeUint8(writer, flags);
	}
}

export function writePartyPvpMembers(writer: BinaryWriter, clients: [number, PartyFlags, number, number, number][],) {
	for (const [id, flags,  death, kills, health] of clients) {
		writeUint32(writer, id);
		writeUint8(writer, flags);
		writeUint16(writer, death);
		writeUint16(writer, kills);
		writeUint16(writer, health);
	}
}
