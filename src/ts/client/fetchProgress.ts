import { ClientLoaderData } from '../common/interfaces/commonInterfaces';

export interface ProgressFetchError {
	type: 'fail';
	error: Error;
}

export interface ProgressFetchProgress {
	type: 'progress';
	percent: number;
	message: string;
}

export interface ProgressFetchFinish {
	type: 'finish';
	buffer: ArrayBuffer;
}

export type ProgressFetch = ProgressFetchProgress | ProgressFetchError | ProgressFetchFinish;
export type FetchCallback = (data: ProgressFetch) => void | Promise<void>;

const contentSizes = new Map<string, number>();

export function getClientLoaderData() {
	const scriptsData = document.getElementById('loader-data');
	if (!scriptsData) throw new Error('Missing loader data');
	return JSON.parse(scriptsData.innerHTML) as ClientLoaderData;
}

export function getClientLoaderUrlSize(url: string) {
	if (contentSizes.size) {
		const data = getClientLoaderData();
		data.scripts.forEach(e => contentSizes.set(e.src, e.size));
		data.audio?.forEach(e => contentSizes.set(e.src, e.size));
	}
	return contentSizes.get(url);
}

export function fetchProgress(url: string, cb: FetchCallback) {
	return new Promise<ArrayBuffer>((resolve, reject) => {
		if (typeof ReadableStream === 'undefined') {
			fetch(url, { cache: 'default' }).then(response => {
				response.arrayBuffer().then(buffer => {
					resolve(buffer);
					cb({
						type: 'finish',
						buffer
					});
				}).catch(reject);
			}).catch(reject);
			return;
		}

		fetch(url, { cache: 'default' }).then(async response => {
			if (!response.body) {
				throw new Error('Missing body');
			}

			const reader = response.body.getReader();
			const contentLengthHeader = response.headers.get('Content-Length');
			const contentLength = contentLengthHeader ? parseInt(contentLengthHeader, 10) : getClientLoaderUrlSize(url);

			const progress = (percent: number, bytes: number) => {
				if (percent === -1)  {
					const mb = bytes * 1e-6;
					cb({
						type: 'progress',
						percent: -1,
						message: `${mb.toFixed(2)}mb`,
					});
					return;
				}
				cb({
					type: 'progress',
					percent: Math.round(percent * 100),
					message: ''
				});
			};

			const arrays: Uint8Array[] = [];
			let read = 0;
			try {
				await arrayReader(reader, arrays, (bytes) => {
					read += bytes;
					if (!contentLength) {
						progress(-1, read);
					} else {
						let percent = read / contentLength;
						if (percent > 1) {
							percent = 1;
						}
						progress(percent, read);
					}
				});
			} catch (error) {
				cb({
					type: 'fail',
					error: error as Error,
				});
				reject(error);
				return;
			}

			let totalLength = arrays.reduce((acc, curr) => acc + curr.length, 0);
			let mergedArray = new Uint8Array(totalLength);
			let offset = 0;

			arrays.forEach(array => {
				mergedArray.set(array, offset);
				offset += array.length;
			});
			const buffer = mergedArray.buffer;
			resolve(buffer);
			cb({
				type: 'finish',
				buffer
			});
		});
	});
}

async function arrayReader(reader: ReadableStreamDefaultReader<Uint8Array>, arrays: Uint8Array[], progress: (number: number) => void) {
	let result = await reader.read();
	while (!result.done && result.value) {
		arrays.push(result.value);
		progress(result.value.byteLength);
		result = await reader.read();
	}
}
