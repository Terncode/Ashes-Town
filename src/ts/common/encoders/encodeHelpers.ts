import { stringLengthInBytes } from 'ag-sockets/dist/utf8';
/*
binary cheat sheet

type		   bits		max
Int8:   		1 		127+-
Uit8:   		1 		255+

Int16:  		2 		32767+-
Uit16:  		2 		65534+

Int32   		4  		2147483647+-
Uint32  		4 		4294967294

writeFloat32	4		00000000(8).00000000000000000000000(23)
writeFloat64	8		00000000000(11).0000000000000000000000000000000000000000000000000000(52)

*/

export const BYTE_LEN_INT8 = 1;
export const BYTE_LEN_UINT8 = 1;

export const BYTE_LEN_INT16 = 2;
export const BYTE_LEN_UINT16 = 2;

export const BYTE_LEN_INT32 = 4;
export const BYTE_LEN_UINT32 = 4;

export const BYTE_LEN_FLOAT32 = 4;
export const BYTE_LEN_FLOAT64 = 8;


export function getLength(value: number) {
	if (value < -1 || value > 0x7ffffffe) throw new Error('Invalid length value');
	value++;
	if (value === 0 || (value & 0xffffff80) === 0) {
		return BYTE_LEN_INT8;
	} else if ((value & 0xffffc000) === 0) {
		return BYTE_LEN_INT16;
	} else if ((value & 0xffe00000) === 0) {
		return BYTE_LEN_INT8 + BYTE_LEN_INT16;
	} else if ((value & 0xf0000000) === 0) {
		return BYTE_LEN_INT32;
	} else {
		return BYTE_LEN_INT8 + BYTE_LEN_INT32;
	}
}

export function getStringLengthWithLength(value: string) {
	const len = stringLengthInBytes(value);
	return getLength(len) + len;
}

export function getBufferLengthWithLength(buffer?: ArrayBufferLike | null) {
	return buffer ? getLength(buffer.byteLength) + buffer.byteLength : BYTE_LEN_UINT8;
}
