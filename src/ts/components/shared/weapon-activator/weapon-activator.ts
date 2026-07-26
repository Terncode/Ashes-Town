import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { holdWeapons } from '../../../common/weapons';
import { gunHoldWeapons, battleSaddleWeapons as gunBattleSaddleWeapons } from '../../../common/weapons/weaponCommon';
import { attachDebugMethod, hasFlag } from '../../../common/utils';
import { MapFlags } from '../../../common/interfaces/interfaces';

@Component({
	selector: 'weapon-activator',
	templateUrl: 'weapon-activator.pug',
	styleUrls: ['weapon-activator.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class WeaponActivator implements OnInit, OnDestroy {
	private activatorColor = ['#00a200', '#b70016'];

	constructor(public game: PonyTownGame) {
		attachDebugMethod('weaponActivator', this);
	}

	ngOnInit(): void {
		window.addEventListener('click', this.onPointerEvent, true);
		window.addEventListener('touchstart', this.onTouchEvent, true);
		window.addEventListener('mousedown', this.onMouseDown, true);
		window.addEventListener('mouseup', this.onMouseUp, true);
	}
	ngOnDestroy(): void {
		window.removeEventListener('click', this.onPointerEvent, true);
		window.removeEventListener('touchstart', this.onTouchEvent, true);
		window.removeEventListener('mousedown', this.onMouseDown, true);
		window.removeEventListener('mouseup', this.onMouseUp, true);
	}
	onPointerEvent = (event: MouseEvent | PointerEvent) => {
		if (this.handleClick(event.clientX, event.clientY)) {
			event.preventDefault();
			event.stopPropagation();
		}
	};
	onTouchEvent = (event: TouchEvent) => {
		const t = event.touches.item(event.touches.length - 1);
		if (t && this.handleClick(t.clientX, t.clientY)) {
			event.preventDefault();
			event.stopPropagation();
		}
	};
	onMouseDown = (event: MouseEvent) => {
		if (event.button === 0) {
			this.held = true;
		}
	};
	onMouseUp = () => {
		this.held = false;
	};
	held = false;

	get weapon() {
		return this.game.__player && this.game.__player.hold && hasFlag(this.game.__map.flags, MapFlags.EnableAttack) && holdWeapons.get(this.game.__player.hold);
	}
	get gun() {
		if (!this.game.__player) return undefined;
		if (this.game.__player.hold && gunHoldWeapons.get(this.game.__player.hold)) {
			return gunHoldWeapons.get(this.game.__player.hold);
		}
		if (this.game.__player.gun && gunBattleSaddleWeapons.get(this.game.__player.gun)) {
			return gunBattleSaddleWeapons.get(this.game.__player.gun);
		}
		return undefined;
	}
	get type() {
		if (this.game.__player && !this.game.__player.dead && this.weapon) {
			return this.game.__player.hold;
		}
		return undefined;
	}
	get gunType() {
		if (this.game.__player && !this.game.__player.dead && this.gun) {
			return this.game.__player.hold || this.game.__player.gun;
		}
		return undefined;
	}
	get style() {
		const w = this.weapon;
		if (!w) {
			return {
				width: '100%',
			};
		}
		return {
			width: `${this.coolDown / w.specifications.rate * 100}%`,
			cursor: 'not-allowed',
		};
	}
	get color() {
		return this.coolDown ? this.activatorColor[0] : this.activatorColor[1];
	}
	get coolDown() {
		const now = Date.now();
		const w = this.weapon;
		if (w) {
			if (now - this.game.lastShoot < w.specifications.rate) {
				return Math.round(w.specifications.rate - (now - this.game.lastShoot));
			}
		}
		return 0;
	}
	attack() {
		if (this.type) {
			this.game.attack();
		}
	}
	private handleClick(x: number, y: number): boolean {
		const w = 100;
		const h = 100;
		if (window.innerWidth - w < x) {h;
			const half = (h * 0.5);
			const hs = (window.innerHeight * 0.5) - half;
			const he = (window.innerHeight * 0.5) + half;
			if (hs < y && he > y) {
				this.attack();
			}
		}
		return false;
	}
}
