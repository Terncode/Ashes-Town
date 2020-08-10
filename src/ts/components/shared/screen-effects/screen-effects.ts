import { Component, OnInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { removeAllNodes } from '../../../client/htmlUtils';
import { attachDebugMethod } from '../../../client/clientUtils';
import { GraphicsQuality } from '../../../common/interfaces';
import { clamp, random } from '../../../lodash';
import { MAX_DRUNK } from '../../../common/constants';
import { isPonyDrunk } from '../../../common/entityUtils';

@Component({
	selector: 'screen-effects',
	templateUrl: 'screen-effects.pug',
})
export class ScreenEffects implements OnInit, OnDestroy {
	@ViewChild('DrunkEffect', { static: true }) DrunkEffect!: ElementRef<HTMLHeadElement>;
	@ViewChild('OtherEffect', { static: true }) OtherEffect!: ElementRef<HTMLHeadElement>;
	//drunk
	private drunkID = `${random(1000, 1999)}`;
	private drunkEffect: SVGFilterElement;
	private feMerge: SVGFEMergeElement;
	private feMergeNode: SVGFEMergeElement;
	private feTurbulence: SVGFETurbulenceElement;
	private feDisplacementMap: SVGFEDisplacementMapElement;
	private otherEffect: SVGFilterElement;

	//private feMorphologyMap: SVGFEMorphologyElement;
	private feColorMatrix: SVGFEDisplacementMapElement;
	private rotatingID = `${random(2000, 2999)}`;

	private scale = 0;
	private scaleTransition = 0.001;
	private readonly MAX_SCALE = 5;

	private frequencyFactor = 0.00000085;
	private frequencyIncreasing = true;
	private readonly MAX_FREQUENCY = 0.020;
	private readonly MIN_FREQUENCY = 0.010;
	private frequency = this.MIN_FREQUENCY;

	private colorMatrixValue = 1;

	private now = 0;
	private destroyed = false;

	private xy = {
		x: 0,
		y: 0,
	};

	constructor(
		private game: PonyTownGame,
	) {
		const w3 = 'http://www.w3.org/2000/svg';

		this.drunkEffect = document.createElementNS(w3, 'filter');
		this.drunkEffect.setAttribute('id', this.drunkID);

		this.feMerge = document.createElementNS(w3, 'feMerge');
		this.feMerge.setAttribute('result', 'out');
		this.drunkEffect.append(this.feMerge);

		this.feMergeNode = document.createElementNS(w3, 'feMergeNode') as any;
		this.feMergeNode.setAttribute('in', 'SourceGraphic');
		this.feMerge.append(this.feMergeNode);

		this.feTurbulence = document.createElementNS(w3, 'feTurbulence');
		this.feTurbulence.setAttribute('type', 'fractalNoise');
		this.drunkEffect.append(this.feTurbulence);

		this.otherEffect = document.createElementNS(w3, 'filter');
		this.otherEffect.setAttribute('id', this.rotatingID);

		this.feDisplacementMap = document.createElementNS(w3, 'feDisplacementMap');
		this.feDisplacementMap.setAttribute('xChannelSelector', 'R');
		this.feDisplacementMap.setAttribute('yChannelSelector', 'G');
		this.feDisplacementMap.setAttribute('in', 'out');
		this.feDisplacementMap.setAttribute('in2', 'warn');
		this.drunkEffect.append(this.feDisplacementMap);

		// this.feMorphologyMap = document.createElementNS(w3, 'feMorphology');
		// this.feMorphologyMap.setAttribute('in', 'SourceGraphic');
		// this.feMorphologyMap.setAttribute('operator', 'dilate');
		// this.otherEffect.append(this.feMorphologyMap);

		this.feColorMatrix = document.createElementNS(w3, 'feColorMatrix') as any;
		this.feColorMatrix.setAttribute('type', 'hueRotate');
		this.feColorMatrix.setAttribute('in', 'SourceGraphic');
		this.otherEffect.append(this.feColorMatrix);


	}

	ngOnInit() {
		DEVELOPMENT && attachDebugMethod('effect', this);
		this.now = performance.now();
		removeAllNodes(this.drunkEffectSvg);
		this.drunkEffectSvg.append(this.drunkEffect);
		this.otherEffectSvg.append(this.otherEffect);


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
					let effects: string[] = [];
					if (this.player && this.player.drunk !== undefined) {
						effects.push(`url(#${this.drunkID})`);
					}
					if (this.player && this.player.rotating !== undefined) {
						effects.push(`url(#${this.rotatingID})`);
					}
					this.game.canvas.style.filter = effects.join(' ');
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
		}

		this.updateDrunk(delta);
		this.updateRotating(delta);
		this.updateShake(delta);
	}

	updateDrunk(delta: number) {
		if (!this.player || this.player.drunk === undefined) {
			this.scale = 0;
			this.frequency = this.MIN_FREQUENCY;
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
		this.feTurbulence.setAttribute('baseFrequency', `${this.frequency}`);
		this.feDisplacementMap.setAttribute('scale', `${this.scale}`);
	}

	updateRotating(delta: number) {
		if (!this.player || this.player.rotating === undefined) {
			this.colorMatrixValue = 0;
			return;
		}
		this.colorMatrixValue += (delta * 0.10) * (this.player.rotating * 0.1);
		if (this.colorMatrixValue > 180) {
			if (this.colorMatrixValue > 360) {
				this.colorMatrixValue = -180;
			} else {
				this.colorMatrixValue -= 360;
			}
		}
		this.feColorMatrix.setAttribute('values', `${this.colorMatrixValue}`);
	}

	updateShake(delta: number) {
		if (!this.player || this.player.shaking === undefined) {
			if (this.game.canvas) {
				this.xy.y = 0;
				this.xy.x = 0;
				this.game.canvas.style.top = '';
				this.game.canvas.style.left = '';
			}
			return;
		}

		const rate = this.player.shaking || 0;
		const d = delta * 0.1;
		const multiplayer = d * (rate * 0.1);
		const offset = 10;
		if (this.player.shaking === 0) {
			if (this.xy.y > 0) {
				this.xy.y += d;
			} else if (this.xy.y < 0) {
				this.xy.y -= d;
			}

			if (this.xy.x > 0) {
				this.xy.x += d;
			} else if (this.xy.y < 0) {
				this.xy.x -= d;
			}
			this.updateCanvasPos();
			return;
		}

		if (this.xy.y > offset) {
			this.xy.y -= multiplayer;
		} else if (this.xy.y < -offset) {
			this.xy.y += multiplayer;
		} else {
			const y = random(this.xy.y - multiplayer, this.xy.y + multiplayer);
			console.log(y);
			this.xy.y = y;
		}

		if (this.xy.x > offset) {
			this.xy.x -= multiplayer;
		} else if (this.xy.x < -offset) {
			this.xy.x += multiplayer;
		} else {
			const x = random(this.xy.x - multiplayer, this.xy.x + multiplayer);
			this.xy.x = x;
		}
		this.updateCanvasPos();
	}
	updateCanvasPos() {
		if (this.game.canvas) {
			this.game.canvas.style.top = `${this.xy.y}px`;
			this.game.canvas.style.left = `${this.xy.x}px`;
		}
	}

	instantlyDisable() {
		if (!this.game.canvas) return;
		this.game.canvas.style.filter = '';
		this.scale = 0;
	}
	get player() {
		return this.game.player;
	}

	get shouldInstantlyDisable() {
		if (!this.game.player) return false;
		if (this.game.player.drunk === undefined && this.game.player.unknownEffect === undefined) return false;
		return false;
	}

	get drunkenness() {
		return this.game.player ? this.game.player.drunk || 0 : 0;
	}

	get maxScale() {
		return this.MAX_SCALE * this.drunkenness;
	}

	get anyEffect() {
		if (this.game.player && (
			this.game.player.drunk !== undefined ||
			this.game.player.shaking !== undefined ||
			this.game.player.rotating !== undefined ||
			this.game.player.blur !== undefined
			) ) return true;
		return false;
	}

	get enabledInSettings() {
		if (!this.game.settings.browser.screenEffects) return false;
		if (this.game.settings.browser.graphicsQuality === GraphicsQuality.Low) return false;
		return true;
	}


	get drunkEffectSvg() {
		return this.DrunkEffect.nativeElement;
	}

	get otherEffectSvg() {
		return this.OtherEffect.nativeElement;
	}
}
