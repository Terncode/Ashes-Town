import { BinaryType, BinarySpecial, BYTE_LEN_INT16, BYTE_LEN_INT32, BYTE_LEN_INT8,
	BYTE_LEN_UINT8, BYTE_LEN_FLOAT32, BYTE_LEN_UINT16, BYTE_LEN_FLOAT64, BinaryNumberType, BYTE_LEN_UINT32 } from './binaryConstants';
import { decodeString } from './binaryUTF8';

export interface BinaryReader {
	view: DataView;
	offset: number;
}

export function createBinaryReader(buffer: Uint8Array): BinaryReader {
	const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
	const offset = 0;
	return { view, offset };
}

export function createBinaryReaderFromBuffer(buffer: ArrayBuffer, byteOffset: number, byteLength: number): BinaryReader {
	const view = new DataView(buffer, byteOffset, byteLength);
	const offset = 0;
	return { view, offset };
}

export function getBinaryReaderBuffer(reader: BinaryReader) {
	return new Uint8Array(reader.view.buffer, reader.view.byteOffset, reader.view.byteLength);
}

export function readInt8(reader: BinaryReader) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_INT8;
	return reader.view.getInt8(offset);
}

export function readUint8(reader: BinaryReader) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_UINT8;
	return reader.view.getUint8(offset);
}

export function readInt16(reader: BinaryReader, littleEndian = true) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_INT16;
	return reader.view.getInt16(offset, littleEndian);
}

export function readUint16(reader: BinaryReader, littleEndian = true) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_UINT16;
	return reader.view.getUint16(offset, littleEndian);
}

export function readInt32(reader: BinaryReader, littleEndian = true) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_INT32;
	return reader.view.getInt32(offset, littleEndian);
}

export function readUint32(reader: BinaryReader, littleEndian = true) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_UINT32;
	return reader.view.getUint32(offset, littleEndian);
}

export function readFloat32(reader: BinaryReader, littleEndian = true) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_FLOAT32;
	return reader.view.getFloat32(offset, littleEndian);
}

export function readFloat64(reader: BinaryReader, littleEndian = true) {
	const offset = reader.offset;
	reader.offset += BYTE_LEN_FLOAT64;
	return reader.view.getFloat64(offset, littleEndian);
}

export function readBytes(reader: BinaryReader, length: number) {
	const offset = reader.offset;
	reader.offset += length;
	return new Uint8Array(reader.view.buffer, reader.view.byteOffset + offset, length);
}

export function readArrayBuffer(reader: BinaryReader) {
	const length = readLength(reader);
	if (length === -1) return null;

	const offset = reader.offset;
	reader.offset += length;
	return reader.view.buffer.slice(reader.view.byteOffset + offset, offset + length);
}

export function readBoolean(reader: BinaryReader) {
	return readUint8(reader) === 1;
}

export function readArray<T>(reader: BinaryReader, readOne: (reader: BinaryReader) => T): T[] | null {
	const length = readLength(reader);

	if (length === -1) return null;

	const result: T[] = [];

	for (let i = 0; i < length; i++) {
		result.push(readOne(reader));
	}

	return result;
}

export function readString(reader: BinaryReader) {
	const length = readLength(reader);
	if (length === -1) return null;
	const result = decodeString(reader.view, reader.offset, length);
	reader.offset += length;
	return result;
}

export function readObject(reader: BinaryReader, cloneBinaryTypedArrays = false) {
	return readAny(reader, [], cloneBinaryTypedArrays);
}

export function readLength(reader: BinaryReader) {
	let length = 0;
	let shift = 0;
	let b = 0;

	do {
		b = readUint8(reader);
		length = length | ((b & 0x7f) << shift);
		shift += 7;
	} while (b & 0x80);

	return length - 1;
}

export function readUint8Array(reader: BinaryReader) {
	const length = readLength(reader);
	if (length === -1) return null;
	return readBytes(reader, length);
}

function readShortLength(reader: BinaryReader, length: number) {
	return length === 0x1f ? readLength(reader) : length;
}

export function readAny(reader: BinaryReader, strings: string[], cloneBinaryTypedArrays: boolean): any {
	const byte = readUint8(reader);
	const type = byte & 0xe0;
	const value = byte & 0x1f;

	switch (type) {
		case BinaryType.Special:
			switch (value) {
				case BinarySpecial.Undefined: return undefined;
				case BinarySpecial.Null: return null;
				case BinarySpecial.True: return true;
				case BinarySpecial.False: return false;
				case BinarySpecial.Uint8Array: {
					const value = readUint8Array(reader);
					if (value && cloneBinaryTypedArrays) return value.slice();
					return value;
				}
				default: throw new Error(`Incorrect value (${value}, ${byte})`);
			}
		case BinaryType.Number:
			switch (value) {
				case BinaryNumberType.Int8: return readInt8(reader);
				case BinaryNumberType.Uint8: return readUint8(reader);
				case BinaryNumberType.Int16: return readInt16(reader);
				case BinaryNumberType.Uint16: return readUint16(reader);
				case BinaryNumberType.Int32: return readInt32(reader);
				case BinaryNumberType.Uint32: return readUint32(reader);
				case BinaryNumberType.Float32: return readFloat32(reader);
				case BinaryNumberType.Float64: return readFloat64(reader);
				default: throw new Error(`Incorrect value (${value}, ${byte})`);
			}
		case BinaryType.TinyPositiveNumber:
			return value;
		case BinaryType.TinyNegativeNumber:
			return -(value + 1);
		case BinaryType.String: {
			const length = readShortLength(reader, value);
			const result = decodeString(reader.view, reader.offset, length)!;
			reader.offset += length;
			strings.push(result);
			return result;
		}
		case BinaryType.StringRef: {
			const index = readShortLength(reader, value);
			return strings[index];
		}
		case BinaryType.Array: {
			const length = readShortLength(reader, value);
			const array: any[] = [];

			for (let i = 0; i < length; i++) {
				array.push(readAny(reader, strings, cloneBinaryTypedArrays));
			}

			return array;
		}
		case BinaryType.Object: {
			const length = readShortLength(reader, value);
			const obj: any = {};

			for (let i = 0; i < length; i++) {
				const length = readLength(reader);
				let key;

				if (length) {
					key = decodeString(reader.view, reader.offset, length)!;
					reader.offset += length;
					strings.push(key);
				} else {
					const index = readLength(reader);
					key = strings[index];
				}

				obj[key] = readAny(reader, strings, cloneBinaryTypedArrays);
			}

			return obj;
		}
		default: throw new Error(`Incorrect type (${type}, ${byte})`);
	}
}
