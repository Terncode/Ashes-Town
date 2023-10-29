import { GraphicsQuality } from '../common/interfaces/interfaces';
import { attachDebugMethod, hasFlag, setFlag } from '../common/utils';
import { ShaderProgramData } from '../graphics/webgl/shader';
import { PonyTownGame } from './game';
import { EffectShader } from './webgl';

interface UniformsValues {
	values: {
		[key: string]: number;
	};
	target: {
		[key: string]: number;
	};
	max: {
		[key: string] : number;
	};
	multiply: {
		[key: string] : number;
	};
	keys: string[];
}

function createUniformValues(max: {[key: string] : number}, multiply: number, multiplyEach?: {[key: string] : number}) {
	const obj: UniformsValues = {
		max: {},
		values: {},
		target: {},
		keys: [],
		multiply: {},
	};
	const keys = Object.keys(max);
	for (const key of keys) {
		obj.max[key] = max[key];
		obj.values[key] = 0;
		obj.target[key] = 0;
		obj.multiply[key] = multiplyEach !== undefined ? multiplyEach[key] : multiply;
		if (obj.multiply[key] === undefined) {
			obj.multiply[key] = multiply;
		}
		obj.keys.push(key);
	}
	return obj;
}

export class ScreenEffects {
	private effectIndex = 0;
	private maxFrequency = {
		vertical: 12,
		horizontal: 30,
	};

	private drunkUniforms = createUniformValues({ intensity: 0.015, frequency: this.maxFrequency.horizontal, speed: 1 }, 0.00001, { frequency: 0.1, speed: 0 });
	private hueRotationUniforms = createUniformValues({ rotating: 1 }, 0);
	private vignetteUniforms = createUniformValues({ vignette: 5 }, 0.001);
	private vignetteFastUniforms = createUniformValues({ vignette: 5 }, 0.01);

	constructor(private game: PonyTownGame) {
		attachDebugMethod('shaderEffect', this);
	}

	get mergeShader() {
		return this.game.webgl!.mergeShaderWithEffects[this.effectIndex] || this.game.webgl!.mergeShader;
	}
	onOptionsUpdate(instant: boolean) {
		const player = this.game.__player;
		if (!player || this.game.settings.browser.screenEffects === false) {
			this.effectIndex = 0;
			return;
		}

		if (!player.ghosting && !player.hueRotating && player.mintAls) {
			player.ghosting = 3;
			player.hueRotating = 3;
		} else if (player.mintAls === 0 && player.ghosting === 3 && player.hueRotating === 3) {
			player.ghosting = 0;
			player.hueRotating = 0;
		} else if (player.mintAls === undefined) {
			player.ghosting = undefined;
			player.hueRotating = undefined;
		}

		if (this.game.canvas) {
			this.game.canvas.classList.forEach(e => {
				if (e.startsWith('shake-lvl-')) {
					this.game.canvas!.classList.remove(e);
				}
			});
			if (player.shaking) {
				this.game.canvas.classList.add(`shake-lvl-${player.shaking}`);
			}
		}

		const drunk = player.drunk;
		const hueRotating = player.hueRotating;
		const vignette = player.vignette;
		const dead = player.dead;

		const maxEffect = 10;
		this.setFlag(drunk, EffectShader.Drunk);
		this.setTarget(maxEffect, drunk || 0, this.drunkUniforms, instant);

		this.setFlag(hueRotating, EffectShader.HueRotating);

		this.setTarget(maxEffect, hueRotating || 0, this.hueRotationUniforms, instant);

		if (dead) {
			this.effectIndex = setFlag(this.effectIndex, EffectShader.Vignette, true);
			this.vignetteFastUniforms.target.vignette = this.vignetteFastUniforms.max.vignette;
			this.vignetteFastUniforms.values.vignette = this.vignetteUniforms.values.vignette;
		} else if (vignette) {
			this.setFlag(vignette, EffectShader.Vignette);
			this.setTarget(maxEffect, vignette || 0, this.vignetteUniforms, instant);
		} else if (drunk && this.drunkVignette(drunk)) {
			this.setFlag(1, EffectShader.Vignette);
			this.setTarget(maxEffect, 1, this.vignetteUniforms, instant);
		} else {
			this.setTarget(maxEffect, 0, this.vignetteUniforms, instant);
		}
	}
	private setTarget(max: number, value: number, obj: UniformsValues, instant: boolean) {
		const percentage = this.getPercentage(max, value);
		for (const key of obj.keys) {
			if (obj.multiply[key] === 0) {
				obj.target[key] = obj.max[key];
				obj.values[key] = obj.max[key];
			} else {
				obj.target[key] = obj.max[key] * percentage;
				if (instant) {
					obj.values[key] = obj.target[key];
				}
			}
		}
	}

	private setFlag(effect: number | undefined, index: EffectShader) {
		if (effect && !hasFlag(this.effectIndex, index)) {
			this.effectIndex = setFlag(this.effectIndex, index, true);
		}
	}
	private getPercentage(max: number, value: number) {
		return (value / max) || 0;
	}
	private correctNumber(value: number) {
		return value < 0 ? 0 : value;
	}
	private updateValues(mergeShader: ShaderProgramData,  gl: WebGLRenderingContext, uniformValue: UniformsValues, delta: number) {
		let active = true;
		for (const key of uniformValue.keys) {
			if (uniformValue.multiply[key] !== 0) {
				const multiplayer = uniformValue.multiply[key] * delta * 0.1;
				if (uniformValue.values[key] < uniformValue.target[key]) {
					uniformValue.values[key] = uniformValue.values[key] + multiplayer;
					if (uniformValue.values[key] > uniformValue.target[key]) {
						uniformValue.values[key] = uniformValue.target[key];
					}
				} else if (uniformValue.values[key] > uniformValue.target[key]) {
					uniformValue.values[key] = this.correctNumber(uniformValue.values[key] - multiplayer);
					if (uniformValue.values[key] < uniformValue.target[key]) {
						uniformValue.values[key] = uniformValue.target[key];
					}
				}
			}
			if (uniformValue.values[key] || uniformValue.multiply[key] === 0) {
				active = false;
			}
			gl.uniform1f(mergeShader.uniforms[key], uniformValue.values[key]);
		}
		return active;
	}
	private drunkVignette(drunk: number) {
		return drunk > 5;
	}
	update(delta: number) {
		const player = this.game.__player;
		if (!this.game.settings.browser.screenEffects || this.game.settings.browser.graphicsQuality === GraphicsQuality.Low) {
			return;
		}

		const gameTime = this.game.timeUnfrozen;

		const gl = this.game.webgl!.gl;
		const mergeShader = this.mergeShader;
		if (player) {
			const updateDrunk = !!(player.drunk || this.drunkUniforms.values.intensity);
			const hueRotating = !!(player.hueRotating);
			const vignette = !!(player.vignette || this.vignetteUniforms.values.vignette || this.drunkVignette(player.drunk || 0));

			if (updateDrunk) {
				const vertical = this.game.canvas!.height > this.game.canvas!.width;
				if (vertical) {
					this.drunkUniforms.max.frequency = this.maxFrequency.vertical;
					this.drunkUniforms.values.frequency = this.maxFrequency.vertical;
				} else {
					this.drunkUniforms.max.frequency = this.maxFrequency.horizontal;
					this.drunkUniforms.values.frequency = this.maxFrequency.horizontal;
				}

				this.game.drunkInput.enabled = this.drunkUniforms.max.intensity * 0.5 < this.drunkUniforms.values.intensity;

				this.updateValues(mergeShader, gl, this.drunkUniforms, delta);
				const time = (gameTime / 700) % Math.PI;
				gl.uniform1f(this.mergeShader.uniforms.dTime, time);
			} else {
				this.effectIndex = setFlag(this.effectIndex, EffectShader.Drunk, false);
				this.game.drunkInput.enabled = false;
			}
			if (hueRotating) {
				let time = (gameTime / 1000) % 1000;
				gl.uniform1f(this.mergeShader.uniforms.rTime, time);
				this.updateValues(mergeShader, gl, this.hueRotationUniforms, delta);
			} else {
				this.effectIndex = setFlag(this.effectIndex, EffectShader.HueRotating, false);
			}
			if (player.dead) {
				this.updateValues(mergeShader, gl, this.vignetteFastUniforms, delta);
			} else if (vignette) {
				this.updateValues(mergeShader, gl, this.vignetteUniforms, delta);
			} else {
				this.effectIndex = setFlag(this.effectIndex, EffectShader.Vignette, false);
			}
		}
	}
}
