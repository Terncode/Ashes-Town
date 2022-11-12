import { Component, OnDestroy, OnInit } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { symGameMap } from '../../../common/symbols';
import { holdWeapons } from '../../../common/weapons/weaponCommon';
import { hasFlag } from '../../../common/utils';
import { MapFlags } from '../../../common/interfaces';

@Component({
	selector: 'weapon-activator',
	templateUrl: 'weapon-activator.pug',
	styleUrls: ['weapon-activator.scss'],
})
export class WeaponActivator implements OnInit, OnDestroy {
	private activatorColor = ['#00a200', '#b70016'];

	constructor(public game: PonyTownGame) {}

	// Using event on button click event cancels walking.
	// This around adds listener to windows and manually checks cords of the click
	ngOnInit(): void {
		window.addEventListener('click', this.onPointerEvent, true);
		window.addEventListener('touchstart', this.onTouchEvent, true);
	}
	ngOnDestroy(): void {
		window.removeEventListener('click', this.onPointerEvent,);
		window.removeEventListener('touchstart', this.onTouchEvent, true);
	}
	onPointerEvent = (event: MouseEvent | PointerEvent) => {
		if (this.handleClick(event.clientX, event.clientY)) {
			event.preventDefault();
			event.stopPropagation();
		}
	}
	onTouchEvent = (event: TouchEvent) => {
		const t = event.touches.item(event.touches.length - 1);
		if (t && this.handleClick(t.clientX, t.clientY)) {
			event.preventDefault();
			event.stopPropagation();
		}
	}
	get weapon() {
		return this.game.player && this.game.player.hold && hasFlag(this.game[symGameMap].flags, MapFlags.EnableMelee) && holdWeapons.get(this.game.player.hold);
	}
	get type() {
		if (this.game.player && !this.game.player.dead && this.weapon) {
			return this.game.player.hold;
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
			width: `${this.coolDown / w.specifications.fireRate * 100}%`,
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
			if (now - this.game.lastShoot < w.specifications.fireRate) {
				return Math.round(w.specifications.fireRate - (now - this.game.lastShoot));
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
