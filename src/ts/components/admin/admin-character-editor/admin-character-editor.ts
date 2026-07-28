import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BsModalService } from 'ngx-bootstrap/modal';
import { toyButtonAction } from '../../../client/buttonActions';
import { redrawActionButtons } from '../../../client/game';
import { faPlus, faSync, faWrench } from '../../../client/icons';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { initializeToys } from '../../../client/ponyDraw';
import { mockWorldState } from '../../../client/ponyUtils';
import { customConfirm } from '../../../client/popups/confirm';
import { saveAs } from '../../../client/saveAs';
import { CharacterState, CharacterStateEx, CharacterFlags } from '../../../common/interfaces/adminInterfaces';
import { CM_SIZE, SECOND } from '../../../common/constants';
import { createAnEntity, dummy, item, npc, pony } from '../../../common/entities';
import { Subscription, ToyButtonAction } from '../../../common/interfaces/interfaces';
import { DefinedLocalization } from '../../../common/localization';
import { defaultDrawPonyOptions, PonyState } from '../../../common/ponyHelpers';
import { Toy, toys } from '../../../common/toys';
import { attachDebugMethod, empty, hasFlag, writeClipboard } from '../../../common/utils';
import { debounce } from '../../../lodash';
import { AdminModel } from '../../services/adminModel';
import { Account, Character } from '../../../common/interfaces/dbInterfaces';
import { mockPaletteManager } from '../../../common/paletteManager';

interface ToyDef {
	name: string;
	ref: Toy;
	action?: ToyButtonAction;
}

interface EntityMap {
	name: string;
	type: number;
}
@Component({
	selector: 'admin-character-editor',
	templateUrl: 'admin-character-editor.pug',
	styleUrls: ['admin-character-editor.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminCharacterEditor implements OnInit, OnDestroy {
	readonly syncIcon = faSync;
	readonly settingIcon = faWrench;
	readonly addIcon = faPlus;
	readonly cmSize = CM_SIZE;
	private characterSubscription?: Subscription;
	private accountSubscription?: Subscription;
	private id?: string;
	private entityMap = new Map<string, number>();
	private _value = '';
	toys: ToyDef[] = [];
	state = new PonyState();
	options = defaultDrawPonyOptions();
	character?: Character;
	copyToolTip = '';
	serversStates: CharacterStateEx[] = [];
	selectedState?: CharacterStateEx;
	selectedStateClone?: CharacterStateEx;
	filteredEntities: EntityMap[] = [];
	server = '';
	selectEntity = false;
	entities: EntityMap[] = [];
	private holdableEntities: EntityMap[] = [];
	account?: Account;

	constructor(public model: AdminModel, private route: ActivatedRoute, private modalService: BsModalService) {
		attachDebugMethod('editor', this);
		this.toys.push({
			name: 'Plush',
			ref: {
				id: 'plush',
				index: 0,
				localized: 0,
			} // mock,
		});
		for (const toy of toys) {
			const name = DefinedLocalization.getDefault(toy.localized);
			this.toys.push({
				name: name,
				action: toyButtonAction(name, toy.index),
				ref: toy,
			});
		}
	}
	async ngOnInit() {
		const data = await this.model.getEntityMapping();
		const disallowed = [
			pony.type,
			dummy.type,
			npc.type,
			item.type,
		];
		this.entities = data.entities;
		this.holdableEntities = data.entities.filter(e => e.type &&
			!disallowed.includes(e.type) &&
			createAnEntity(e.type, 0, 0, 0, empty, mockPaletteManager, mockWorldState).draw);
		this.filteredEntities = this.holdableEntities;
		for (const { name, type } of this.entities) {
			this.entityMap.set(name, type);
		}
		await loadAndInitSpriteSheets();
		initializeToys(mockPaletteManager);
		this.route.params.subscribe(({ id }) => {
			this.id = id;
			this.update();
		});
	}
	ngOnDestroy(): void {
		this.accountSubscription && this.accountSubscription.unsubscribe();
		this.characterSubscription && this.characterSubscription.unsubscribe();
	}
	changeToy(state: CharacterStateEx, toy?: ToyDef) {
		if (toy !== undefined) {
			state.toy = toy.ref.index;
			if (this.character && this.character.state && this.character.state[state.server]) {
				this.character.state[state.server]!.toy = toy.ref.index;
			}
		} else {
			delete state.toy;
			if (this.character && this.character.state && this.character.state[state.server]) {
				delete this.character.state[state.server]!.toy;
			}
		}
		this.updateStateAndOptions();
	}
	get previewInfo() {
		return this.character ? this.character.ponyInfo : undefined;
	}
	get cm() {
		return this.previewInfo?.cm;
	}
	info() {
		console.log(this.character);
	}
	removeHeld(state: CharacterStateEx) {
		if (this.character) {
			const charState = this.character.state?.[state.server];
			const stateStates = this.serversStates.find(s => s.server === this.server);
			if (state) {
				delete state.hold;
			}
			if (stateStates) {
				delete stateStates.hold;
			}
			if (charState) {
				delete charState.hold;
			}
		}
		this.updateStateAndOptions();
	}
	setHeld(state: CharacterStateEx, entity: EntityMap) {
		if (this.character) {
			const charState = this.character.state?.[state.server];
			const stateStates = this.serversStates.find(s => s.server === this.server);
			if (state) {
				state.hold = entity.name;
			}
			if (stateStates) {
				stateStates.hold = entity.name;
			}
			if (charState) {
				charState.hold = entity.name;
			}
		}
		this.updateStateAndOptions();
	}
	copyCharacterId(id: string) {
		if (this.copyToolTip)
			return;
		const result = writeClipboard(`Character id ${id}`);
		this.copyToolTip = result ? 'Copied to clipboard' : 'Failed to copy';
		setTimeout(() => {
			this.copyToolTip = '';
		}, result ? SECOND * 2 : SECOND * 30);
	}
	getActiveServerClass(server: string) {
		return server === this.server ? 'active' : undefined;
	}
	setAccount(account: Account | undefined) {
		this.account = account;
	}
	async setCharacter(character: Character | undefined) {
		this.character = character;
		this.serversStates = [];

		if (character) {
			try {
				await this.model.getPonyInfo(character);
			} catch (_) {  }
		}

		if (this.character) {
			this.serversStates = [];
			this.state = new PonyState();
			this.options = defaultDrawPonyOptions();
			const state = this.character.state;

			if (state) {
				const stateEntries = Object.entries(state);
				for (const [server, state] of stateEntries) {
					if (state) {
						const stateEx: CharacterStateEx = {
							...state,
							server,
							effects: []
						};
						const effectsKey: (keyof CharacterState)[] = ['mintAls', 'drunk'];
						for (const effect of effectsKey) {
							if (effect in state) {
								stateEx.effects.push({
									name: effect,
									level: state[effect] as number,
								});
							}
						}
						this.serversStates.push(stateEx);
					}
				}
			}
		}
		const state = this.serversStates.find(s => s.server === this.server) || this.serversStates[0];
		this.selectServer(state ? state.server : '');
	}

	get extra() {
		return (this.character?.state || {})[this.server]?.toy === 0;
	}
	get entityType() {
		return this.entityMap.get(this.character && this.character.state && this.character.state[this.server]?.hold || '');
	}
	selectServer(server: string) {
		this.server = server;
		this.selectedState = this.serversStates.find(s => s.server === server);
		if (this.selectedState) {
			this.selectedStateClone = {
				...this.selectedState,
				effects: [
					...this.selectedState.effects,
				]
			};
		}

		this.updateStateAndOptions();
	}
	updateStateAndOptions() {
		if (this.character){
			const state = this.character.state?.[this.server];
			if (state) {
				const heldEntity = this.entityMap.get(state.hold || '');
				this.state.holding = heldEntity ? createAnEntity(heldEntity, 0, 0, 0, empty, mockPaletteManager, mockWorldState) : undefined;
			}
			if (state) {
				this.options.toy = state.toy ?? defaultDrawPonyOptions().toy;
			}
		}
		this.redraw();
	}
	get value() {
		return this._value;
	}
	set value(value: string) {
		this._value = value;
		this.updateFilter();
	}
	private updateOnServer() {
		if (this.character && this.account && this.selectedState && this.selectedStateClone && this.selectedState.server === this.selectedStateClone.server) {
			const updatesChanges: (keyof CharacterStateEx)[] = ['drunk', 'mintAls', 'toy', 'hold'];

			const update: Partial<CharacterStateEx> = {
				server: this.selectedState.server,
			};

			for (const change of updatesChanges) {
				if (this.selectedState[change] !== this.selectedStateClone[change]) {
					(update[change] as any) = this.selectedState[change] ?? null;
				}
			}
			this.model.updateCharacterState(this.character._id, this.account._id, update);
			this.selectedStateClone = { ...this.selectedState };
		}
	}
	exportPony() {
		if (this.character) {
			const pony = this.character;
			const data = `${pony.name}\t${pony.info}\t${pony.desc || ''}`.trim();
			saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `ashes_${pony.name}.at`);
		}
	}
	updateState() {
		if (this.character) {
			this.model.getAccountStatus(this.character.account)
				.then(async status => {
					const character = (status || []).some(s => s.characterId === this.character?._id);
					const message = character ? [
						'Player is currently playing as this character!',
						'Are you sure you want to change the state this character?'
					].join('\n') : 'Are you sure you want to change the state this character';

					if (await customConfirm(this.modalService, message)) {
						this.updateOnServer();
					}
				});

		}
	}
	async remove() {
		if (this.character && await customConfirm(this.modalService, 'Are you sure that you want to remove this pony?')) {
			this.model.removePony(this.character._id);
		}
	}
	redraw() {
		requestAnimationFrame(() => {
			redrawActionButtons(true);
		});
	}
	private update() {
		if (this.id) {
			this.characterSubscription && this.characterSubscription.unsubscribe();
			this.accountSubscription && this.accountSubscription.unsubscribe();
			this.characterSubscription = this.id ? this.model.ponies.subscribe(this.id, character => {
				this.setCharacter(character);
				if (character) {
					this.accountSubscription && this.accountSubscription.unsubscribe(); // unsubing again
					this.accountSubscription = this.model.accounts.subscribe(character.account, account => {
						this.setAccount(account);
					});
				}
			}) : undefined;
		}
	}
	get isBadCM() {
		return !!this.character && hasFlag(this.character.flags, CharacterFlags.BadCM);
	}
	get isForbidden() {
		return !!this.character && hasFlag(this.character.flags, CharacterFlags.ForbiddenName);
	}
	get isHideSupport() {
		return !!this.character && hasFlag(this.character.flags, CharacterFlags.HideSupport);
	}
	get isRespawnAtSpawn() {
		return !!this.character && hasFlag(this.character.flags, CharacterFlags.RespawnAtSpawn);
	}
	get flipCm() {
		return !!(this.character && this.character.ponyInfo && this.character.ponyInfo?.cmFlip);
	}
	updateFilter = debounce(() => {
		const low = this._value.toLowerCase();
		this.filteredEntities = this.holdableEntities.filter(e => e.name.toLowerCase().includes(low));
	}, 500);

}
