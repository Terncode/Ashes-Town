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

export const OFFSET_INT8 = 1;
export const OFFSET_UINT8 = 1;

export const OFFSET_INT16 = 2;
export const OFFSET_UINT16 = 2;

export const OFFSET_INT32 = 4;
export const OFFSET_UINT32 = 4;

export const OFFSET_FLOAT32 = 4;
export const OFFSET_FLOAT64 = 8;

export function getStringLenBytes(buffer: Uint8Array | null) {
	if (!buffer) {
		return OFFSET_INT8;
	}
	//          len
	return (OFFSET_UINT8 + OFFSET_UINT32) + buffer.byteLength;
}
