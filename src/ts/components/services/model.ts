import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { merge } from 'lodash';
import { Subject } from 'rxjs';
import { HASH } from '../../generated/hash';
import {
	AccountData, UpdateAccountData, AccountSettings, GameStatus, SocialSiteInfo, PonyObject, JoinResponse,
	OAuthProvider, EntitiesEditorInfo, FriendData, PalettePonyInfo, HiddenPlayer, RoleState, AccountDataFlags, WorldMapFileData
} from '../../common/interfaces/interfaces';
import { createDefaultPony, syncLockedPonyInfo } from '../../common/ponyInfo';
import { removeById, observableToPromise, delay, computeFriendsCRC, parseISODate, createValidBirthDate, attachDebugMethod, findById, isErrorAlike, isNullUndefined, hasFlag } from '../../common/utils';
import { getModState, getSupporterInviteLimit, getCharacterLimit } from '../../common/accountUtils';
import {
	NAME_ERROR, ACCESS_ERROR, CHARACTER_SAVING_ERROR, NOT_AUTHENTICATED_ERROR, OFFLINE_ERROR, PROTECTION_ERROR
} from '../../common/errors';
import { version, host } from '../../client/data';
import {
	toSocialSiteInfo, isStandalone
} from '../../client/clientUtils';
import { ErrorReporter } from './errorReporter';
import { cleanName, decipherString, randomString, validatePonyName } from '../../common/stringUtils';
import { StorageService } from './storageService';
import { decompressPonyString, compressPonyString, decodePonyInfo } from '../../common/compressPony';
import { SECOND, PLAYER_DESC_MAX_LENGTH, NEW_ACCOUNT_PONY_NAME } from '../../common/constants';
import { canUseTag } from '../../common/tags';
import * as moment from 'moment';
import { definedLocalization } from '../../client/gameUtils';
import { Changelog } from '../../generated/changelog/changelog';
import { symModelFriends, symPonyInfo, symModelSavePony } from '../../common/symbols';
import { GameService } from './gameService';
import { PonyTownGame } from '../../client/game';
import { decipherPonyObjects } from '../../common/entityUtils';
import { mockPaletteManager } from '../../common/paletteManager';


export interface Friend extends FriendData {
	entityId: number;
	crc: number;
	online: boolean;
	[symPonyInfo]: PalettePonyInfo | undefined;
	actualName: string;
}

interface ModStatus {
	mod: RoleState;
	check: any;
	editor: EntitiesEditorInfo;
}

const LIMIT_ERROR = 'Request limit reached, please wait';
const noneSite: SocialSiteInfo = { id: '', name: 'none', url: '', icon: '', color: '#222' };
const modStatus = {
	mod: RoleState.None,
	check: {} as any,
} as ModStatus;

function compareStrings(a: string | undefined, b: string | undefined) {
	return (a || '').localeCompare(b || '');
}

function comparePonies(a: PonyObject, b: PonyObject) {
	return compareStrings(a.name, b.name) || compareStrings(a.id, b.id);
}

function getDefaultPony(ponies: PonyObject[]) {
	let result = ponies[0];

	for (let i = 1; i < ponies.length; i++) {
		if (compareStrings(result.lastUsed, ponies[i].lastUsed) < 0) {
			result = ponies[i];
		}
	}

	return result || createDefaultPonyObject();
}

export function createDefaultPonyObject(): PonyObject {
	return {
		id: '',
		name: '',
		info: '',
		[symPonyInfo]: createDefaultPony(),
	};
}

export function getPonyTag(pony: PonyObject, account: AccountData | undefined) {
	if (account) {
		const tag = canUseTag(account, pony.tag || '') ? pony.tag : undefined;
		return (!tag && !isNullUndefined(account.supporter) && !pony.hideSupport) ? `sup${account.supporter!}` : tag;
	} else {
		return undefined;
	}
}

export function compareFriends(a: Friend, b: Friend) {
	return a.online !== b.online ? (a.online ? -1 : 1) : a.accountName.localeCompare(b.accountName);
}

const mapCache = new Map<string, HTMLImageElement>();

@Injectable({ providedIn: 'root' })
export class Model {
	loading = true;
	loadingError?: string;
	account?: AccountData;
	ponies: PonyObject[] = [];
	pending = false;
	sites: SocialSiteInfo[] = [noneSite];
	accountPromise!: Promise<AccountData | undefined>;
	accountChanged = new Subject<void>();
	protectionErrors = new Subject<void>();
	authError?: string;
	banTimer?: string;
	accountAlert?: string;
	warningAlert?: string;
	mergedAccount = false;
	updating = false;
	updatingTakesLongTime = false;
	suffix = '';
	[symModelFriends]: Friend[] | undefined = undefined;
	private gameService?: GameService;
	private lastChangelog: {lang: string, changelog?: Changelog} = {
		lang: '',
	};
	private _pony: PonyObject = createDefaultPonyObject();
	constructor(
		private http: HttpClient,
		private router: Router,
		private storage: StorageService,
		private errorReporter: ErrorReporter,
	) {
		this.initialize();

		// handle completed sign-in
		if (typeof window !== 'undefined') {
			window.addEventListener('message', event => {
				if (event.data && event.data.type === 'loaded-page') {
					const path = event.data.path;

					if (event.source && 'close' in event.source) {
						event.source.close();
					}

					this.initialize();
					this.accountPromise.then(() => router.navigateByUrl(path));
				}
			});
		}

		if (DEVELOPMENT) {
			attachDebugMethod('ddos', () => this.protectionErrors.next());
			attachDebugMethod('userModel', this);
		}
	}
	setGameService(gameService: GameService) {
		this.gameService = gameService;
	}
	private initialize() {
		this.loading = true;
		this.account = undefined;
		this.loadingError = undefined;
		this.accountAlert = undefined;
		this.ponies = [];
		this[symModelFriends] = undefined;
		this.sites = [noneSite];
		this._pony = createDefaultPonyObject();
		this.storage.setItem('bid', this.storage.getItem('bid') || randomString(20));
		this.accountPromise = this.initializeAccount();
	}
	private initializeAccount(): Promise<AccountData | undefined> {
		return this.getAccount()
			.then(account => {
				if (!account) {
					throw new Error(ACCESS_ERROR);
				}

				if ('limit' in account) {
					throw new Error(LIMIT_ERROR);
				}

				this.errorReporter.configureUser({ id: account.id, username: account.name });

				try {
					modStatus.mod = getModState(account);
					modStatus.check = account.check;
				} catch { }
				this.account = account;
				if (this.account.settings.language) {
					definedLocalization.setLang(this.account.settings.language);
				}
				this.sites = [noneSite, ...(account.sites || []).map(toSocialSiteInfo)];
				if (this.account.ponies) {
					this.account.ponies = decipherPonyObjects(this.account.ponies);
				}

				this.ponies = account.ponies ? account.ponies.sort(comparePonies) : [];
				this[symModelFriends] = undefined;

				let defaultPony = getDefaultPony(this.ponies);
				if (this.ponies.length === 0) {
					defaultPony.name = NEW_ACCOUNT_PONY_NAME;
				}
				this.selectPony(defaultPony);
				this.storage.setItem('vid', account.id);
				this.loading = false;
				this.accountAlert = account.alert;
				this.warningAlert = account.warningAlert;
				this.accountChanged.next();
				this.fetchFriends();

				return account;
			})
			.catch((e: Error) => {
				if (e.message === ACCESS_ERROR) {
					this.loading = false;
					this.storage.setItem('vid', '---');
				} else if (e.message === LIMIT_ERROR) {
					this.loadingError = 'request-limit';
					return delay(5000).then(() => this.initializeAccount());
				} else if (e.message === OFFLINE_ERROR) {
					this.loadingError = 'cannot-connect';
					return delay(5000).then(() => this.initializeAccount());
				} else if (e.message === PROTECTION_ERROR) {
					this.loadingError = 'cloudflare-error';
					this.protectionErrors.next();
					// } else if (e.message === VERSION_ERROR) {
					// 	this.updating = true;
				} else {
					setTimeout(() => this.loadingError = 'unexpected-error', 5 * SECOND);
					console.error(e);
				}

				return undefined;
			});
	}
	private fetchFriends() {
		this.getFriends()
			.then(friends => {
				this[symModelFriends] = friends.map(f => ({
					...f,
					online: false,
					entityId: 0,
					crc: 0,
					[symPonyInfo]: f.pony && decodePonyInfo(decipherString(f.pony), mockPaletteManager) || undefined,
					actualName: '',
				})).sort(compareFriends);
				for (const friend of this[symModelFriends]!) {
					delete friend.pony;
				}
			})
			.catch(e => {
				DEVELOPMENT && console.error(e);
				setTimeout(() => this.fetchFriends(), 5000);
			});
	}
	async fetchChangelog() {
		const lang = definedLocalization.getLangKeys()[0];
		if (this.lastChangelog.changelog && lang === this.lastChangelog.lang) {
			return this.lastChangelog.changelog;
		}
		const params = new HttpParams()
			.set('fallback', true)
			.set('lang', lang);
		const data = await observableToPromise(this.http.post<Changelog>('/api1/changelog', {}, { params }));
		this.lastChangelog.lang = lang;
		this.lastChangelog.changelog = data;
		return this.lastChangelog.changelog;
	}
	get changelog() {
		if (this.lastChangelog.changelog) {
			return this.lastChangelog;
		}
		return undefined;
	}
	get characterLimit() {
		return this.account ? getCharacterLimit(this.account) : 0;
	}
	get supporterInviteLimit() {
		return this.account ? getSupporterInviteLimit(this.account) : 0;
	}
	get mod() {
		return modStatus.mod;
	}
	get modCheck() {
		return modStatus.check;
	}
	get pony() {
		return this._pony;
	}
	get supporter() {
		return this.account && this.account.supporter;
	}
	get missingBirthdate() {
		return !!this.account && !this.account.birthdate;
	}
	get age() {
		if (this.account) {
			if (this.account.birthyear) {
				const year = new Date().getFullYear();
				return year - this.account.birthyear;
			}
			if (this.account.birthdate) {
				const { day, month, year } = parseISODate(this.account.birthdate);
				const date = createValidBirthDate(day, month, year);
				if (!date) return undefined;
				return moment().diff(date, 'years');
			}
		}
		return undefined;
	}
	get isUnder13() {
		if (this.missingBirthdate) return false;
		if (!this.age) return false;
		if (this.age > 12) return false;
		return true;
	}
	updatePonyObjectState(game: PonyTownGame) {
		if (!this.gameService || !game.player || !game.playerCharId)
			return;

		const serverId = this.gameService.server?.id;
		if (serverId) {
			const foundPony = findById(this.ponies, game.playerCharId);
			if (foundPony) {
				if (!foundPony.states) {
					foundPony.states = {};
				}
				if (!foundPony.states[serverId]) {
					foundPony.states[serverId] = {
						hold: 0,
					};
				}
				foundPony.states[serverId].hold = game.player.hold;
				if (this._pony.id === game.playerCharId) { // TOFIX: Check why object is not cloned
					this._pony.states = foundPony.states;
				}
				//foundPony.states[serverId].health = game.player.healthBar!.health || 100;
			}
		}
	}

	computeFriendsCRC() {
		return this[symModelFriends] ? computeFriendsCRC(this[symModelFriends]!.map(f => f.accountId)) : 0;
	}
	parsePonyObject(pony: PonyObject): PonyObject {
		try {
			const ponyInfo = decompressPonyString(pony.info, true);
			return { [symPonyInfo]: ponyInfo, ...pony };
		} catch (error) {
			if (isErrorAlike(error)) {
				this.errorReporter.reportError(error, { ponyInfo: pony.info });
				this.errorReporter.reportError('Pony info reading error', { originalError: error.message, ponyInfo: pony.info });
				throw new Error('Error while reading pony info');
			} else {
				throw error;
			}
		}
	}
	selectPony(pony: PonyObject) {
		const copy = this.parsePonyObject(pony);
		copy[symPonyInfo] && syncLockedPonyInfo(copy[symPonyInfo]!);
		this._pony = copy;
	}
	// account
	signIn(provider: OAuthProvider) {
		this.authError = undefined;
		this.openAuth(provider.url!);
	}
	connectSite(provider: OAuthProvider) {
		this.authError = undefined;
		this.openAuth(`${provider.url}/merge`);
	}
	signOut() {
		this.authError = undefined;

		return this.post<AccountData | undefined>('/auth/sign-out', {}, false)
			.catch(e => console.error(e))
			.then(() => this.initialize())
			.then(() => this.router.navigate(['/']));
	}
	private openAuth(url: string) {
		url = `${host.replace(/\/$/, '')}${url}`;

		if (isStandalone()) {
			window.open(url);
		} else {
			location.href = url;
		}
	}
	getEntities() {
		return this.post<EntitiesEditorInfo>('api1/editor', {}, true);
	}
	getWorldMaps() {
		return this.post<WorldMapFileData[]>('api1/world-maps', {}, true);
	}
	async getMapTile(type: string, x: number, y: number) {
		const key = `${type}-${x}-${y}`;
		const img = mapCache.get(key);
		if (img) {
			return img;
		}
		const { headers, params } = this.getRequestOptions();
		const res = await fetch(`/api/game/map-tile/${version}/${type}/${x}-${y}.png?${params.toString()}`, {
			headers, cache: DEVELOPMENT ? 'no-cache' : 'force-cache'
		});
		if (!res.ok  || res.status >= 300 || res.status < 200) {
			throw new Error(`Unable to load chunk ${x}-${y} ${res.status}`);
		}

		const blob = await res.blob();
		const url = URL.createObjectURL(blob);
		const image = new Image();
		return new Promise<HTMLImageElement>((resolve, reject) => {
			image.addEventListener('load', () => {
				mapCache.set(key, image);
				resolve(image);
			});
			image.addEventListener('error', reject);
			image.src = url;
		});
	}
	getCacheMaps() {
		return this.post<WorldMapFileData[]>('api1/world-editor-cache', {}, true);
	}
	getAccount() {
		return this.post<AccountData | { limit: true; } | undefined>('/api1/account', {}, false);
	}
	getAccountCharacters() {
		return this.post<PonyObject[]>('/api/account-characters', {});
	}
	updateAccount(account: Partial<UpdateAccountData>) {
		return this.post<AccountData>('/api/account-update', { account })
			.then(a => merge(this.account, a));
	}
	saveSettings(settings: AccountSettings) {
		return this.post<AccountData>('/api/account-settings', { settings })
			.then(a => merge(this.account, a));
	}
	removeSite(siteId: string) {
		return this.post('/api/remove-site', { siteId })
			.then(() => {
				if (this.account && this.account.sites) {
					removeById(this.account.sites, siteId);
				}
			});
	}
	unhidePlayer(hideId: string) {
		return this.post('/api/remove-hide', { hideId });
	}
	verifyAccount() {
		const verificationId = this.storage.getItem('vid');
		const accountId = this.account && this.account.id || '---';

		if (!this.loading && verificationId && accountId !== verificationId) {
			this.initialize();
		}
	}
	getHides(page: number) {
		return this.post<HiddenPlayer[]>('/api/get-hides', { page });
	}
	getFriends() {
		return this.post<FriendData[]>('/api/get-friends', {});
	}
	// ponies
	[symModelSavePony](pony: PonyObject, fast = false) {
		return Promise.resolve()
			.then(() => {
				if (this.pending) {
					throw new Error('Saving in progress');
				}

				pony.name = cleanName(pony.name);
				pony.desc = pony.desc && pony.desc.substr(0, PLAYER_DESC_MAX_LENGTH) || '';

				if (!validatePonyName(pony.name)) {
					throw new Error(NAME_ERROR);
				}

				if (pony[symPonyInfo]) {
					pony.info = compressPonyString(pony[symPonyInfo]!);
				}

				const { id, name, desc, site, tag, info, hideSupport, respawnAtSpawn } = pony;

				if (!fast) {
					this.pending = true;
				}

				return this.post<PonyObject | undefined>('/api/pony/save', {
					pony: { id, name, desc, site, tag, info, hideSupport, respawnAtSpawn }
				});
			})
			.catch((e: Error) => {
				if (e.message === CHARACTER_SAVING_ERROR) {
					this.errorReporter.reportError(e, { pony });
				}

				throw e;
			})
			.then(newPony => {
				if (!newPony) {
					throw new Error('Failed to save pony');
				}

				if (pony.id) {
					removeById(this.ponies, pony.id);
				} else {
					this.account!.characterCount++;
				}

				this.ponies.push(newPony);
				this.ponies.sort(comparePonies);

				if (this.pony === pony) {
					this.selectPony(newPony);
				}

				return newPony;
			})
			.finally(() => this.pending = false);
	}
	removePony(pony: PonyObject) {
		return this.post('/api/pony/remove', { id: pony.id })
			.then(() => {
				removeById(this.ponies, pony.id);
				this.account!.characterCount--;

				if (this.pony === pony) {
					this.selectPony(getDefaultPony(this.ponies));
				}
			});
	}
	loadPonies() {
		return this.getAccountCharacters()
			.then(ponies => {
				if (this.account) {
					this.account.ponies = ponies || [];
					decipherPonyObjects(this.account.ponies);
					this.ponies = this.account.ponies.sort(comparePonies);
				}
			});
	}
	sortPonies() {
		this.ponies.sort(comparePonies);
	}
	// game
	status(short: boolean): Promise<GameStatus> {
		let age = 6;

		if (this.account) {
			const now = new Date();
			const currentYear = now.getFullYear();
			const currentMonth = now.getMonth() + 1;

			if (this.account.birthyear) {
				age = currentYear - this.account.birthyear;
			} else if (this.account.birthdate) {
				const [year, month] = this.account.birthdate.split('-');
				const before = parseInt(month, 10) > currentMonth;
				age = Math.max(0, currentYear - parseInt(year, 10) - (before ? 1 : 0));
			}
		}

		const params = new HttpParams()
			.set('short', short.toString())
			.set('d', age.toString())
			.set('t', (Date.now() % 0x10000).toString(16));

		return observableToPromise(this.http.get<GameStatus>('/api2/game/status', { params }));
	}
	sync(): Promise<unknown> {
		return observableToPromise(this.http.get('/api2/game/sync')).catch(() => undefined);
	}
	join(serverId: string, ponyId: string): Promise<JoinResponse> {
		if (this.pending)
			return Promise.reject(new Error('Joining in progress'));
		if (!serverId)
			return Promise.reject(new Error('Invalid server ID'));
		if (!ponyId)
			return Promise.reject(new Error('Invalid pony ID'));

		this.pending = true;

		const alert = this.accountAlert ? 'y' : '';

		return this.post<JoinResponse>('/api/game/join', { version, ponyId, serverId, alert, url: location.href })
			.finally(() => this.pending = false);
	}
	get supportWall() {
		return this.account && !hasFlag(this.account.flags, AccountDataFlags.PastSupporter) &&
		!isNullUndefined(this.account.supporterAccessOnly) ? (this.account.supporter ?? -0xf) < this.account.supporterAccessOnly : false;
	}

	private post<T = void>(url: string, data: any, authenticate = true): Promise<T> {
		if (authenticate) {
			if (!this.account) {
				return Promise.reject(new Error(NOT_AUTHENTICATED_ERROR));
			}

			const accountId = this.account.id + this.suffix;
			const accountName = this.account.name + this.suffix;
			data = { accountId, accountName, ...data };
		}

		const { headers, params } = this.getRequestOptions();
		return observableToPromise(this.http.post<T>(url, data, { params, headers: new HttpHeaders(headers) }));
	}
	getRequestOptions() {
		const params = new HttpParams().set('t', (Date.now() % 0x10000).toString(16));
		const headers = { 'api-version': HASH, 'api-bid': this.storage.getItem('bid') || '-' };
		return { params, headers };
	}

}
