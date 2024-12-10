const ua = typeof window === 'undefined' ?  '' :  window.navigator.userAgent;
const checkOpera = ua.match(/OPR\/(\d+)/g);
const isOldOpera = (checkOpera && parseInt(checkOpera[0].split('/')[1], 10) < 33);
const checkSafari = ua.indexOf('Safari') !== -1 && ua.indexOf('Chrome') === -1;
const safariVersion = ua.match(/Version\/(.*?) /);
const isOldSafari = (checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15);
let audioTest: HTMLAudioElement | undefined = undefined;

export function isSupportedAudioFormat(format: string) {
	try {
		audioTest = (typeof Audio !== 'undefined') ? new Audio() : undefined;
	} catch (err) {
		return false;
	}
	if (!audioTest)
		return false;

	const mpegTest = audioTest.canPlayType('audio/mpeg;').replace(/^no$/, '');

	switch (format.toLowerCase()) {
		case 'mp3':
			return !!(!isOldOpera && (mpegTest || audioTest.canPlayType('audio/mp3;').replace(/^no$/, '')));
		case 'mpeg':
			return !!mpegTest;
		case 'opus':
			return !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, '');
		case 'ogg':
			return !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, '');
		case 'oga':
			return !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, '');
		case 'wav':
			return !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType('audio/wav')).replace(/^no$/, '');
		case 'aac':
			return !!audioTest.canPlayType('audio/aac;').replace(/^no$/, '');
		case 'caf':
			return !!audioTest.canPlayType('audio/x-caf;').replace(/^no$/, '');
		case 'm4a':
			return !!(audioTest.canPlayType('audio/x-m4a;') || audioTest.canPlayType('audio/m4a;') || audioTest.canPlayType('audio/aac;')).replace(/^no$/, '');
		case 'm4b':
			return !!(audioTest.canPlayType('audio/x-m4b;') || audioTest.canPlayType('audio/m4b;') || audioTest.canPlayType('audio/aac;')).replace(/^no$/, '');
		case 'mp4':
			return !!(audioTest.canPlayType('audio/x-mp4;') || audioTest.canPlayType('audio/mp4;') || audioTest.canPlayType('audio/aac;')).replace(/^no$/, '');
		case 'weba':
			return !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, ''));
		case 'webm':
			return !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, ''));
		case 'dolby':
			return !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, '');
		case 'flac':
			return !!(audioTest.canPlayType('audio/x-flac;') || audioTest.canPlayType('audio/flac;')).replace(/^no$/, '');
	}
	return false;
}
