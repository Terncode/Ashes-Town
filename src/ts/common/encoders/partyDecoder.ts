import { BinaryReader, readBoolean, readUint16, readUint32 } from 'ag-sockets';
import { createBinaryReader, readLength, readUint8 } from '../binary/binaryReader';
import { PartyFlags } from '../interfaces/interfaces';

export enum PartyUpdate {
    FullNormal = 1,
    FullPvp = 2,
    PvpAnnounce = 3,
    PvpStatusUpdate = 4,
    HealthUpdate = 5,
}

interface PartyUpdateNormal {
    type: 'normal',
    members: [number, PartyFlags][];
}

interface PartyUpdatePvp {
    type: 'pvp',
    members: [number, PartyFlags, number, number, number][];
    pending: [number, PartyFlags][];
}


interface PartyUpdateAnnouncePvp {
    type: 'announce',
    pvp: boolean;
}

interface PartyUpdatePvpStatusUpdate {
    type: 'pvp-update',
    member: number;
    deaths: number;
    kills: number;
    killedBy?: number;
}

interface PartyUpdateHealthUpdate {
    type: 'health-update',
    member: number;
    health: number;
}


export function decodeParty(buffer: Uint8Array | undefined) {
	if (!buffer) {
		return undefined;
	}
	const reader = createBinaryReader(buffer);
	const type = readUint8(reader) as PartyUpdate;
	switch (type) {
		case PartyUpdate.FullNormal: {
			return decodeNormalParty(reader);
		}
		case PartyUpdate.FullPvp: {
			return decodePvpParty(reader);
		}
		case PartyUpdate.PvpAnnounce: {
			return decodePvpAnnouncement(reader);
		}
		case PartyUpdate.PvpStatusUpdate: {
			return decodePvpStatus(reader);
		}
		case PartyUpdate.HealthUpdate: {
			return decodeHealthUpdate(reader);
		}
		default: {
			throw new Error(`Invalid party update ${type}`);
		}
	}
}

export function decodeNormalParty(reader: BinaryReader): PartyUpdateNormal {
	const members = readMembersShort(reader);
	return { type: 'normal', members };
}

export function decodePvpParty(reader: BinaryReader): PartyUpdatePvp {
	const members = readMembersFull(reader);
	const pending = readMembersShort(reader);

	return { type: 'pvp', members, pending };
}


export function decodePvpAnnouncement(reader: BinaryReader): PartyUpdateAnnouncePvp {
	const pvp = readBoolean(reader);
	return {
		type: 'announce',
		pvp,
	};
}

export function decodePvpStatus(reader: BinaryReader): PartyUpdatePvpStatusUpdate {
	const member = readUint32(reader);
	const deaths = readUint16(reader);
	const kills = readUint16(reader);
	let killedBy: number | undefined;
	if (reader.offset < reader.view.byteLength) {
		killedBy = readUint32(reader);
	}

	return {
		type: 'pvp-update',
		deaths,
		member,
		kills,
		killedBy
	};
}

export function decodeHealthUpdate(reader: BinaryReader): PartyUpdateHealthUpdate {
	const member = readUint32(reader);
	const health = readUint16(reader);

	return {
		type: 'health-update',
		member, health,
	};
}

function readMembersShort(reader: BinaryReader) {
	const len = readLength(reader);
	const members: [number, PartyFlags][] = [];
	for (let i = 0; i < len; i++) {
		const id = readUint32(reader);
		const flags = readUint8(reader);
		members.push([id, flags]);
	}
	return members;
}

function readMembersFull(reader: BinaryReader) {
	const len = readLength(reader);
	const members: [number, PartyFlags, number, number, number][] = [];
	for (let i = 0; i < len; i++) {
		const id = readUint32(reader);
		const flags = readUint8(reader);
		const death = readUint16(reader);
		const kills = readUint16(reader);
		const health = readUint16(reader);
		members.push([id, flags, death, kills, health]);
	}
	return members;
}
