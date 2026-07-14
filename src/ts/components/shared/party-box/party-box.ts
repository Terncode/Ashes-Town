import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { PartyMember } from '../../../common/interfaces/interfaces';
import { PonyTownGame } from '../../../client/game';
import { partyLeaderIcon, offlineIcon } from '../../../client/icons';
import { getPaletteInfo } from '../../../client/pony';

@Component({
	selector: 'party-box',
	templateUrl: 'party-box.pug',
	styleUrls: ['party-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PartyBox {
	readonly leaderIcon = partyLeaderIcon;
	readonly offlineIcon = offlineIcon;
	@Input() member!: PartyMember;
	constructor(private game: PonyTownGame) {
	}
	get paletteInfo() {
		return this.member.pony && getPaletteInfo(this.member.pony);
	}
	click() {
		if (!this.member.self) {
			this.game.select(this.member.pony);
		}
	}

	get deaths() {
		return this.member.deaths;
	}

	get kills() {
		return this.member.kills;
	}
}
