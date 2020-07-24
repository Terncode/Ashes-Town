import { Component, OnInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { removeAllNodes } from '../../../client/htmlUtils';
import { attachDebugMethod } from '../../../client/clientUtils';
import { GraphicsQuality } from '../../../common/interfaces';
import { clamp } from '../../../lodash';
import { MAX_DRUNK } from '../../../common/constants';
import { isPonyDrunk } from '../../../common/entityUtils';

@Component({
	selector: 'screen-effects',
	templateUrl: 'screen-effects.pug',
})
export class ScreenEffects implements OnInit, OnDestroy {
	@ViewChild('Effect', { static: true }) effect!: ElementRef<HTMLHeadElement>;
	private filter: SVGFilterElement;
	private feMerge: SVGFEMergeElement;
	private feMergeNode: SVGFEMergeElement;
	private feTurbulence: SVGFETurbulenceElement;
	private feDisplacementMap: SVGFEDisplacementMapElement;
	private effectID = 'screen-effects';

	private scale = 0;
	private scaleTransition = 0.001;
	private readonly MAX_SCALE = 5;

	private frequencyFactor = 0.00000085;
	private frequencyIncreasing = true;
	private readonly MAX_FREQUENCY = 0.020;
	private readonly MIN_FREQUENCY = 0.010;
	private frequency = this.MIN_FREQUENCY;

	private now = 0;
	private destroyed = false;

	constructor(
		private game: PonyTownGame,
	) {
		const w3 = 'http://www.w3.org/2000/svg';

		this.filter = document.createElementNS(w3, 'filter');
		this.filter.setAttribute('id', this.effectID);

		this.feMerge = document.createElementNS(w3, 'feMerge');
		this.feMerge.setAttribute('result', 'out');
		this.filter.append(this.feMerge);

		const feMergeNode = document.createElementNS(w3, 'feMergeNode');
		this.feMergeNode = feMergeNode as any;
		this.feMergeNode.setAttribute('in', 'SourceGraphic');
		this.feMerge.append(this.feMergeNode);

		this.feTurbulence = document.createElementNS(w3, 'feTurbulence');
		this.feTurbulence.setAttribute('type', 'fractalNoise');
		//this.feTurbulence.setAttribute('baseFrequency', '0.017');
		//this.feTurbulence.setAttribute('numOctaves', '2');
		this.filter.append(this.feTurbulence);

		this.feDisplacementMap = document.createElementNS(w3, 'feDisplacementMap');
		this.feDisplacementMap.setAttribute('xChannelSelector', 'R');
		this.feDisplacementMap.setAttribute('yChannelSelector', 'G');
		//this.feDisplacementMap.setAttribute('scale', '50');
		this.feDisplacementMap.setAttribute('in', 'out');
		this.feDisplacementMap.setAttribute('in2', 'warn');
		this.filter.append(this.feDisplacementMap);
	}

	ngOnInit() {
		DEVELOPMENT && attachDebugMethod('effect', this);
		this.now = performance.now();
		removeAllNodes(this.svg);
		this.svg.append(this.filter);
		this.effectLoop();
	}

	ngOnDestroy() {
		this.destroyed = true;
	}

	effectLoop = () => {
		if (this.destroyed) return;
		const now = performance.now();
		const delta = now - this.now;
		this.now = now;
		if (this.enabledInSettings) {
			if (this.game.canvas) {
				if (this.shouldInstantlyDisable) {
					this.instantlyDisable();
				} else {
					this.game.canvas.style.filter = `url(#${this.effectID})`;
					this.doEffects(delta);
				}
			}
		} else {
			const drunk = this.game.player && isPonyDrunk(this.game.player);
			this.game.input.invert(!!drunk);
			this.instantlyDisable();
		}

		requestAnimationFrame(this.effectLoop);
	}

	doEffects(delta: number) {
		if (delta > 100) delta = 100;
		const invertNumber = this.MAX_SCALE * MAX_DRUNK * 0.65;
		this.game.input.invert(this.scale > invertNumber);

		if ((this.game.settings.browser.graphicsQuality || 0) <= GraphicsQuality.Medium) {
			if (this.scale !== this.maxScale) {
				this.scale = this.maxScale;
			}
			if (this.frequency !== this.MAX_FREQUENCY) {
				this.frequency = this.MIN_FREQUENCY;
			}
			this.updateFilters();
			return;
		}

		const max = 0.20;
		let progress = 0;
		if (this.scale > (this.maxScale || 0.1)) {
			progress =  (this.maxScale || 0.1) / this.scale * max;
		} else {
			progress = this.scale / (this.maxScale || 0.1) * max;
		}

		const invertedProgress =  max - progress;
		const scaleNum = delta * this.scaleTransition + invertedProgress;

		if (this.scale > this.maxScale) {
			this.scale -= scaleNum;
		} else {
			this.scale += scaleNum;
		}

		if (this.frequency > this.MAX_FREQUENCY) {
			this.frequencyIncreasing = false;
		} else if (this.frequency < this.MIN_FREQUENCY) {
			this.frequencyIncreasing = true;
		}

		if (this.frequencyIncreasing) {
			this.frequency += delta * this.frequencyFactor;
		} else {
			this.frequency -= delta * this.frequencyFactor;
		}

		this.scale = clamp(this.scale, 0, Number.MAX_SAFE_INTEGER);
		if (this.scale === 0 && this.game.player && this.game.player.drunk === 0 ) {
			this.game.player.drunk = undefined;
		}
		this.updateFilters();
	}

	updateFilters() {
		this.feTurbulence.setAttribute('baseFrequency', `${this.frequency}`);
		this.feDisplacementMap.setAttribute('scale', `${this.scale}`);
	}

	instantlyDisable() {
		if (!this.game.canvas) return;
		this.game.canvas.style.filter = '';
		this.scale = 0;
	}

	get shouldInstantlyDisable() {
		if (!this.game.player) return false;
		if (this.game.player.drunk === undefined) return true;
		return false;
	}

	get drunkenness() {
		return this.game.player ? this.game.player.drunk || 0 : 0;
	}

	get maxScale() {
		return this.MAX_SCALE * this.drunkenness;
	}

	get anyEffect() {
		if (this.game.player && this.game.player.drunk !== undefined ) return true;
		return false;
	}

	get enabledInSettings() {
		if (!this.game.settings.browser.screenEffects) return false;
		if (this.game.settings.browser.graphicsQuality === GraphicsQuality.Low) return false;
		return true;
	}

	get svg() {
		return this.effect.nativeElement;
	}
}
