import { Component } from '@angular/core';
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
export class WeaponActivator{
	private activatorColor = ['#00a200', '#b70016'];

	constructor(public game: PonyTownGame) {}

	get weapon() {
		return this.game.player && this.game.player.hold && hasFlag(this.game[symGameMap].flags, MapFlags.EnableMelee) && holdWeapons.get(this.game.player.hold);
	}
	get type() {
		if (this.weapon) {
			return this.game.player!.hold;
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
	attack(){
		if (this.type) {
			this.game.attack();
		}
	}

}
