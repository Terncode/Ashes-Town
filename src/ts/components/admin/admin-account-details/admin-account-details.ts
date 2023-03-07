import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { chunk, debounce, remove, uniq } from 'lodash';
import {
	Account, Auth, ROLES, Character, MergeInfo, MergeAccountData, SupporterInvite, accountFlags,
	OriginInfoBase, DuplicateResult, AroundEntry, LogEntry, AccountParty, NMMEvent
} from '../../../common/adminInterfaces';
import { hasRole } from '../../../common/accountUtils';
import { AdminModel } from '../../services/adminModel';
import {
	faCog, faSync, faLanguage, faTrash, faGlobe, faTerminal, faSpinner,
	faIdBadge, faEnvelope, faFont, faCompressArrowsAlt, faComment, faSignOutAlt, faUsers, faCheckCircle,
	faDatabase, faCopy, faCalendar, faExclamationCircle, faPlus, faMinus, faGlasses, faLock, faUnlock, faUserMinus,
	faEyeSlash, faEraser, faSortAmountUp
} from '../../../client/icons';
import { flagsToString, includes, flatten, removeItem, writeClipboard, cloneDeep, isNullUndefined, getSupData } from '../../../common/utils';
import { CreateInventoryItem, Subscription, ToyButtonAction } from '../../../common/interfaces';
import { showTextInNewTab } from '../../../client/htmlUtils';
import { INVENTORY_ROW_SIZE, MIN_ADULT_AGE, SECOND, SUPPORTED_INV_ROWS, SupporterTier } from '../../../common/constants';
import { InventoryItem, InventoryObject } from '../../../common/interfaces';
import { emptyInventory, getInventoryItemById, inventoryItems, isOverStack, sortInventory } from '../../../common/inventory';
import { getItemButton, getMaxDurability, toyButtonAction } from '../../../client/buttonActions';
import { ReleaseMove } from '../../shared/inventory-item-slot/inventory-item-slot';
import { customPrompt } from '../../../client/popups/prompt';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customConfirm } from '../../../client/popups/confirm';
import { convertToysToNewFormat, hasToyUnlocked2, Toy, toys, unlockToy2 } from '../../../common/toys';
import { DefinedLocalization } from '../../../common/localization';
import { initializeToys } from '../../../client/ponyDraw';
import { mockPaletteManager } from '../../../common/ponyInfo';
import { redrawActionButtons } from '../../../client/game';
import { customAlert } from '../../../client/popups/alert';
import { createSupporterChanges } from '../../../client/adminHtmlUtils';
import { compareByName, getAge, getTranslationUrl, SupporterChange, supporterData } from '../../../common/adminUtils';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';

const defaultLimit = 15;
const defaultDuplicatesLimit = 10;
const year = (new Date()).getFullYear();

interface ToyObj {
		toy: Toy,
		name: string,
		action: ToyButtonAction,
		unlocked: boolean,
}

@Component({
	selector: 'admin-account-details',
	templateUrl: 'admin-account-details.pug',
	styleUrls: ['admin-account-details.scss'],
})
export class AdminAccountDetails implements OnInit, OnDestroy {
	readonly maxSlots = INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * getSupData(SUPPORTED_INV_ROWS, SupporterTier.SupporterTier3));
	readonly cogIcon = faCog;
	readonly syncIcon = faSync;
	readonly clearInvIcon = faEraser;
	readonly sortIcon = faSortAmountUp;
	readonly lockIcon = faLock;
	readonly unlockIcon = faUnlock;
	readonly unhideIcon = faEyeSlash;
	readonly langIcon = faLanguage;
	readonly trashIcon = faTrash;
	readonly unfriendIcon = faUserMinus;
	readonly glassesIcon = faGlasses;
	readonly signOutIcon = faSignOutAlt;
	readonly duplicateNoteIcon = faExclamationCircle;
	readonly duplicateBrowserIcon = faGlobe;
	readonly duplicateBrowserIdIcon = faIdBadge;
	readonly duplicateEmailIcon = faEnvelope;
	readonly duplicateNameIcon = faFont;
	readonly duplicateBirthdateIcon = faCalendar;
	readonly mergeIcon = faCompressArrowsAlt;
	readonly commentIcon = faComment;
	readonly partyIcon = faUsers;
	readonly checkIcon = faCheckCircle;
	readonly consoleIcon = faTerminal;
	readonly spinnerIcon = faSpinner;
	readonly dataIcon = faDatabase;
	readonly copyIcon = faCopy;
	readonly plusIcon = faPlus;
	readonly minusIcon = faMinus;
	readonly roles = ROLES;
	readonly inventoryRowSize = INVENTORY_ROW_SIZE;
	readonly tempNumber = 1000;
	readonly trashIndex = this.tempNumber * 2;
	invChanged = false;
	ages = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
	account?: Account;
	duplicates?: DuplicateResult[];
	ponyNames?: string[];
	ignores?: string[];
	ignoredBy?: string[];
	hidden?: string[];
	hiddenBy?: string[];
	permaHidden?: string[];
	permaHiddenBy?: string[];
	friends?: string[];
	events?: NMMEvent[];
	merges?: MergeInfo[];
	banLog?: LogEntry[];
	support?: SupporterChange[];
	rawData?: string;
	invites?: SupporterInvite[];
	inventory?: InventoryObject;
	fetchedInventory?: InventoryObject;
	inventoryRow?: (InventoryItem | null)[][];
	helperInv: (InventoryItem | null)[] = new Array(4);
	auths: string[] = [];
	origins: OriginInfoBase[] = [];
	counters: { key: string; value: any; }[] = [];
	toys: {
		toy: Toy,
		name: string,
		action: ToyButtonAction,
		unlocked: boolean,
	}[] = [];
	authLimit = defaultLimit;
	emailLimit = defaultLimit;
	loadingDuplicates = false;
	accountObject?: Account;
	clearingSessions = false;
	fetchingClientData = false;
	authData?: string;
	authDataAccount?: string;
	restoringPonies = false;
	poniesToRestore = '';
	poniesToRestoreFilter = '';
	friendsLimit = defaultLimit;
	hiddenByLimit = defaultLimit;
	hiddenLimit = defaultLimit;
	permaHiddenByLimit = defaultLimit;
	permaHiddenLimit = defaultLimit;
	copyToolTip = '';
	inventories: CreateInventoryItem[] = [];
	adminStorage: InventoryItem[][] = [];
	showToys = false;
	_invFilter = '';
	parties?: AccountParty[];
	private id?: string;
	private aroundMap = new Map<string, AroundEntry[]>();
	private duplicatesLimits = new Map<string, number>();
	private ignoresLimits = new Map<string, number>();
	private ignoredByLimits = new Map<string, number>();
	private authsSubscription?: Subscription;
	private accountSubscription?: Subscription;
	private originsSubscription?: Subscription;
	constructor(private route: ActivatedRoute, private model: AdminModel, private modal: BsModalService) {}
	get canRemove() {
		return hasRole(this.model.account, 'superadmin');
	}
	get around() {
		return this.aroundMap.get(this.id || '');
	}
	get duplicatesLimit() {
		return (this.id && this.duplicatesLimits.has(this.id)) ? this.duplicatesLimits.get(this.id)! : defaultDuplicatesLimit;
	}
	set duplicatesLimit(value) {
		if (this.id) {
			this.duplicatesLimits.set(this.id, value);
		}
	}
	get ignoresLimit() {
		return (this.id && this.ignoresLimits.has(this.id)) ? this.ignoresLimits.get(this.id)! : defaultLimit;
	}
	set ignoresLimit(value) {
		if (this.id) {
			this.ignoresLimits.set(this.id, value);
		}
	}
	get ignoredByLimit() {
		return (this.id && this.ignoredByLimits.has(this.id)) ? this.ignoredByLimits.get(this.id)! : defaultLimit;
	}
	set ignoredByLimit(value) {
		if (this.id) {
			this.ignoredByLimits.set(this.id, value);
		}
	}
	get originRegions() {
		return uniq(this.origins.map(o => o.country));
	}
	get age() {
		return (this.account && this.account.birthdate) ? getAge(this.account.birthdate) : '-';
	}
	get forceAge() {
		return (this.account && this.account.birthyear) ? (year - this.account.birthyear) : '-';
	}
	ngOnInit() {
		this.route.params.subscribe(({ id }) => {
			this.id = id;
			this.update();
		});

		loadAndInitSpriteSheets().then(() => {
			initializeToys(mockPaletteManager);
		});

		this.model.updated = () => this.update();
		this.update();
	}
	ngOnDestroy() {
		this.model.updated = () => { };
		this.authsSubscription && this.authsSubscription.unsubscribe();
		this.accountSubscription && this.accountSubscription.unsubscribe();
		this.originsSubscription && this.originsSubscription.unsubscribe();
	}
	refresh = () => {
		const account = this.account;

		this.ponyNames = [];
		this.banLog = undefined;
		this.merges = undefined;
		this.inventory = undefined;
		this.inventoryRow = [];
		this.support = undefined;
		this.invites = undefined;
		this.accountObject = undefined;
		this.loadingDuplicates = false;

		this.authsSubscription && this.authsSubscription.unsubscribe();
		this.authsSubscription = undefined;

		this.originsSubscription && this.originsSubscription.unsubscribe();
		this.originsSubscription = undefined;

		this.auths = [];
		this.origins = [];
		this.counters = [];
		this.toys = [];

		this.friends = undefined;
		this.hidden = undefined;
		this.hiddenBy = undefined;
		this.permaHidden = undefined;
		this.permaHiddenBy = undefined;

		if (account) {
			account.ignoredByLimit = account.ignoredByLimit || 10;
			account.ignoresLimit = account.ignoresLimit || 10;
			account.duplicatesLimit = account.duplicatesLimit || 10;

			this.loadingDuplicates = true;
			this.model.getAllDuplicates(account._id)
				.then(duplicates => {
					if (duplicates) {
						this.ponyNames = uniq(flatten(duplicates.map(d => (d.ponies || []).map(x => x.toLowerCase()))));
						this.duplicates = duplicates;
						this.loadingDuplicates = false;
					}
				});

			this.model.getAccount(account._id)
				.then(account => this.accountObject = account);

			this.refreshDetails();

			this.authsSubscription = this.model.accountAuths
				.subscribe(account._id, auths => this.auths = auths || []);

			this.originsSubscription = this.model.accountOrigins
				.subscribe(account._id, origins => this.origins = origins || []);
		} else {
			this.duplicates = [];
			this.ignores = [];
			this.ignoredBy = [];
		}
	};
	activateAdminStorage() {
		const lower = this._invFilter.toLowerCase();
		const inv: InventoryItem[] = [];
		inventoryItems.forEach((value) => {
			if (value.id.toLowerCase().includes(lower) || DefinedLocalization.getDefault(value.displayedName!).toLowerCase().includes(lower)) {
				inv.push(value(value.maxQuantity || 0));
			}
		});
		this.adminStorage = chunk(inv, INVENTORY_ROW_SIZE);
	}
	get invFilter() {
		return this._invFilter;
	}
	set invFilter(value: string) {
		this._invFilter = value;
		this.filterUpdate();
	}
	filterUpdate = debounce(() => {
		this.activateAdminStorage();
	}, 500);

	refreshAround() {
		const account = this.account;

		if (account) {
			this.model.getAccountAround(account._id)
				.then(accounts => {
					if (accounts) {
						this.aroundMap.set(account._id, accounts);
					}
				});
		}
	}

	refreshParty() {
		const account = this.account;

		if (account) {
			this.model.getAccountParty(account._id)
				.then(parties => {
					if (parties) {
						const accountParty: AccountParty[] = [];
						for (const party of parties) {
							const leader = party.leader;
							const members = party.members.filter(m => m !== leader);
							accountParty.push({
								leader,
								members: [leader, ...members],
								partyId: party.partyId,
							});
						}
						this.parties = accountParty;
					}
				});
		}
	}
	sumPartyMembers(parties: AccountParty[]) {
		return parties ? parties.reduce((sum, party) => sum + party.members.length, 0) : 0;
	}

	async addCounter() {
		const counterName = await customPrompt(this.modal,'Counter name');
		if (counterName) {
			if (this.counters.some(c => c.key.toLowerCase() === counterName.toLowerCase())) {
				await customPrompt(this.modal, `Counter ${counterName} already exist!`);
			} else {
				const counters = {
					key: counterName,
					value: 0,
				};
				this.counters.push(counters);
				this.setCounter(counters);
			}
		}
	}
	createToys(value: number | number[]) {
		this.toys = [];
		for (const toy of toys) {
			const defaultName = DefinedLocalization.getDefault(toy.localized);
			this.toys.push({
				toy,
				name: defaultName,
				action: toyButtonAction(DefinedLocalization.getDefault(toy.localized), toy.index),
				unlocked: hasToyUnlocked2(toy, value)
			});
		}
		this.redrawToys();
	}
	toggleToys() {
		this.showToys = !this.showToys;
		this.redrawToys();
	}
	redrawToys() {
		if (this.showToys) {
			requestAnimationFrame(() => {
				redrawActionButtons(true);
			});
		}
	}

	getToyStyle(toy: ToyObj) {
		return {
			filter: toy.unlocked ? '' : 'grayscale(1)'
		};
	}
	getIcon(toy: ToyObj) {
		return toy.unlocked ? this.unlockIcon : this.lockIcon;
	}
	toggleUnlockToy(toy: ToyObj) {
		toy.unlocked = !toy.unlocked;
	}
	updateToys() {
		if (this.account) {
			const toyArray = convertToysToNewFormat(0);
			for (const toyDef of this.toys) {
				if (toyDef.unlocked) {
					unlockToy2(toyDef.toy, toyArray);
				}
			}
			this.model.setCounter(this.account._id, 'toys', toyArray)
				.then(() => this.refresh());
		}
	}
	refreshDetails() {
		function createCounter(key: string, value: any) {
			// if (key === 'toys') {
			// 	if (Array.isArray(value)) {
			// 		value = value.map(v => (v >>> 0).toString(2).padStart(32, '0')).reverse().join('');
			// 	} else {
			// 		value = (value >>> 0).toString(2).padStart(32, '0');
			// 	}
			// }

			return { key, value };
		}

		if (this.account) {
			this.model.getDetailsForAccount(this.account)
				.then(details => {
					if (details) {
						this.banLog = details.banLog;
						this.merges = details.merges;
						this.support = createSupporterChanges(details.supporterLog);
						this.invites = [
							...details.invitesSent!.map(i => ({ ...i, type: 'sent' })),
							...details.invitesReceived!.map(i => ({ ...i, type: 'recv' })),
						];
						const state = details.state as any;
						this.createToys(state.toys);
						this.counters = Object.keys(state).filter(e => e !== 'toys').map(key => createCounter(key, state[key]));
					}
				});
		}
	}
	fetchIgnores() {
		if (this.id) {
			this.model.getIgnoresAndIgnoredBy(this.id)
				.then(result => {
					if (result) {
						this.ignores = result.ignores;
						this.ignoredBy = result.ignoredBy;
					}
				});
		}
	}
	fetchHidden() {
		if (this.id) {
			this.model.getAccountHidden(this.id)
				.then(result => {
					if (result) {
						this.hidden = result.hidden;
						this.hiddenBy = result.hiddenBy;
						this.permaHidden = result.permaHidden;
						this.permaHiddenBy = result.permaHiddenBy;
					}
				});
		}
	}
	async unhide(accountId: string) {
		if (this.account && await customConfirm(this.modal, 'Are you sure that you want to unhide this player?')) {
			await this.model.removeHide(this.account._id, accountId);
			this.fetchHidden();
		}
	}
	fetchFriends() {
		if (this.id) {
			this.model.getAccountFriends(this.id)
				.then(result => this.friends = result);
		}
	}
	async removeFriend(friendId: string) {
		if (this.id && await customConfirm(this.modal, 'Are you sure that you want to remove friend?')) {
			this.model.removeFriend(this.id, friendId)
				.then(() => this.friends && removeItem(this.friends, friendId));
		}
	}

	private genRows() {
		if (this.inventory) {
			this.inventoryRow = chunk(this.inventory.items, INVENTORY_ROW_SIZE);
		}
	}
	addSlot() {
		if (this.inventory) {
			const max = INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * getSupData(SUPPORTED_INV_ROWS, SupporterTier.SupporterTier3));
			if (this.inventory.items.length >= max) {
				customAlert(this.modal, 'Max numbers of slots exceeded');
			} else {
				this.inventory.items.push(null);
				this.updateInvUI();
			}
		}
	}
	removeEmptySlot() {
		if (this.inventory) {
			if (!this.inventory.items.length) {
				customAlert(this.modal, 'There is nothing to remove');
				return;
			}
			const index = this.inventory.items.indexOf(null);
			if (index === -1) {
				customAlert(this.modal, "Only empty slots can be removed. You don't have any");
			} else {
				this.inventory.items.splice(index, 1);
				this.updateInvUI();
			}
		}
	}
	async clearInventory() {
		if (await customConfirm(this.modal, 'Are you sure you want to clear this inventory?')) {
			if (this.inventory) {
				for (let i = 0; i < this.inventory.items.length; i++) {
					this.inventory.items[i] = null;
				}
				this.invChanged = true;
				this.updateInvUI();
			}
		}
	}
	fetchInventory() {
		if (this.account) {
			this.model.getAccountInventory(this.account._id).then(inv => {
				this.invChanged = false;
				this.inventory = inv;
				this.fetchedInventory = cloneDeep(this.inventory);
				this.updateInvUI();
			});
		}
	}
	sortInventory() {
		if (this.account && this.inventory) {
			sortInventory(this.inventory);
			this.updateInvUI();
		}
	}

	updateInvUI() {
		this.genRows();
		if (!this.inventories.length) {
			inventoryItems.forEach(item => {
				this.inventories.push(item);
			});
		}
	}
	async updateInventory() {
		if (this.account && this.inventory) {
			this.model.getAccountInventory(this.account._id).then(async inv => {
				if (JSON.stringify(this.fetchedInventory) === JSON.stringify(inv)) {
					this.fetchedInventory = cloneDeep(this.inventory);
					this.invChanged = false;
					this.model.updateInventory(this.account!._id, this.inventory!);
				} else {
					const res = await customConfirm(this.modal, 'Inventory has been updated by user. Would you like to forcefully update inventory? This will override user changes!');
					if (res) {
						this.model.updateInventory(this.account!._id, this.inventory!);
						this.invChanged = false;
						this.fetchedInventory = cloneDeep(this.inventory);
					} else {
						this.fetchedInventory = cloneDeep(inv);
						this.inventory = inv;
					}
				}
				this.genRows();
			});
		}
	}
	getItemButton(inventoryItem?: InventoryItem) {
		return getItemButton(inventoryItem);
	}
	getMaxDurability(inventoryItem?: InventoryItem) {
		return getMaxDurability(inventoryItem);
	}
	canToggleRole(role: string) {
		return role !== 'superadmin' && hasRole(this.model.account, 'superadmin');
	}
	hasRole(role: string) {
		return hasRole(this.account, role);
	}
	toggleRole(role: string) {
		if (this.id) {
			this.model.setRole(this.id, role, !this.hasRole(role));
		}
	}
	showAccountData() {
		if (this.id) {
			this.model.getAccount(this.id)
				.then(account => {
					(window as any).$data = account;
					console.log(account);
					console.log('accessible in $data');
				});
		}
	}
	printAuthList() {
		this.forAuths(auths => {
			const authList = auths.map((a, i) => `${i + 1}. [${a.provider}] ${a.name || '<no name>'}`).join('\n');
			this.authData = authList;
			this.authDataAccount = this.account ? `${this.account.name} [${this.account._id}]` : '';
			console.log(authList);
		});
	}
	printAuthData() {
		this.forAuths(auths => {
			const authData = auths.map((a, i) => `${i + 1}. [${a._id}] [${a.provider}] ${a.name || '<no name>'} (${a.emails})`).join('\n');
			this.authData = authData;
			this.authDataAccount = this.account ? `${this.account.name} [${this.account._id}]` : '';
			console.log(authData);
		});
	}
	copyAuthData() {
		if ('clipboard' in navigator) {
			(navigator as any).clipboard.writeText(this.authData);
		}
	}
	clearAuthData() {
		this.authData = undefined;
		this.authDataAccount = undefined;
	}
	fetchAuths() {
		this.forAuths(auths => {
			(window as any).$auths = auths;
			console.log(auths);
		});
	}
	private forAuths(callback: (auths: Auth[]) => void) {
		if (this.account) {
			this.model.getAuthsForAccount(this.account._id)
				.then(auths => callback(auths || []));
		}
	}
	printJSON() {
		if (this.id) {
			this.model.getAccount(this.id)
				.then(account => this.rawData = JSON.stringify(account, undefined, 2));
		}
	}
	clearOrigins(old: boolean, singles: boolean) {
		if (this.id) {
			this.model.clearOriginsForAccount(this.id, { old, singles })
				.then(() => this.refresh());
		}
	}
	clearOriginsInRegion(country: string) {
		if (this.id) {
			this.model.clearOriginsForAccount(this.id, { country })
				.then(() => this.refresh());
		}
	}
	clearOriginsFromDuplicates() {
		if (this.account) {
			const duplicates = (this.duplicates || []).slice(0, this.account.duplicatesLimit || 0);
			const accounts = duplicates.map(d => d.account);
			this.model.clearOriginsForAccounts(accounts, { old: true })
				.then(() => this.refresh());
		}
	}
	removeOrigin(ip: string) {
		if (this.id) {
			this.model.removeOriginsForAccount(this.id, [ip])
				.then(() => this.refresh());
		}
	}
	async merge(accountId: string) {
		if (this.account && await customConfirm(this.modal, 'Are you sure that you want to merge?')) {
			this.model.mergeAccounts(this.account._id, accountId)
				.then(() => remove(this.duplicates || [], d => d.account === accountId))
				.then(() => this.refresh());
		}
	}
	async remove() {
		if (this.account && await customConfirm(this.modal, `Are you sure you want to remove account\n[${this.account._id}] ${this.account.name}?`)) {
			this.model.removeAccount(this.account._id);
		}
	}
	translateUrl(text: string) {
		return getTranslationUrl(text);
	}
	getPoniesCreators() {
		if (this.account) {
			this.model.getPoniesCreators(this.account._id)
				.then(items => {
					if (items) {
						items.sort(compareByName);
						(window as any).$ponies = items;
						console.log(items.map(i => `[${i._id}] "${i.name}" ${i.creator}`).join('\n'));
					}
				});
		}
	}
	async removePoniesAboveLimit() {
		if (this.account && await customConfirm(this.modal, 'Are you sure that you want to remove ponies above limit?')) {
			this.model.removePoniesAboveLimit(this.account._id);
		}
	}
	async removeAllPonies() {
		if (this.account && await customConfirm(this.modal, 'Are you sure that you want to remove all ponies?')) {
			this.model.removeAllPonies(this.account._id);
		}
	}
	restorePonies() {
		if (this.account && this.poniesToRestore) {
			let ids: string[] | undefined = undefined;

			if (this.poniesToRestoreFilter) {
				const matches = Array.from(this.poniesToRestoreFilter.match(/\[[a-f0-9]{24}\]/g) || [])
					.map(id => id.substr(1, 24));

				if (matches.length) {
					ids = matches;
				}
			}

			this.model.restorePonies(this.account._id, this.poniesToRestore, ids);
			this.poniesToRestore = '';
			this.restoringPonies = false;
		}
	}
	async removeEmail(email: string) {
		if (this.account &&  await customConfirm(this.modal, `Are you sure that you want to remove email\n ${email}?`)) {
			this.model.removeEmail(this.account._id, email);
		}
	}
	async removeIgnore(account: string, ignoredAccount: string) {
		if (await customConfirm(this.modal, 'Are you sure that you want to remove ignore?')) {
			this.model.removeIgnore(account, ignoredAccount)
				.then(() => this.fetchIgnores());
		}
	}
	highlighCharacter = (char: Character | undefined): boolean => {
		return !!char && includes(this.ponyNames, char.name.toLowerCase());
	};
	clearSessions() {
		if (this.account) {
			this.clearingSessions = true;
			this.model.clearSessions(this.account._id)
				.finally(() => this.clearingSessions = false);
		}
	}
	getClientData() {
		if (this.account) {
			this.fetchingClientData = true;
			this.model.getClientData(this.account._id)
				.then(data => console.log(data))
				.finally(() => this.fetchingClientData = false);
		}
	}
	getMergeTooltip(merge: MergeInfo) {
		function mergeInfo(title: string, account: MergeAccountData) {
			return [
				title,
				`\tname: ${account.name}`,
				`\tnote: ${account.note || ''}`,
				`\tflags: ${flagsToString(account.flags, accountFlags)}`,
				`\tage: ${account.birthdate ? getAge(account.birthdate) : '-'}`,
				`\tfriends: ${account.friends ? account.friends.length : 0}`,
				`\tcounters:`,
				...Object.keys(account.counters || {}).sort().map(key => `\t\t${key}: ${(account.counters as any)[key]}`),
				`\tstate:`,
				...(account.state ? JSON.stringify(account.state, null, 2).split(/\n/).map(x => `\t\t${x}`) : []),
				`\temails:`,
				...account.emails.map(e => `\t\t${e}`),
				`\tauths:`,
				...account.auths.map(a => `\t\t[${a.id}] ${a.name}`),
				`\tcharacters: ${account.characters.length}`,
			].join('\n');
		}

		if (merge.data) {
			return this.appendUnableToAddItems(merge.data, `${mergeInfo('ACCOUNT', merge.data.account)}\n\n${mergeInfo('MERGED', merge.data.merge)}`, false);
		} else {
			return '<empty>';
		}
	}
	printMerge(merge: MergeInfo) {
		console.log(this.mergeInfo(merge));
	}
	printMerge2(merge: MergeInfo) {
		console.log(this.mergeInfo2(merge));
	}
	mergeInfo(merge: MergeInfo) {
		function mergeInfo(title: string, account: MergeAccountData) {
			return [
				title,
				`\tname: ${account.name}`,
				`\tnote: ${account.note || ''}`,
				`\tflags: ${flagsToString(account.flags, accountFlags)}`,
				`\tage: ${account.birthdate ? getAge(account.birthdate) : '-'}`,
				`\tcounters:`,
				...Object.keys(account.counters || {}).sort().map(key => `\t\t${key}: ${(account.counters as any)[key]}`),
				`\tstate:`,
				...(account.state ? JSON.stringify(account.state, null, 2).split(/\n/).map(x => `\t\t${x}`) : []),
				`\temails:`,
				...account.emails.map(e => `\t\t${e}`),
				`\tauths:`,
				...account.auths.map(a => `\t\t[${a.id}] ${a.name}`),
				`\tcharacters:`,
				...account.characters.map(a => `\t\t[${a.id}] ${a.name}`),
				`\tfriends:`,
				...(account.friends || []).map(i => `\t\t[${i}]`),
				`\tignores:`,
				...(account.ignores || []).map(i => `\t\t[${i}]`),
				`\tinventory:	${JSON.stringify(account.inventory, null, 2)}`,
			].join('\n');
		}

		return merge.data && this.appendUnableToAddItems(merge.data, `${mergeInfo('ACCOUNT', merge.data.account)}\n\n${mergeInfo('MERGED', merge.data.merge)}`);
	}
	private mergeInfo2(merge: MergeInfo) {
		function mergeInfo(title: string, account: MergeAccountData) {
			return [
				title,
				`\tname: ${JSON.stringify(account.name)}`,
				`\tnote: ${JSON.stringify(account.note)}`,
				`\tflags: ${JSON.stringify(account.flags)}`,
				`\tcounters: ${JSON.stringify(account.counters)}`,
				`\tstate: ${JSON.stringify(account.state)}`,
				`\temails: ${JSON.stringify(account.emails)}`,
				`\tauths: ${JSON.stringify(account.auths)}`,
				`\tcharacters: ${JSON.stringify(account.characters)}`,
				`\tfriends: ${JSON.stringify(account.friends)}`,
				`\tignores: ${JSON.stringify(account.ignores)}`,
				`\tinventory: ${stringifyInventory(account.inventory || emptyInventory())}`,
			].join('\n');
		}

		return merge.data && this.appendUnableToAddItems(merge.data, `${mergeInfo('ACCOUNT', merge.data.account)}\n\n${mergeInfo('MERGED', merge.data.merge)}`);
	}
	showMergeInNewTab(merge: MergeInfo) {
		showTextInNewTab(this.mergeInfo(merge) || '');
	}
	showMergeInNewTab2(merge: MergeInfo) {
		showTextInNewTab(this.mergeInfo2(merge) || '');
	}
	unmerge(mergeId: string | undefined, split: MergeAccountData, keep: MergeAccountData) {
		if (this.account) {
			this.model.unmergeAccounts(this.account._id, mergeId, split, keep)
				.then(() => this.refresh());
		}
	}
	async setAge(age: number) {
		if (this.account) {
			const isUserUnderage = age < MIN_ADULT_AGE;
			if (isUserUnderage && ! await customConfirm(this.modal,[
				`Settings age under ${MIN_ADULT_AGE} will automatically logout the player!`,
				`Are you sure you want to continue?`,
			].join('\n'))) {
			 	return;
			}
			this.model.setAge(this.account._id, age);
			if (isUserUnderage) {
				this.model.kick(this.account._id, '');
				this.clearSessions();
			}
		}
	}
	async addEmail() {
		if (this.account) {
			const email = await customPrompt(this.modal, 'Enter email');

			if (email && /@/.test(email)) {
				this.model.addEmail(this.account._id, email);
			}
		}
	}

	setCounter(counter: { key: string; value: number; }) {
		if (this.account) {
			let number = counter.value;
			if (typeof number === 'string') {
				number = parseInt(number, 16);
			}
			if (isNaN(number)) number = 0;
			if (number < 0) number = 0;

			this.model.setCounter(this.account._id, counter.key, number)
				.then(() => this.refresh());
		}
	}
	private update() {
		if (this.id) {
			this.accountSubscription && this.accountSubscription.unsubscribe();
			this.accountSubscription = this.id ? this.model.accounts.subscribe(this.id, a => this.setAccount(a)) : undefined;

			this.events = [...this.model.events, ...this.model.modEvents['Mod-Suspicious'], ...this.model.modEvents['Mod-Other']]
				.filter(e => e.account === this.id)
				.slice(0, 10);
		}
	}
	private appendUnableToAddItems(mergeData: MergeInfo['data'], string: string, prettify = true) {
		if (mergeData && mergeData.unableToAddItems) {
			const data = prettify ? stringifyItems(mergeData.unableToAddItems || emptyInventory().items) : JSON.stringify(mergeData.unableToAddItems);
			return `Unable to add to inv:\n ${data}\n${string}`;
		} else {
			return string;
		}
	}

	private setAccount(account: Account | undefined) {
		const theSame = this.account === account || (this.account && account && this.account._id === account._id);
		this.account = account;

		if (!theSame) {
			this.duplicates = [];
			this.ponyNames = [];
			this.ignores = [];
			this.ignoredBy = [];
			this.rawData = undefined;
			this.authLimit = defaultLimit;
			this.emailLimit = defaultLimit;
			this.duplicatesLimit = defaultDuplicatesLimit;
			this.refresh();
			this.friendsLimit = defaultLimit;
			this.hiddenByLimit = defaultLimit;
			this.hiddenLimit = defaultLimit;
			this.permaHiddenByLimit = defaultLimit;
			this.permaHiddenLimit = defaultLimit;
			(window as any).$account = account;
		}
	}
	async customAge() {
		const age = await customPrompt(this.modal, 'Set desired age');
		if (age) {
			const number = parseInt(age, 10);
			if (isNaN(number)) {
				await customAlert(this.modal, 'Age must be a number!');
			} else {
				console.log(number);
				this.setAge(number);
			}
		}
	}
	copyAccountId(id: string) {
		if (this.copyToolTip)
			return;
		const result = writeClipboard(id);
		this.copyToolTip = result ? 'Copied to clipboard' : 'Failed to copy';
		setTimeout(() => {
			this.copyToolTip = '';
		}, result ? SECOND * 2 : SECOND * 30);
	}
	onMove(releaseMove: ReleaseMove) {
		if (!this.inventory) return;

		if (releaseMove.to) {
			const tempIndexTo = releaseMove.to.index - this.tempNumber;
			const tempIndexFrom = releaseMove.from.index - this.tempNumber;
			if (releaseMove.to.index === this.trashIndex) {
				if (releaseMove.from.index >= this.tempNumber) {
					if (this.helperInv[tempIndexFrom]) {
						this.helperInv[tempIndexFrom]!.quantity = releaseMove.from.count;
						if (this.helperInv[tempIndexFrom]!.quantity <= 0) {
							this.helperInv[tempIndexFrom] = null;
						}
					}
				} else if (this.inventory.items[releaseMove.from.index]) {
					this.inventory.items[releaseMove.from.index]!.quantity = releaseMove.from.count;
					if (this.inventory.items[releaseMove.from.index]!.quantity <= 0) {
						this.inventory.items[releaseMove.from.index] = null;
					}
					this.invChanged = true;
				}
				this.genRows();
				return;
			}

			// admin storage
			if (releaseMove.from.index < 0) {
				const actualIndex = Math.abs(releaseMove.from.index + 1);
				const index = actualIndex % INVENTORY_ROW_SIZE;
				const row = Math.floor(actualIndex / INVENTORY_ROW_SIZE);
				this.adminStorage[row][index];
				if (releaseMove.to.index >= this.tempNumber) {
					if (this.helperInv[tempIndexTo]) {
						this.helperInv[tempIndexTo]!.quantity = releaseMove.to.count;
					} else {
						const createInventoryItem = getInventoryItemById(this.adminStorage[row][index]!.id)!;
						this.helperInv[tempIndexTo]! = createInventoryItem(releaseMove.to.count);
					}
				} else if (releaseMove.to.index > 0) {
					if (this.inventory.items[releaseMove.to.index]) {
						this.inventory.items[releaseMove.to.index]!.quantity = releaseMove.to.count;
					} else {
						const createInventoryItem = getInventoryItemById(this.adminStorage[row][index]!.id)!;
						this.inventory.items[releaseMove.to.index]! = createInventoryItem(releaseMove.to.count);
					}
					this.invChanged = true;
				}
				// if index is bigger tempNumber we are moving item to temporary inventory
			} else if (releaseMove.to.index >= this.tempNumber) {
				// move item to pos
				if (this.helperInv[tempIndexTo]) {
					this.helperInv[tempIndexTo]!.quantity = releaseMove.to.count;
				} else {
					let createInventoryItem: CreateInventoryItem;
					if (releaseMove.from.index >= this.tempNumber) {
						createInventoryItem = getInventoryItemById(this.helperInv[tempIndexFrom]!.id)!;
					} else {
						createInventoryItem = getInventoryItemById(this.inventory.items[releaseMove.from.index]!.id)!;
					}
					this.helperInv[tempIndexTo] = createInventoryItem(releaseMove.to.count);
				}

				// correct existing
				if (releaseMove.from.index >= this.tempNumber) {
					this.helperInv[tempIndexFrom]!.quantity = releaseMove.from.count;
					if (this.helperInv[tempIndexFrom]!.quantity <= 0) {
						this.helperInv[tempIndexFrom] = null;
					}
				} else {
					this.inventory.items[releaseMove.from.index]!.quantity = releaseMove.from.count;
					if (this.inventory.items[releaseMove.from.index]!.quantity <= 0) {
						this.inventory.items[releaseMove.from.index] = null;
						this.invChanged = true;
					}
				}
			} else if (releaseMove.from.index >= this.tempNumber) {
				if (this.inventory.items[releaseMove.to.index]) {
					this.inventory.items[releaseMove.to.index]!.quantity = releaseMove.to.count;
					this.invChanged = true;
				} else {
					const createInventoryItem = getInventoryItemById(this.helperInv[tempIndexFrom]!.id)!;
					this.inventory.items[releaseMove.to.index] = createInventoryItem(releaseMove.to.count);
					this.invChanged = true;
				}
				if (this.helperInv[tempIndexFrom]) {
					this.helperInv[tempIndexFrom]!.quantity =  releaseMove.from.count;
					if (this.helperInv[tempIndexFrom]!.quantity <= 0) {
						this.helperInv[tempIndexFrom] = null;
					}
				}
			} else {
				if (releaseMove.from.item && isOverStack(releaseMove.from.item, releaseMove.from.count)) return;
				if (releaseMove.to.item && isOverStack(releaseMove.to.item, releaseMove.to.count)) return;

				const createInventoryItem = getInventoryItemById(this.inventory.items[releaseMove.from.index]!.id)!;
				this.inventory.items[releaseMove.from.index]!.quantity = releaseMove.from.count;
				this.inventory.items[releaseMove.to.index] = createInventoryItem(releaseMove.to.count);

				this.invChanged = true;
				if (this.inventory.items[releaseMove.from.index]?.quantity === 0) {
					this.inventory.items[releaseMove.from.index] = null;
				}
				if (releaseMove.to && this.inventory.items[releaseMove.to.index]?.quantity === 0) {
					this.inventory.items[releaseMove.to.index] = null;
				}
			}
		}
		this.genRows();
	}

	get supporterLevel() {
		const lvl = this.account && supporterData(this.account);
		return isNullUndefined(lvl) ? 'none' : lvl;
	}
}

function stringifyItems(items: (InventoryItem | null)[]) {
	const itemStrings: string[] = [];
	for (let i = 0; i < items.length; i++) {
		if (items[i]) {
			itemStrings.push(`[${items[i]!.id}(${items[i]!.quantity}${items[i]!.damage ? `${items[i]!.damage}` : ''})]`);
		} else {
			itemStrings.push(`[]`);
		}
	}
	return `[${itemStrings.join(',')}]`;
}
function stringifyInventory(inventory: InventoryObject) {
	return stringifyItems(inventory.items);
}
