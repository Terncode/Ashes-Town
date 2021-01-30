import { Component, OnInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { removeAllNodes } from '../../../client/htmlUtils';
import {  GraphicsQuality, NotificationFlags, Subscription } from '../../../common/interfaces';
import { clamp, random } from '../../../lodash';
import { MAX_DRUNK, OFFLINE_PONY, SECOND, WHISKEY_SHOT_PONY } from '../../../common/constants';
import { isPonyDrunk } from '../../../common/entityUtils';
import { addNotification, removeNotification } from '../../../client/gameUtils';
import { createPony } from '../../../common/pony';
import { mockPaletteManager } from '../../../common/ponyInfo';
import { defaultPalette } from '../../../generated/sprites';
import { StorageService } from '../../services/storageService';
import { effectsFullySupported } from '../../../client/data';
import { attachDebugMethod } from '../../../common/utils';

@Component({
	selector: 'screen-effects',
	templateUrl: 'screen-effects.pug',
})
export class ScreenEffects implements OnInit, OnDestroy {
	@ViewChild('DrunkEffect', { static: true }) DrunkEffect!: ElementRef<HTMLHeadElement>;
	@ViewChild('OtherEffect', { static: true }) OtherEffect!: ElementRef<HTMLHeadElement>;
	@ViewChild('BlurEffect', { static: true }) BlurEffect!: ElementRef<HTMLHeadElement>;
	@ViewChild('Vignette2Effect', { static: true }) VignetteEffect!: ElementRef<HTMLHeadElement>;
	private drunkID = `${random(1000, 1999)}`;
	private rotatingID = `${random(2000, 2999)}`;
	private blurID = `${random(3000, 3999)}`;
	private vignetteID = `${random(4000, 4999)}`;
	private notificationShown = false;

	//drunk
	private drunkEffect: SVGFilterElement;
	private feMerge: SVGFEMergeElement;
	private feMergeNode: SVGFEMergeElement;
	private feTurbulence: SVGFETurbulenceElement;
	private feDisplacementMap: SVGFEDisplacementMapElement;
	private otherEffect: SVGFilterElement;
	private blurEffect: SVGFilterElement;
	private vignetteEffect: SVGFilterElement;

	//private feMorphologyMap: SVGFEMorphologyElement;
	private feColorMatrix: SVGFEDisplacementMapElement;

	//blur
	private gaussianBlur: SVGFEGaussianBlurElement;

	//vignette

	private feFlood: SVGFEFloodElement;
	private feSpecularLighting: SVGFESpecularLightingElement;
	private fePointLight: SVGFEPointLightElement;
	private feBlend: SVGFEBlendElement;
	private feBlend2: SVGFEBlendElement;

	private blur = 0;

	private scale = 0;
	private scaleTransition = 0.001;
	private readonly MAX_SCALE = 5;

	private frequencyFactor = 0.00000085;
	private frequencyIncreasing = true;
	private readonly MAX_FREQUENCY = 0.020;
	private readonly MIN_FREQUENCY = 0.010;
	private frequency = this.MIN_FREQUENCY;
	private colorMatrixValue = 1;


	private readonly MAX_SPECULAR_CONSTANT = 100;
	private specularConstant = this.MAX_SPECULAR_CONSTANT;

	private now = 0;

	private destroyed = false;

	private onFrame: Subscription | undefined = undefined;

	private xy = {
		x: 0,
		y: 0,
	};

	constructor(
		private game: PonyTownGame,
		private storage: StorageService,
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

		this.blurEffect = document.createElementNS(w3, 'filter');
		this.blurEffect.setAttribute('id', this.blurID);

		this.gaussianBlur = document.createElementNS(w3, 'feGaussianBlur');
		this.blurEffect.append(this.gaussianBlur);

		this.vignetteEffect = document.createElementNS(w3, 'filter');
		this.vignetteEffect.setAttribute('id', this.vignetteID);


		this.feFlood = document.createElementNS(w3, 'feFlood');
		this.feFlood.setAttribute('x', '0');
		this.feFlood.setAttribute('y', '0');
		this.feFlood.setAttribute('result', 'blackfield');
		this.feFlood.setAttribute('flood-color', '#000000');
		this.feFlood.setAttribute('flood-opacity', '1');
		this.vignetteEffect.append(this.feFlood);

		this.feSpecularLighting = document.createElementNS(w3, 'feSpecularLighting');
		this.feSpecularLighting.setAttribute('result', 'spotlight');
		this.feSpecularLighting.setAttribute('lighting-color', '#FFFFFF');
		this.feSpecularLighting.setAttribute('surfaceScale', '1');
		this.feSpecularLighting.setAttribute('specularConstant', '1');
		this.feSpecularLighting.setAttribute('specularExponent', '120');
		this.vignetteEffect.append(this.feSpecularLighting);

		this.fePointLight = document.createElementNS(w3, 'fePointLight');

		this.feSpecularLighting.append(this.fePointLight);

		this.feBlend = document.createElementNS(w3, 'feBlend');

		this.feBlend.setAttribute('result', 'mask');
		this.feBlend.setAttribute('in', 'blackfield');
		this.feBlend.setAttribute('in2', 'spotlight');
		this.feBlend.setAttribute('mode', 'lighten');
		this.vignetteEffect.append(this.feBlend);


		this.feBlend2 = document.createElementNS(w3, 'feBlend');
		this.feBlend2.setAttribute('in', 'mask');
		this.feBlend2.setAttribute('in2', 'SourceGraphic');
		this.feBlend2.setAttribute('mode', 'multiply');
		this.feBlend2.setAttribute('result', 'vignette-result');
		this.vignetteEffect.append(this.feBlend2);

	}

	ngOnInit() {
		DEVELOPMENT && attachDebugMethod('effect', this);
		this.onFrame = this.game.onFrame.subscribe(this.effectLoop);
		this.now = performance.now();
		removeAllNodes(this.drunkEffectSvg);
		this.drunkEffectSvg.append(this.drunkEffect);
		this.otherEffectSvg.append(this.otherEffect);
		this.blurEffectSvg.append(this.blurEffect);
		this.vignetteEffectSvg.append(this.vignetteEffect);


		this.effectLoop();
	}

	ngOnDestroy() {
		if (this.onFrame) {
			this.onFrame.unsubscribe();
		}
	}

	effectLoop = () => {
		if (this.destroyed) return;
		if (!this.player) {
			requestAnimationFrame(this.effectLoop);
			return;
		}
		const now = performance.now();
		const delta = now - this.now;
		this.now = now;
		if (this.enabledInSettings) {
			if (this.game.canvas) {
				if (this.shouldInstantlyDisable) {
					this.instantlyDisable();
				} else {
					let effects: string[] = [];
					if (this.player.drunk !== undefined && !effectsFullySupported) {
						this.showNotificationOnce('Your browser does not support drunk effects', WHISKEY_SHOT_PONY);
					} else if (this.player.drunk !== undefined) {
						effects.push(`url(#${this.drunkID})`);
					}
					if (this.player.rotating !== undefined && !effectsFullySupported) {
						this.showNotificationOnce('Your browser does not support this effect', OFFLINE_PONY);
					} else if (this.player.rotating !== undefined) {
						effects.push(`url(#${this.rotatingID})`);
					}
					if (this.player.blur !== undefined) {
						effects.push(`url(#${this.blurID})`);
					}
					if (this.player.vignette !== undefined || this.player.dead === true  ) {
						effects.push(`url(#${this.vignetteID})`);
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
		if (this.game.player) {
			const player = this.game.player;
			if (!player.ghosting && !player.rotating && player.mintAls) {
				player.ghosting = 3;
				player.rotating = 3;
			} else if (player.mintAls === 0 && player.ghosting === 3 && player.rotating === 3) {
				player.ghosting = 0;
				player.rotating = 0;
			} else if (player.mintAls === undefined) {
				player.ghosting = undefined;
				player.rotating = undefined;
			}
		}

		this.updateDrunk(delta);
		this.updateRotating(delta);
		this.updateShake(delta);
		this.updateBlur(delta);
		this.updateVignette(delta);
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
		const multiplayer = delta * 0.10;
		if (this.player.rotating === 0) {
			this.colorMatrixValue -= multiplayer;
			if (this.colorMatrixValue < 0) {
				this.colorMatrixValue = 0;
				this.player.rotating = undefined;
			}
		} else {
			this.colorMatrixValue = (this.colorMatrixValue + (multiplayer * (this.player.rotating * 0.1))) % 360;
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

	updateBlur(delta: number) {
		if (!this.player || this.player.blur === undefined) {
			this.blur = 0;
			return;
		}
		const maxBlur = (this.player.blur * 0.25);
		const multiplayer = delta * 0.0005;

		if (maxBlur < this.blur) {
			this.blur = clamp(this.blur - multiplayer, 0, Number.MAX_SAFE_INTEGER);
		} else {
			this.blur = clamp(this.blur + multiplayer, 0, maxBlur);
		}

		// this.blur = this.player.blur;
		this.gaussianBlur.setAttribute('stdDeviation', `${this.blur} ${this.blur}`);

		if (this.blur === 0) {
			this.player.blur = 0;
		}

	}

	updateVignette(delta: number) {
		if (!this.player || (this.player.vignette === undefined && this.player.dead !== true)) {
			this.specularConstant = this.MAX_SPECULAR_CONSTANT;
			return;
		}
		if (this.game.canvas) {
			const { height, width } = this.game.canvas;
			const maxVignette = 10;
			const vignetteLevel = this.player.vignette ? this.player.vignette : maxVignette;
			const percentage = vignetteLevel / maxVignette;
			const specularConstant = this.MAX_SPECULAR_CONSTANT - (this.MAX_SPECULAR_CONSTANT * percentage);
			const multiplayer = this.player.dead ? delta * 0.25 : delta * 0.05;

			if (Math.floor(this.specularConstant) !== Math.floor(specularConstant)) {
				if (this.specularConstant > specularConstant) {
					this.specularConstant = clamp(this.specularConstant - multiplayer, 1, this.MAX_SPECULAR_CONSTANT);
				} else {
					this.specularConstant = clamp(this.specularConstant + multiplayer, 1, this.MAX_SPECULAR_CONSTANT);
				}
			}
			this.fePointLight.setAttribute('x', `${width  * 0.5}` );
			this.fePointLight.setAttribute('y', `${height * 0.5}` );
			this.fePointLight.setAttribute('z', `${height * 0.5 + width * 0.5}`);
			if (this.specularConstant === this.MAX_SPECULAR_CONSTANT) {
				this.player.vignette = undefined;
			}

			this.feSpecularLighting.setAttribute('specularConstant', `${this.specularConstant}`);
		}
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
	showNotificationOnce(msg: string, pony: string) {
		if (this.notificationShown) return;
		if (!this.game.settings.browser.screenEffects) return;
		const storageKey = 'unsupportedDrunk';
		const shouldShowNotification = !this.storage.getBoolean(storageKey);
		if (shouldShowNotification) {
			this.addNotification(msg, pony);

			setTimeout(() => {
				removeNotification(this.game, -1);
			}, SECOND * 15);

			this.notificationShown = true;
		}
		this.storage.setBoolean(storageKey, true);
	}
	private addNotification(msg: string, pony: string) {
		addNotification(this.game, {
			id: -1,
			fresh: true,
			message: `<div><b>Unsupported</b></div>${msg}`,
			open: true,
			pony: createPony(0, 0, pony, mockPaletteManager.addArray(defaultPalette), this.game.paletteManager),
			flags: NotificationFlags.None,
		});

		setTimeout(() => {
			removeNotification(this.game, -1);
		}, SECOND * 15);

		this.notificationShown = true;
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

	get blurEffectSvg() {
		return this.BlurEffect.nativeElement;
	}
	get vignetteEffectSvg() {
		return this.VignetteEffect.nativeElement;
	}
}
