import { stringLengthInBytes } from './binaryUTF8';
import { BYTE_LEN_UINT8, BYTE_LEN_UINT16, BYTE_LEN_UINT32, BYTE_LEN_INT8,
	BYTE_LEN_INT16, BYTE_LEN_INT32, BYTE_LEN_FLOAT32, BYTE_LEN_FLOAT64 } from './binaryConstants';


export function getLength(value: number) {
	if (value < -1 || value > 0x7ffffffe) throw new Error('Invalid length value');
	value++;
	if (value === 0 || (value & 0xffffff80) === 0) {
		return BYTE_LEN_UINT8;
	} else if ((value & 0xffffc000) === 0) {
		return BYTE_LEN_UINT16;
	} else if ((value & 0xffe00000) === 0) {
		return BYTE_LEN_UINT8 + BYTE_LEN_UINT16;
	} else if ((value & 0xf0000000) === 0) {
		return BYTE_LEN_UINT32;
	} else {
		return BYTE_LEN_UINT8 + BYTE_LEN_UINT32;
	}
}

const floats = new Float32Array(1);
export function getAnyLength(value: any, strings: Map<string, number>) {
	if (value === undefined) {
		return BYTE_LEN_UINT8;
	} else if (value === null) {
		return BYTE_LEN_UINT8;
	} else if (value === true) {
		return BYTE_LEN_UINT8;
	} else if (value === false) {
		return BYTE_LEN_UINT8;
	} else if (typeof value === 'number') {
		if ((value >>> 0) === value) {
			value = value >>> 0;

			if (value & 0xffff0000) {
				return BYTE_LEN_UINT8 + BYTE_LEN_UINT32;
			} else if (value & 0xff00) {
				return BYTE_LEN_UINT8 + BYTE_LEN_UINT16;
			} else if (value & 0xe0) {
				return BYTE_LEN_UINT8 + BYTE_LEN_UINT8;
			} else {
				return BYTE_LEN_UINT8;
			}
		} else if ((value | 0) === value) {
			value = value | 0;

			if (value > -32 && value <= -1) {
				return BYTE_LEN_UINT8;
			} else if (value >= -128 && value <= 127) {
				return BYTE_LEN_UINT8 + BYTE_LEN_INT8;
			} else if (value >= -32768 && value <= 32767) {
				return BYTE_LEN_UINT8 + BYTE_LEN_INT16;
			} else {
				return BYTE_LEN_UINT8 + BYTE_LEN_INT32;
			}
		} else {
			floats[0] = value;

			if (floats[0] === value) {
				return BYTE_LEN_UINT8 + BYTE_LEN_FLOAT32;
			} else {
				return BYTE_LEN_UINT8 + BYTE_LEN_FLOAT64;
			}
		}
	} else if (typeof value === 'string') {
		const index = strings.get(value);

		if (index !== undefined) {
			return getShortLength(index);
		} else {
			const length = stringLengthInBytes(value);
			strings.set(value, strings.size);
			return getShortLength(length) + stringLengthInBytes(value);
		}
	} else if (Array.isArray(value)) {
		const length = value.length;
		let len = getShortLength(length);

		for (let i = 0; i < length; i++) {
			len += getAnyLength(value[i], strings);
		}
		return len;
	} else if (typeof value === 'object') {
		if (value instanceof Uint8Array) {
			return BYTE_LEN_UINT8 + getBufferLengthWithLength(value);
		} else {
			const keys = Object.keys(value);
			let len = getShortLength(keys.length);

			for (let i = 0; i < keys.length; i++) {
				const key = keys[i];
				const index = strings.get(key);

				if (index === undefined) {
					const bytes = stringLengthInBytes(key);
					len += getLength(bytes) + bytes;

					if (key) {
						strings.set(key, strings.size);
					}
				} else {
					len += getLength(0) + getLength(index);
				}

				len += getAnyLength(value[key], strings);
			}
			return len;
		}
	} else {
		throw new Error(`Invalid type: ${value}`);
	}
}

function getShortLength(length: number) {
	return length < 31 ? BYTE_LEN_UINT8 : BYTE_LEN_UINT8 + getLength(length);
}

export function getStringLengthWithLength(value?: string | null) {
	if (value == null)
		return BYTE_LEN_UINT8;
	const len = stringLengthInBytes(value);
	return getLength(len) + len;
}

export function getBufferLengthWithLength(buffer?: Uint8Array | ArrayBufferLike | null) {
	return buffer ? getLength(buffer.byteLength) + buffer.byteLength : BYTE_LEN_UINT8;
}
