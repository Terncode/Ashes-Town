import * as fs from 'fs';
import { exec, ExecOptions } from 'child_process';
import { noop, sample } from 'lodash';
import { Server } from 'ag-sockets';
import { AccountData, SocialSite, PonyObject, AccountDataFlags, Point, EntityState } from '../common/interfaces/interfaces';
import { TokenService, TokenData, ServerEntity, ServerMap, IClient } from './serverInterfaces';
import { AccountFlags, AccountState, CharacterFlags } from '../common/interfaces/adminInterfaces';
import { supporterData, isPastSupporter } from '../common/admin/adminUtils';
import { hasFlag, cloneDeep, formatISODate, removeItem } from '../common/utils';
import * as paths from './paths';
import * as os from 'os';
import { World } from './world';
import { deathgripGhost, getEntityType, halloweenGhoul, devPoleYellow, trigger2x2 } from '../common/entities';
import { updateAccountState } from './accountUtils';
import { InternalGameServerState } from '../common/interfaces/apisInterfaces';
import { IAccount, ICharacter, IAuth } from '../common/interfaces/dbInterfaces';
import { SubscriptionLike } from 'rxjs';
import { globalReporter } from './reporter';
import { REGION_SIZE } from '../common/constants';
import { getRegionGlobal } from '../common/region';

export function tokenService(socket: Server): TokenService {
	return {
		clearTokensForAccount(accountId: string) {
			socket.clearTokens((_, data: TokenData) => data.accountId === accountId);
		},
		clearTokensAll() {
			socket.clearTokens(() => true);
		},
		createToken(token: TokenData) {
			return socket.token(token);
		}
	};
}

export function isServerOffline(server: InternalGameServerState) {
	return !!server.state.settings.isServerOffline || isServerDead(server);
}

export function isServerDead(server: InternalGameServerState) {
	return server.state.dead || !!server.state.shutdown;
}


export function toAccountData(account: IAccount): AccountData {
	const { _id, name, birthdate, birthyear, characterCount, roles, settings, flags } = account;

	return {
		id: _id.toString(),
		name, characterCount,
		birthdate: birthdate && formatISODate(birthdate) || '',
		birthyear,
		settings: cloneDeep(settings || {}),
		supporter: supporterData(account),
		roles: (roles && roles.length) ? [...roles] : undefined,
		flags: (hasFlag(flags, AccountFlags.DuplicatesNotification) ? AccountDataFlags.Duplicates : 0) |
			(isPastSupporter(account) ? AccountDataFlags.PastSupporter : 0),
	};
}

export const toPonyObjectFields = '_id name info desc site tag lastUsed flags state';

export function toPonyObject(character: ICharacter): PonyObject;
export function toPonyObject(character: ICharacter | undefined): PonyObject | null;
export function toPonyObject(character: ICharacter | undefined): PonyObject | null {
	if (character) {
		const ponyObject:PonyObject = {
			id: character._id.toString(),
			name: character.name,
			desc: character.desc || '',
			info: character.info || '',
			site: character.site ? character.site.toString() : undefined,
			tag: character.tag || undefined,
			lastUsed: character.lastUsed && character.lastUsed.toISOString(),
			hideSupport: hasFlag(character.flags, CharacterFlags.HideSupport) ? true : undefined,
			respawnAtSpawn: hasFlag(character.flags, CharacterFlags.RespawnAtSpawn) ? true : undefined,
		};
		if (character.state) {
			const stateObj = Object.entries(character.state);
			for (const [name, state] of stateObj) {
				const hold = getEntityType(state?.hold || '');
				if (hold) {
					if (!ponyObject.states) {
						ponyObject.states = {};
					}
					ponyObject.states[name] = {
						hold: getEntityType(state?.hold || ''),
					};
				}
			}
		}
		return ponyObject;
	}

	return null;
}

export function toPonyObjectAdmin(character: ICharacter): PonyObject;
export function toPonyObjectAdmin(character: ICharacter | undefined): PonyObject | null;
export function toPonyObjectAdmin(character: ICharacter | undefined): PonyObject | null {
	return character ? { ...toPonyObject(character)!, creator: character.creator } : null;
}

export const toSocialSiteFields = '_id name provider url';

export function toSocialSite({ _id, name, provider, url }: IAuth): SocialSite {
	return { id: _id.toString(), name, provider, url };
}

/* istanbul ignore next */
export function execAsync(command: string, options?: ExecOptions) {
	return new Promise<{ stdout: string; stderr: string; }>((resolve, reject) => {
		exec(command, options || {}, (error, stdout, stderr) => {
			if (error) {
				reject(error);
			} else {
				resolve({ stdout, stderr });
			}
		});
	});
}

/* istanbul ignore next */
export async function logErrorToFile(message: string, data: any) {
	const fileName = `error-${Date.now()}.json`;
	const filePath = paths.pathTo('store', fileName);
	await fs.writeFileAsync(filePath, JSON.stringify({ message, data }, null, 2), 'utf8');
	return fileName;
}

/* istanbul ignore next */
export async function getCpuUsage() {
	const cpus = os.cpus();
	const usage = cpus.reduce((acc, cpu) => {
		  const times = cpu.times;
		  acc.user += times.user;
		  acc.nice += times.nice;
		  acc.sys += times.sys;
		  acc.idle += times.idle;
		  acc.irq += times.irq;
		  return acc;
	}, { user: 0, nice: 0, sys: 0, idle: 0, irq: 0 });
	const totalUsage = usage.user + usage.nice + usage.sys + usage.irq;
	const total = totalUsage + usage.idle;
	const percentUsage = (totalUsage / total) * 100;
	return `${percentUsage.toFixed(1)}%`;

}


/* istanbul ignore next */
export async function getDiskSpace() {
	if (process.platform === 'win32') {
		return getWindowsDiskSpace();
	} else {
		return getLinuxDiskSpace();
	}
}

/* istanbul ignore next */
function getLinuxDiskSpace(): Promise<string> {
	return new Promise((resolve) => {
		exec('df -h /', (err, stdout) => {
			if (err) {
				return resolve('Errored');
			}
			const output = stdout.toString();
			const lines = output.split('\n');
			const parts = lines[1].split(' ').filter((part) => part !== '');
			const percentUsed = parseInt(parts[4], 10);
			return resolve(`${percentUsed}%`);
		});
	});
}

/* istanbul ignore next */
function getWindowsDiskSpace(): Promise<string> {
	return new Promise((resolve) => {
		exec('wmic logicaldisk get FreeSpace^,Size^,Caption', (err, stdout) => {
			if (err) {
				return resolve('Errored');
			}
			const output = stdout.toString();
			const lines = output.split('\r\r\n');
			const parts = lines[1].split(/\s+/);
			const freeSpace = parseInt(parts[0], 10);
			const totalSpace = parseInt(parts[1], 10);
			const percentUsed = (totalSpace - freeSpace) / totalSpace * 100;
			return resolve(`${percentUsed.toFixed(1)}%`);
		});
	});
}


/* istanbul ignore next */
export async function getCertificateExpirationDate() {
	// NOTE: add your own code here
	return '';
}

/* istanbul ignore next */
export async function getMemoryUsage() {
	try {
		const totalMemory = os.totalmem();
		const freeMemory = os.freemem();

		const usedMemory = totalMemory - freeMemory;
		const percentUsedMemory = (usedMemory / totalMemory) * 100;
		return `${percentUsedMemory.toFixed(1)}%`;
	} catch (_) {
		return `Errored`;
	}
}

/* istanbul ignore next */
export function handlePromiseDefault(promise: Promise<any>, errorHandler: any = noop) {
	Promise.resolve(promise).catch(errorHandler);
}

export function spawnGhoul(args: {
		world: World,
		map: ServerMap,
		points: Point[],
		reSpawnTime: () => number,
		presenceTime: () => number
	}) {
	const add = (entity: ServerEntity) => args.world.addEntity(entity, args.map);

	if (DEVELOPMENT) {
		args.points.forEach(p => add(devPoleYellow(p.x, p.y)));
	}
	let trigger: ServerEntity | undefined;
	let lastPoint: Point | undefined;
	const removeTrigger = () => {
		if (trigger) {
			args.world.removeEntity(trigger, args.map);
			trigger = undefined;
		}
	};

	const createRandomTrigger = () => {
		removeTrigger();
		lastPoint = sample([...args.points.filter(p => p !== lastPoint)])!;
		trigger = add(trigger2x2(lastPoint!.x, lastPoint!.y));

		trigger.trigger = (_, client) => {
			removeTrigger();
			let x = client.pony.x;
			let ghoul: ServerEntity;
			if (!hasFlag(client.pony.state, EntityState.FacingRight)) {
				ghoul = add(halloweenGhoul(x + 3, client.pony.y)); // replace this with flipped
			} else {
				ghoul = add(halloweenGhoul(x - 3, client.pony.y, {flipped: true}));
			}
			// it should use ghoul.serverUpdate but function is never called this works.
			setTimeout(() => {
				args.world.removeEntity(ghoul, args.map);
				setTimeout(() => {
					createRandomTrigger();
				}, args.reSpawnTime());
			}, args.presenceTime());
		};
		//DEVELOPMENT && console.log(`Trigger has been created at ${lastPoint.x}, ${lastPoint.y}: ${args.map.id}`);
	};
	createRandomTrigger();
}

export function spawnDeathGrip(args: {
	world: World,
	map: ServerMap,
	points: Point[],
	reSpawnTime: () => number,
	presenceTime: () => number
}) {
	const add = (entity: ServerEntity) => args.world.addEntity(entity, args.map);

	if (DEVELOPMENT) {
		args.points.forEach(p => add(devPoleYellow(p.x, p.y)));
	}
	let trigger: ServerEntity | undefined;
	let lastPoint: Point | undefined;
	const removeTrigger = () => {
		if (trigger) {
			args.world.removeEntity(trigger, args.map);
			trigger = undefined;
		}
	};

	const createRandomTrigger = () => {
		removeTrigger();
		lastPoint = sample([...args.points.filter(p => p !== lastPoint)])!;
		trigger = add(trigger2x2(lastPoint!.x, lastPoint!.y));

		trigger.trigger = (_, client) => {
			removeTrigger();
			let x = client.pony.x;
			let ghost: ServerEntity;
			if (!hasFlag(client.pony.state, EntityState.FacingRight)) {
				ghost = add(deathgripGhost(x + 1, client.pony.y));
			} else {
				ghost = add(deathgripGhost(x - 1, client.pony.y));
			}
			setTimeout(() => {
				args.world.removeEntity(ghost, args.map);
				setTimeout(() => {
					createRandomTrigger();
				}, args.reSpawnTime());
			}, args.presenceTime());
		};
	//DEVELOPMENT && console.log(`Trigger has been created at ${lastPoint.x}, ${lastPoint.y}: ${args.map.id}`);
	};
	createRandomTrigger();
}

export function getCapsCounterClient(client: IClient) {
	return getCapsCounter(client.account);
}
export function getCapsCounter(account: IAccount) {
	return getStateCounter(account, 'caps');
}
export function setCapsCounterClient(client: IClient, value: number) {
	setCapsCounter(client.account, value);
}
export function setCapsCounter(account: IAccount, value: number) {
	updateAccountState(account, state => state.caps = value);
}

export function getStateCounter(account: IAccount, counterType: keyof AccountState) {
	if (account.state && account.state[counterType]) {
		const value = account.state[counterType];
		if (Array.isArray(value)) {
			return value.reduce((p, c) => p + c, 0);
		}
		return value || 0;
	}
	return 0;
}

export class ClientsMapper {
	private _clients: IClient[] = [];
	private mappedByAccountId = new Map<string, IClient>();
	private mappedByTokenId = new Map<string, IClient>();
	private mappedByCharacterId = new Map<string, IClient>();
	private mappedByPonyId = new Map<number, IClient>();
	private clientSet = new Set<IClient>();
	private duplicated = new Map<string, Set<IClient>>();
	constructor(private allowDuplicates = false) {}

	getClientByAccountId(accountId: string) {
		return this.mappedByAccountId.get(accountId);
	}

	getClientByTokenId(tokenId: string) {
		return this.mappedByTokenId.get(tokenId);
	}

	getClientByCharacterId(accountId: string, characterId: string) {
		const client = this.mappedByCharacterId.get(characterId);
		if (client && client.accountId === accountId) {
			return client;
		}
		return undefined;
	}

	updateClientByCharacterId(client: IClient, oldId: string) {
		const foundClient = this.mappedByCharacterId.get(oldId);
		if (foundClient?.accountId === client.accountId) {
			this.mappedByCharacterId.delete(oldId);
			this.mappedByCharacterId.set(client.characterId, client);
		} else {
			client.reporter.systemLog('Character id on client that they do not own');
		}
	}

	getClientByTokenOrAccountId(id: string) {
		return this.getClientByTokenId(id) || this.getClientByAccountId(id);
	}

	getClientByPonyId(ponyId: number) {
		return this.mappedByPonyId.get(ponyId);
	}

	removeClient(client: IClient) {
		removeItem(this._clients, client);
		this.clientSet.delete(client);
		if (this.duplicated) {
			const set = this.duplicated.get(client.accountId);
			if (set) {
				set.delete(client);

				this.mappedByTokenId.delete(client.tokenId!);
				this.mappedByCharacterId.delete(client.characterId!);
				if (client.pony.id) {
					this.mappedByPonyId.delete(client.pony.id);
				}
				if (set.size > 0) {
					return;
				} else {
					this.duplicated.delete(client.accountId);
				}
			}
		}

		this.mappedByAccountId.delete(client.accountId);
		this.mappedByTokenId.delete(client.tokenId!);
		this.mappedByCharacterId.delete(client.characterId!);
		if (client.pony.id) {
			this.mappedByPonyId.delete(client.pony.id);
		}
	}

	pushClient(client: IClient) {
		if (this.allowDuplicates) {
			const set = this.duplicated.get(client.accountId) || new Set();
			set.add(client);
			this.duplicated.set(client.accountId, set);
		} else {
			const existingClient = this.mappedByAccountId.get(client.accountId) || this.mappedByTokenId.get(client.tokenId!);
			if (existingClient) {
				this.clientSet.delete(existingClient);
				client.reporter.danger('UNHANDLED: Client added to the same array!');
			}
		}

		this._clients.push(client);
		this.mappedByAccountId.set(client.accountId, client);
		this.mappedByTokenId.set(client.tokenId!, client);
		this.mappedByCharacterId.set(client.characterId, client);
		if (client.pony.id) {
			this.mappedByPonyId.set(client.pony.id, client);
		}
		this.clientSet.add(client);
	}

	has(client: IClient) {
		return this.clientSet.has(client);
	}

	shift() {
		const client = this.clients.shift();
		if (client) {
			this.removeClient(client);
		}
		return client;
	}

	get clients() {
		return this._clients;
	}
}

export function createDeferSubscription(fn: () => Promise<SubscriptionLike>): SubscriptionLike {
	let canceled = false;
	const returnabled: SubscriptionLike = {
		unsubscribe: () => {
			canceled = true;
		},
		closed: false
	};
	fn().then(sub => {
		if (canceled) {
			sub.unsubscribe();
		} else {
			returnabled.unsubscribe = () => sub.unsubscribe();
		}
	}).catch(error => {
		globalReporter.danger(error);
	});

	return returnabled;
}

export function getClientsInDistance(map: ServerMap, x: number, y: number, distTiles: number, onClient: (client: IClient) => void) {
	const alreadyUsed = new Set<IClient>();
	for (const region of getRegionsInRadius(map, x, y, distTiles)) {
		for (let j = 0; j < region.subClients.length; j++) {
			const client = region.subClients[j];
			if (!alreadyUsed.has(client)) {
				onClient(client);
				alreadyUsed.add(client);
			}
		}
	}
}

export function* getRegionsInRadius(map: ServerMap, x: number, y: number, distTiles: number) {
	for (let xi = x - distTiles; xi <= x + distTiles; xi += REGION_SIZE) {
		for (let yi = y - distTiles; yi <= y + distTiles; yi += REGION_SIZE) {
			yield getRegionGlobal(map, xi, yi);
		}
	}
}

export function clientsOnMap(map: ServerMap, cb: (client: IClient) => void) {
	const seen = new Set<IClient>();
	for (let i = 0; i < map.__regions.length; i++) {
		for (let j = 0; j < map.__regions[i].subClients.length; j++) {
			const client = map.__regions[i].subClients[j];
			if (!seen.has(client)) {
				cb(client);
				seen.add(client);
			}
		}
	}
}
