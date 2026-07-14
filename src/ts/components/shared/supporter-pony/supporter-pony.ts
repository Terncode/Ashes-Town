import { Component, OnInit, OnDestroy, Input, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { defaultExpression } from '../../../client/ponyUtils';
import { DISCORD_PONY, SUPPORTER_PONY } from '../../../common/constants';
import { Expression, Muzzle, HeadAnimation, Eye  } from '../../../common/interfaces/interfaces';
import { excite, sit } from '../../../common/ponyAnimations';
import { FrameService, FrameLoop } from '../../services/frameService';
import { CharacterPreview } from '../character-preview/character-preview';
import { decompressPonyString } from '../../../common/compressPony';
import { PonyState } from '../../../common/ponyHelpers';

const BLEP: Expression = {
	...defaultExpression,
	muzzle: Muzzle.Blep,
	left: Eye.Angry,
	right: Eye.Angry
};

const EXCITED: Expression = {
	...defaultExpression,
	muzzle: Muzzle.Scrunch,
	left: Eye.Angry2
};

const DERP: Expression = {
	...defaultExpression,
	muzzle: Muzzle.SmileTeeth,
	left: Eye.Angry
};

@Component({
	selector: 'supporter-pony',
	templateUrl: 'supporter-pony.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SupporterPony implements OnInit, OnDestroy {
	@ViewChild('characterPreview', { static: true }) characterPreview!: CharacterPreview;
	@Input() scale = 3;
	@Input() ponyName = '';
	@Input() sitting = false;
	pony = decompressPonyString(SUPPORTER_PONY);
	state = new PonyState();
	private expression?: Expression;
	private headAnimation?: HeadAnimation;
	private headTime = 0;
	private loop: FrameLoop;
	constructor(frameService: FrameService) {
		this.loop = frameService.create(delta => this.tick(delta));
	}
	ngOnInit() {
		if (this.ponyName === 'discord') {
			this.pony = decompressPonyString(DISCORD_PONY);
		}
		if (this.sitting) {
			this.state.animation = sit;
			this.state.animationFrame = 0;
		}
		this.loop.init();
	}
	ngOnDestroy() {
		this.loop.destroy();
	}
	excite() {
		this.headTime = 0;
		this.headAnimation = excite;
		this.expression = Math.random() < 0.2 ? DERP : EXCITED;
	}
	reset() {
		this.expression = undefined;
	}
	private tick(delta: number) {
		this.headTime += delta;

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

		this.state.expression = this.expression;
	}
}
