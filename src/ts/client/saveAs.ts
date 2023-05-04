// Rewrite from https://github.com/eligrey/FileSaver.js
// without global pollution
import { SECOND } from '../common/constants';

interface FileSaverOptions {
    autoBom?: false;
}

function bom(blob: Blob | File, options?: FileSaverOptions) {
	if (!options || typeof options !== 'object') {
		options = { autoBom: false };
	}

	// prepend BOM for UTF-8 XML and text/* types (including HTML)
	// note: your browser will automatically convert UTF-16 U+FEFF to EF BB BF
	if (options.autoBom && /^\s*(?:text\/\S*|application\/xml|\S*\/\S*\+xml)\s*;.*charset\s*=\s*utf-8/i.test(blob.type)) {
		return new Blob([String.fromCharCode(0xFEFF), blob], { type: blob.type });
	}
	return blob;
}

function download(url: string, name?: string, options?: FileSaverOptions) {
	let xhr = new XMLHttpRequest();
	xhr.open('GET', url);
	xhr.responseType = 'blob';
	xhr.onload = () => {
		saveAs(xhr.response, name, options);
	};
	xhr.onerror = () => {
		console.error('could not download file');
	};
	xhr.send();
}

function corsEnabled(url: string) {
	let xhr = new XMLHttpRequest();
	// use sync to avoid popup blocker
	xhr.open('HEAD', url, false);
	try {
		xhr.send();
	} catch (e) {}
	return xhr.status >= 200 && xhr.status <= 299;
}

// `a.click()` doesn't work for all browsers (#465)
function click(node: HTMLElement) {
	try {
		node.dispatchEvent(new MouseEvent('click'));
	} catch (e) {
		let evt = document.createEvent('MouseEvents');
		evt.initMouseEvent('click', true, true, window, 0, 0, 0, 80,
			20, false, false, false, false, 0, null);
		node.dispatchEvent(evt);
	}
}

// Detect WebView inside a native macOS app by ruling out all browsers
// We just need to check for 'Safari' because all other browsers (besides Firefox) include that too
// https://www.whatismybrowser.com/guides/the-latest-user-agent/macos
function isMacOSWebView() {
	return window.navigator && /Macintosh/.test(navigator.userAgent) && /AppleWebKit/.test(navigator.userAgent) && !/Safari/.test(navigator.userAgent);
}

function getName(blob: Blob | File | URL | string, name?: string) {
	return name || (typeof blob !== 'string' && 'name' in blob ? blob.name : '') || 'download';
}

function revokeUrl(url: string) {
	setTimeout(() => {
		URL.revokeObjectURL(url);
	}, SECOND * 40); // 40s
}

export function saveAs(data: string | Blob, fileName?: string | undefined, options?: FileSaverOptions) {

	// probably in some web worker
	if (typeof window !== 'object') {
		return;
	}

	if ('download' in HTMLAnchorElement.prototype && !isMacOSWebView()) {
		const URL = window.URL || window.webkitURL;
		// Namespace is used to prevent conflict w/ Chrome Poper Blocker extension (Issue #561)
		const a = document.createElementNS('http://www.w3.org/1999/xhtml', 'a') as HTMLAnchorElement;
		fileName = getName(data, fileName);

		a.download = fileName;
		a.rel = 'noopener'; // tabnabbing
		// a.target = '_blank'

		if (typeof data === 'string') {
			// Support regular links
			a.href = data;
			if (a.origin !== location.origin) {
				if (corsEnabled(a.href)) {
					download(data, fileName, options);
				} else {
					console.log('blenk');
					a.target = '_blank';
					click(a);
				}
			} else {
				console.log('blobce');
				click(a);
			}
		} else {
			console.log('blob');
			// Support blobs
			const url = a.href = URL.createObjectURL(data);
			revokeUrl(url);
			setTimeout(() => {
				click(a);
			});
		}
	} else if ('msSaveOrOpenBlob' in navigator) {
		fileName = getName(data, fileName);

		if (typeof data === 'string') {
			if (corsEnabled(data)) {
				download(data, fileName, options);
			} else {
				let a = document.createElement('a');
				a.href = data;
				a.target = '_blank';
				setTimeout(() => {
					click(a);
				});
			}
		} else {
			(navigator as any).msSaveOrOpenBlob(bom(data, options), fileName);
		}

	} else {
		// Open a popup immediately do go around popup blocker
		// Mostly only available on user interaction and the fileReader is async so...
		let popup = open('', '_blank');

		if (popup) {
			popup.document.title = popup.document.body.innerText = 'downloading...';
		}

		if (typeof data === 'string'){
			return download(data, fileName, options);
		}

		let force = data.type === 'application/octet-stream';
		let isSafari = /constructor/i.test((window as any).HTMLElement) || (window as any).safari;
		let isChromeIOS = /CriOS\/[\d]+/.test(navigator.userAgent);

		if ((isChromeIOS || (force && isSafari) || isMacOSWebView()) && typeof FileReader !== 'undefined') {
			// Safari doesn't allow downloading of blob URLs
			let reader = new FileReader();
			reader.onloadend = function () {
				const result = reader.result;
				let url = result && typeof result === 'object' ? String.fromCharCode(...Array.from(new Uint16Array(result))) :  result;

				url = isChromeIOS ? (url || '') : (url || '').replace(/^data:[^;]*;/, 'data:attachment/file;');
				if (popup) {
					popup.location.href = url;
				} else {
					location.href = url;
				}
				popup?.close();
				popup = null; // reverse-tabnabbing #460
			};
			reader.readAsDataURL(data);
		} else {
			let URL = window.URL || window.webkitURL;
			let url = URL.createObjectURL(data);
			if (popup) {
				popup?.close();
				popup.location.href = url;
			} else {
				location.href = url;
			}
			popup = null; // reverse-tabnabbing #460
			revokeUrl(url);
		}
	}
}

/* istanbul ignore next */
export function saveCanvas(canvas: HTMLCanvasElement, name: string) {
	canvas.toBlob(blob => blob && saveAs(blob, name));
}
