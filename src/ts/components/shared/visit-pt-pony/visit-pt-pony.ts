import { Component, OnInit, OnDestroy, Input, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { defaultExpression } from '../../../client/ponyUtils';
import { Expression, Muzzle, HeadAnimation, BodyAnimation, Eye } from '../../../common/interfaces/interfaces';
import { exciteMeno, happyTongueMeno, stand, boop, happyTongueMeno2 } from '../../../common/ponyAnimations';
import { FrameService, FrameLoop } from '../../services/frameService';
import { CharacterPreview } from '../character-preview/character-preview';
import { decompressPonyString } from '../../../common/compressPony';
import { PonyState } from '../../../common/ponyHelpers';

const BLEP: Expression = {
	...defaultExpression,
	left: Eye.Neutral2,
	right: Eye.Neutral2,
	muzzle: Muzzle.Blep,
};

const EXCITED: Expression = {
	...defaultExpression,
	left: Eye.Neutral2,
	right: Eye.Neutral2,
	muzzle: Muzzle.SmileOpen,
};

const OvermareVISITPT = 'IBH08/SEymvxs8+4kL80TGM2W36KpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYCcACwiisBjoSn+AVFCuCEFgtjW/MDnvgB0YwA6MYAA6AA==';

@Component({
	selector: 'visit-pt-pony',
	templateUrl: 'visit-pt-pony.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class VisitPTPony implements OnInit, OnDestroy {
	@ViewChild('characterPreview', { static: true }) characterPreview!: CharacterPreview;
	@Input() scale = 3;
	_pony = decompressPonyString(OvermareVISITPT);
	state = new PonyState();
	private expression?: Expression;
	private headAnimation?: HeadAnimation;
	private headTime = 0;
	private bodyAnimation?: BodyAnimation;
	private bodyTime = 0;
	private loop: FrameLoop;
	constructor(frameService: FrameService) {
		this.loop = frameService.create(delta => this.tick(delta));
	}
	@Input() set pony(value: string) {
		if (value) {
			this._pony = decompressPonyString(value);
		}
	}
	ngOnInit() {
		this.loop.init();
	}
	ngOnDestroy() {
		this.loop.destroy();
	}
	select() {
		this.headTime = 0;
		this.bodyTime = 0;
		this.expression = EXCITED;
		this.bodyAnimation = Math.random() < 0.25 ? boop : stand;

		const headRandom = Math.random();
		if (headRandom < 0.5) {
			this.headAnimation = exciteMeno;
		}
		else if (headRandom < 0.8) {
			this.headAnimation = happyTongueMeno;
		}
		else {
			this.headAnimation = happyTongueMeno2;
		}
	}
	reset() {
		this.expression = undefined;
	}
	private tick(delta: number) {
		this.headTime += delta;
		this.bodyTime += delta;

		if (this.headAnimation) {
			const frame = Math.floor(this.headTime * this.headAnimation.fps);

			if (frame >= this.headAnimation.frames.length && !this.headAnimation.loop) {
				this.headAnimation = undefined;
				this.state.headAnimation = undefined;
				this.state.headAnimationFrame = 0;
				this.characterPreview.blink();
			} else {
				this.state.headAnimation = this.headAnimation;
				this.state.headAnimationFrame = frame % this.headAnimation.frames.length;
			}
		} else {
			this.state.headAnimation = undefined;

			if (this.expression) {
				if (Math.random() < 0.01) {
					this.expression = undefined;
				}
			} else {
				if (Math.random() < 0.005) {
					this.expression = BLEP;
				}
			}
		}

		if (this.bodyAnimation) {
			const frame = Math.floor(this.bodyTime * this.bodyAnimation.fps * 0.75);

			if (frame >= this.bodyAnimation.frames.length && !this.bodyAnimation.loop) {
				this.bodyAnimation = undefined;
				this.state.animation = stand;
				this.state.animationFrame = 0;
			} else {
				this.state.animation = this.bodyAnimation;
				this.state.animationFrame = frame % this.bodyAnimation.frames.length;
			}
		}

		this.state.expression = this.expression;
	}
}
