import { noop } from 'lodash';
import { AUDIO_FORMATS, SECOND } from '../common/constants';
import { delay, isErrorAlike } from '../common/utils';
import { audioFiles } from '../generated/audioFiles';
import { FetchCallback, fetchProgress, getClientLoaderData } from './fetchProgress';
import { getUrl } from './rev';
import { Howler } from 'howler';
import { canLoadAudio } from './data';

type LoaderKey = 'audio';
type Loader = (cb: FetchCallback) => Promise<ArrayBuffer>;

interface GameFileLoader<T> {
	name: string;
	key: LoaderKey;
	status?: number;
	canSkip: boolean;
	load: Loader;
	canContinueAfterError: boolean;
	error?: string;
	data?: T;
	loaded?: Promise<ArrayBuffer> | ArrayBuffer;
}

const loaders: GameFileLoader<any>[] = [];

export function registerLoader<T>(
	name: string, key: LoaderKey, canSkip: boolean, load: Loader,
	attachData: (cb: (data: T) => void) => void = noop, canContinueAfterError = false) {
	const loader = {
		canSkip, key, name, load, canContinueAfterError,
	} as GameFileLoader<T>;
	attachData((finishedData: T) => {
		loader.data = finishedData;
	});

	loaders.push(loader);
}

const SIMULATE_LOADERS = false;

if (DEVELOPMENT && SIMULATE_LOADERS) {
	const createDevLoader = (name: string,key: string, canSkip: boolean) => {
		registerLoader(name, key as any, canSkip, (async cb => {
			for (let i = 0; i < 100; i++) {
				await delay(100);
				cb({
					type: 'progress',
					percent: i,
					message: ''
				});
			}
			cb({
				type: 'finish',
				buffer: new Uint8Array().buffer
			});
			return new Uint8Array().buffer;
		}));
	};
	createDevLoader('Development0', 'dev', true);
	createDevLoader('Development1', 'dev2', false);
}

function getAudioLoader(): { callback: Loader } | undefined {
	for (const format of AUDIO_FORMATS) {
		if (Howler.codecs(format)) {
			const callback: Loader = cb => fetchProgress(getUrl(`audio/${audioFiles.fileName}.${format}`), cb);
			return { callback };
		}
	}
	return undefined;
}

if (canLoadAudio) {
	const audioLoader = getAudioLoader();
	if (audioLoader) {
		registerLoader('Audio', 'audio', true, audioLoader.callback, (cb => cb)(), true);
	}
}

export function getLoadedFileUnsafe(key: LoaderKey): ArrayBuffer {
	const loader = loaders.find(e => e.key === key)!;
	return loader.loaded! as unknown as ArrayBuffer;
}

export function getLoadedFile<T>(key: LoaderKey): Promise<[ArrayBuffer | undefined, T]>  {
	const loader = loaders.find(e => e.key === key)!;
	if (!loader) throw new Error('Loader does not exist');
	if (loader.error) {
		throw new Error(loader.error);
	}
	const { loaded } = loader;
	if (loaded instanceof Promise) {
		return new Promise((resolve, reject) => {
			loaded.then(e => {
				resolve([e, loader.data]);
			}).catch(reject);
		});
	} else {
		return Promise.resolve<any>([loader.loaded, loader.data]);
	}
}

export async function startLoader(cb: (currentScript: number, totalScripts: number,
	canSkip: boolean,name: string, progress: number, fallback: string) => boolean) {
	loaders.sort((a, b) => Number(a.canSkip) - Number(b.canSkip));
	// eslint-disable-next-line no-async-promise-executor
	return new Promise<void>(async (resolveOuter, rejectOuter) => {
		const loaderMap = new Map<LoaderKey, [(any: unknown) => void, (error: unknown) => void]>();
		for (const loader of loaders) {
			loader.loaded = new Promise<any>((resolve, reject) => {
				loaderMap.set(loader.key, [resolve, reject]);
			});
		}
		for (let i = 0; i < loaders.length; i++) {
			const loader = loaders[i];
			const [ resolve, reject ] = loaderMap.get(loader.key)!;
			await loader.load(data => {
				switch (data.type) {
					case 'progress':
						const requestSkip = cb(i, loaderMap.size, loader.canSkip, loader.name, data.percent, data.message);
						if (requestSkip && loader.canSkip) {
							resolveOuter();
						}
						break;
					case 'finish': {
						resolve(data.buffer);
						if (i === loaders.length - 1) {
							resolveOuter();
						}
						break;
					}
					case 'fail': {
						reject(data.error);
						loader.error = data.error.message;
						if (!loader.canContinueAfterError) {
							rejectOuter(data.error);
						}
						throw data.error;
					}
				}
			});
		}
	});
}

export function createProgressSetter() {
	const loadingError = document.getElementById('loading-error') as HTMLDivElement;
	const div = document.getElementById('loading-text') as HTMLDivElement;
	const progressBar = document.getElementById('progress-bar') as HTMLDivElement;
	const progressBarWarper = document.getElementById('progress-bar-warper') as HTMLDivElement;
	return {
		setPercentage:(name: string, percentage: number, current: number, total: number) => {
			if (loadingError) {
				loadingError.style.display = 'none';
			}
			if (div) {
			 	div.textContent = `Loading ${Math.floor(percentage)}% ${name}(${current}/${total})`;
			}

			if (progressBar) {
				progressBar.style.width = `${percentage}%`;
			}
		},
		setText: (name: string, text: string, current: number, total: number) => {
			if (div) {
				div.textContent = `Loading ${text}% ${name}(${current}/${total})`;
			}
			if (progressBar) {
				progressBar.style.width = `100%`;
			}
		},
		setError: (error: any) => {
			let errorMessage = 'Unknown message';
			if (isErrorAlike(error)) {
				errorMessage = error.message;
			} else {
				errorMessage = `${error}`;
			}

			const loadingDiv = document.getElementById('loading') as HTMLDivElement;
			if (loadingDiv) {
				loadingDiv.classList.remove('loading-dots');
			}
			const loadingErrorDetails = document.getElementById('loading-error-details') as HTMLDivElement;
			if (loadingErrorDetails) {
				loadingErrorDetails.textContent = errorMessage;
			}
			if (loadingError) {
				loadingError.style.display = '';
				loadingError.classList.remove('loading-error');
				loadingError.classList.add('loading-error-no-ani');
			}
			if (progressBarWarper) {
				progressBarWarper.style.display = 'none';
			}
			if (progressBar) {
				progressBar.style.display = 'none';
			}
			if (div) {
				div.style.display = 'none';
			}
		}
	};
}

let once = false;
export async function handleLoad() {
	if (once) return;
	const button = document.getElementById('skip-btn') as HTMLButtonElement | null;
	let skipped = false;
	button?.addEventListener('click', () => {
		skipped = true;
	});
	const progressSetter = createProgressSetter();
	let canSkipOffer: number | undefined = undefined;
	const offerSkip = SECOND * 2;
	const data = getClientLoaderData();
	const scriptOffset = data.length;
	if (loaders.length) {
		await startLoader((currentScript, totalScripts, canSkip, name, progress, fallback) => {
			if (canSkip && button) {
				const now = Date.now();
				if (!canSkipOffer) {
					canSkipOffer = now;
				} else if (canSkipOffer + offerSkip < now && progress < 95) {
					button.style.display = 'block';
				}
			}
			const c = currentScript + scriptOffset;
			const t = totalScripts + scriptOffset - 1;
			if (fallback) {
				progressSetter.setText(name, fallback, c, t);
			} else {
				progressSetter.setPercentage(name, progress, c, t);
			}
			return skipped;
		});
	}
}
