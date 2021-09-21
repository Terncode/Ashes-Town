interface ScriptDescription {
	script?: string;
	audio?: string;
	contentLength: number;
}

type CallBackFail = (status: 'fail', error: Error, any?: undefined) => void;
type CallBackProgress = (status: 'progress', percent: number, fallback: string) => void;
type CallBackFinish = (status: 'finish', url: string, any?: undefined) => void;

type Callback = CallBackFail & CallBackProgress & CallBackFinish;

const loadableCache = new Map<string, number>();

export function fetchProgress(url: string, cb: Callback) {
	return new Promise<string>(async (resolve, reject) => {
		if (typeof ReadableStream === 'undefined') {
			cb('finish', url);
			resolve(url);
			return;
		}

		const response = await fetch(url, { cache: 'default' });
		if (!response.body) {
			throw new Error('Missing body');
		}

		if (loadableCache.size === 0) {
			const data = document.getElementById('loading-data');
			if (data) {
				const json: ScriptDescription[] = JSON.parse(data.innerHTML);
				for (const def of json) {
					const key = Object.keys(def).filter(e => e !== 'contentLength')[0];
					loadableCache.set((def as any/*any cuz ts just won't shut up*/)[key], def.contentLength);
				}
			}
		}

		const reader = response.body.getReader();
		const contentLengthHeader = response.headers.get('Content-Length');
		const dataContentLength =  DEVELOPMENT ? loadableCache.get(`${origin}${url}`) : loadableCache.get(url);
		const contentLength = contentLengthHeader ? parseInt(contentLengthHeader, 10) : dataContentLength;

		const progress = (percent: number, bytes: number) => {
			if (percent === -1)  {
				const mb = bytes * 1e-6;
				cb('progress', -1, `${mb.toFixed(2)}mb`);
				return;
			}
			cb('progress', Math.round(percent * 100) , '');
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
			cb('fail', error as Error);
			reject(error);
			return;
		}

		const blob = new Blob(arrays, { type: 'application/javascript' });
		const blobUrl = URL.createObjectURL(blob);
		cb('finish', blobUrl);
		resolve(blobUrl);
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
