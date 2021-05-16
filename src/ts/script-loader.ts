function loadScript(src: string) {
	return new Promise<void>((resolve, reject) => {
		const script = document.createElement('script');
		script.addEventListener('load', () => {
			resolve();
		});
		script.addEventListener('error', (error) => {
			reject(error);
		});
		script.type = 'application/javascript';
		script.src = src;
		script.async = true;
		document.body.appendChild(script);
	});
}

async function startReading(scripts: string[]) {
	const loadingError = document.getElementById('loading-error') as HTMLDivElement;
	const div = document.getElementById('loading-text') as HTMLDivElement;
	const progressBar = document.getElementById('progress-bar') as HTMLDivElement;
	const progressBarWarper = document.getElementById('progress-bar-warper') as HTMLDivElement;
	for (let i = 0; i < scripts.length; i++) {
		try {
			let scriptsText = '';
			const url = await readScript(scripts[i], (percent) => {
				if (percent === -1) return;
				const actualPercent = percent * 0.99 / 1; // 0.01 is for javascript interpreting loader
				if (loadingError) {
					loadingError.style.display = 'none';
				}
				if (div) {
					scriptsText = scripts.length > 1 ? `(${i + 1}/${scripts.length})` : '';
					div.textContent = `Loading ${Math.round(actualPercent * 100)}% ${scriptsText}`;
				}
				if (progressBar) {
					progressBar.style.width = `${actualPercent  * 100}%`;
				}
				if (progressBarWarper) {
					progressBarWarper.style.display = 'inherit';
				}
			});

			await loadScript(url);
			if (progressBar) {
				progressBar.style.width = '100%';
				div.textContent = `Loading 100% ${scriptsText}`;
				await new Promise(resolve => requestAnimationFrame(resolve));
			}
		} catch (error) {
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
			console.error(error);
			legacyAppend(scripts[i]);
		}
	}
}

async function arrayReader(reader: ReadableStreamDefaultReader<Uint8Array>, arrays: Uint8Array[], progress: (number: number) => void) {
	let result = await reader.read();
	while (!result.done && result.value) {
		arrays.push(result.value);
		progress(result.value.byteLength);
		result = await reader.read();
	}
}

async function readScript(script: string, progress: (percent: number, bytes: number, size: number) => void) {
	const arrays: Uint8Array[] = [];
	const response = await fetch(script, { cache: 'default' });
	if (!response.body) {
		throw new Error('Missing body');
	}
	const reader = response.body.getReader();
	const contentLengthHeader = response.headers.get('Content-Length');
	const contentLength = contentLengthHeader ? parseInt(contentLengthHeader, 10) : -1;

	let read = 0;
	await arrayReader(reader, arrays, (bytes) => {
		read += bytes;
		if (contentLength === -1) {
			progress(-1, read, -1);
		} else {
			const percent = read / contentLength;
			progress(percent, read, contentLength);
		}
	});

	const blob = new Blob(arrays, {	type: 'application/javascript' });
	return URL.createObjectURL(blob);
}

function useLegacyLoading(scripts: string[]) {
	for (const script of scripts) {
		legacyAppend(script);
	}
}

function legacyAppend(script: string) {
	const htmlScript = document.createElement('script');
	htmlScript.type = 'application/script';
	htmlScript.src = script;
	document.body.append(htmlScript);
}

function loadScripts(scripts: string[]) {
	if (typeof ReadableStream === 'undefined') {
		useLegacyLoading(scripts);
	} else {
		startReading(scripts);
	}
	// clear global variable because it is not needed anymore after loading's been done
	(window as any).loadScripts = undefined;
}

// has to be global in order for other scripts to have access to this function
(window as any).loadScripts = loadScripts;
