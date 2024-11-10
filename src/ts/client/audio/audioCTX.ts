import { SECOND } from '../../common/constants';
import { isIOS } from '../data';

const loading = new Promise<void>(resolve => {
	const onUserGesture = () => {
		window.removeEventListener('click', onUserGesture);
		window.removeEventListener('keydown', onUserGesture);
		window.removeEventListener('touch', onUserGesture);
		resolve();
	};
	window.addEventListener('click', onUserGesture);
	window.addEventListener('keydown', onUserGesture);
	window.addEventListener('touch', onUserGesture);
});
export class AudioCTX {

	private scratchBuffer: AudioBuffer;
	constructor(public audioContext: AudioContext, public audioBuffer: AudioBuffer) {
		this.scratchBuffer = audioContext.createBuffer(1,1, 22050);
	}

	public static async load(buffer: ArrayBuffer) {
		await loading;
		let audioContext: AudioContext | undefined = undefined;
		if (typeof AudioContext !== 'undefined') {
			audioContext = new AudioContext();
		} else if ('webkitAudioContext' in window) {
			audioContext = new (window as any).webkitAudioContext();
		}
		if (!audioContext) {
			throw new Error('Audio not supported');
		}
		const audioBuffer = await audioContext.decodeAudioData(buffer);
		return new AudioCTX(audioContext, audioBuffer);
	}

	public createStereoPanner() {
		const panner = this.audioContext.createPanner();
		panner.coneInnerAngle = 360;
		panner.coneOuterAngle = 360;
		panner.coneOuterGain = 0;
		panner.distanceModel = 'inverse';
		panner.maxDistance =   1000;
		panner.refDistance =  1;
		panner.rolloffFactor = 1;
		panner.panningModel = 'HRTF';
		return panner;
	}

	public createGain(): GainNode {
		return typeof this.audioContext.createGain === 'undefined' ?
			(this.audioContext as any).createGainNode() :
			this.audioContext.createGain();
	}
	public getBufferSource(node: GainNode, onEnd: () => void) {
		return new LiveBufferSource(this.audioContext, this.audioBuffer, node, this.scratchBuffer, onEnd);
	}
}

export function waitingForUserGesture() {
	return new Promise<boolean>(resolve => {
		Promise.race([loading, new Promise<void>(r => {
			setTimeout(() => {
				resolve(true);
				r();
			}, SECOND);
		})]).then(() => {
			resolve(false);
		});
	});
}

export class LiveBufferSource {
	public source?: AudioBufferSourceNode;

	constructor(public audioContext: AudioContext, public audioBuffer: AudioBuffer,
		private node: GainNode, private scratchBuffer: AudioBuffer, private onEnd: () => void) {
	}
	private disposeBuffer() {
		if (this.source) {
			this.source.onended = null;
			this.source.disconnect(0);
			// Scratch buffer for enabling iOS to dispose of web audio buffers correctly, as per:
			// http://stackoverflow.com/questions/24119684
			if (isIOS) {
				try {
					this.source.buffer = this.scratchBuffer;
				} catch (e) {}
			}
		}
	}

	public start(when?: number, offset?: number, duration?: number) {
		this.disposeBuffer();
		this.source = this.audioContext.createBufferSource();
		this.source.addEventListener('ended', this.onEnd);
		this.source.buffer = this.audioBuffer;
		this.source.connect(this.node);

		if (typeof this.source.start === 'undefined') {
			(this.source as any).noteGrainOn(when, offset, duration);
		} else {
			this.source.start(when, offset, duration);
		}
	}
	stop(when?: number) {
		if (this.source) {
			if (typeof this.source.stop === 'undefined') {
				(this.source as any).noteOff(when);
			} else {
				this.source.stop(when);
			}
		}
		this.disposeBuffer();
	}
}
