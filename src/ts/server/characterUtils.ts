import { toByteArray } from 'base64-js';
import { Character, queryCharacter } from './db';
import { isForbiddenName } from '../common/security';
import { supporterData } from '../common/admin/adminUtils';
import { CharacterFlags, CharacterState, CharacterStateFlags } from '../common/interfaces/adminInterfaces';
import { hasFlag, randomPoint, bitmask, computeCRC, cloneDeep, distance, isNullUndefined } from '../common/utils';
import { log, systemMessage, logger } from './logger';
import { World } from './world';
import { ServerEntity, ServerMap, IClient, TokenData } from './serverInterfaces';
import { pony as ponyEntity, getEntityType, getEntityTypeName } from '../common/entities';
import { PONY_INFO_KEY, SECOND, SWAP_TIMEOUT } from '../common/constants';
import { decompressPony, compressPony } from '../common/compressPony';
import { canUseTag } from '../common/tags';
import { replaceEmojis } from '../common/emoji';
import { setEntityName, pushUpdateEntity, updateEntityState } from './entityUtils';
import { saySystem } from './chat';
import { repeat } from 'lodash';
import {
	isPonyFlying, isDrunk, isDrunkSittingState, isDrunkStandingState, setPonyState, canPonyFly,
	canPonyMagic
} from '../common/entities/entityUtils';
import {
	createCharacterState, updateClientCharacter, setDrunkAndState, addMintAltEffect, getHoldItemName
} from './playerUtils';
import { encodeExpression } from '../common/encoders/expressionEncoder';
import { Action, EntityState, PonyInfoNumber, PonyOptions, UpdateFlags } from '../common/interfaces/interfaces';
import { QueryFilter } from 'mongoose';
import { ServerConfig } from '../common/adminInterfaces';
import {
	lCantFindChar, lCantSwitchToSameChar, lCantSwapCharInFlight, lCantSwapDrunkCharInFlight
} from '../common/localization/langUnsorted';
import { encodeString } from '../common/binaryUtils';
import { IAccount, ICharacter } from '../common/interfaces/dbInterfaces';
import { getBattleSaddleFromName, getBattleSaddleFromType } from '../common/battleSaddleMap';

export const defaultCharacterState: CharacterState = { x: 0, y: 0 };

export function encryptInfo(info: string) {
	return bitmask(toByteArray(info), PONY_INFO_KEY);
}

export function createPony(account: IAccount, character: ICharacter, state: CharacterState) {
	const pony = ponyEntity(state.x, state.y) as ServerEntity;
	pony.state = hasFlag(state.flags, CharacterStateFlags.Right) ? EntityState.FacingRight : 0;
	updatePony(pony, account, character);
	updatePonyFromState(pony, state);
	cleanupPonyOptions(pony);
	return pony;
}

function createDefaultCharacterState(map: ServerMap): CharacterState {
	return {
		...defaultCharacterState,
		...randomPoint(map.spawnArea),
		map: map.id,
	};
}

export function getCharacterState(character: ICharacter, serverId: string, map: ServerMap): CharacterState {
	return character.state && character.state[serverId] || createDefaultCharacterState(map);
}

function removeHealthFromState(state: CharacterState) {
	const cloneState = { ...state };
	delete cloneState.health;
	return cloneState;
}
export async function updateCharacterState(characterId: string, serverId: string, state: CharacterState) {
	await Character.updateOne({ _id: characterId }, { [`state.${serverId}`]: removeHealthFromState(state) }).exec();
}

export function getLastState(characterId: string, accountId: string, world: World): CharacterState | undefined {
	// const online = world.clients.find(byAccountAndCharacterId);
	// if (online) {
	// 	return online.characterState;
	// }
	const offline =  world.offlineClients.getClientByCharacterId(accountId, characterId);
	if (offline) {
		return offline.characterState;
	}

	return undefined;
}

export function getAndFixCharacterState(
	server: ServerConfig, character: ICharacter, account: IAccount, world: World
): CharacterState {
	const map = world.getPublicMap('main') || world.maps[0];
	const savedState = getLastState(character._id.toString(), account._id.toString(), world) || getCharacterState(character, server.id, map);
	const state = { ...defaultCharacterState, ...savedState };

	if (hasFlag(character.flags, CharacterFlags.RespawnAtSpawn)) {
		Object.assign(state, { map: map.id, ...randomPoint(map.spawnArea) });
	}

	return state;
}

export function updatePonyFromState(pony: ServerEntity, state: CharacterState) {
	if (!pony.options) {
		pony.options = {};
	}

	delete pony.holdData;
	delete pony.gunData;

	if (state.hold) {
		const type = getEntityType(state.hold);

		if (type) {
			pony.options.hold = type;

			if (state.holdData) {
				pony.holdData = state.holdData;
			}
		}
	} else if (pony.options.hold) {
		pony.options.hold = 0;
	}

	if (state.gun) {
		const weapon = getBattleSaddleFromName(state.gun) || 0;
		pony.options.gun = weapon && weapon.type ? weapon.type : undefined;
		if (pony.options.gun && state.gunData) {
			pony.gunData = state.gunData;
		}
	} else if (pony.options.gun) {
		delete pony.options.gun;
	}

	if (state.toy) {
		pony.options.toy = state.toy;
	} else if (pony.options.toy) {
		pony.options.toy = 0;
	}

	if (state.drunk) {
		pony.options.drunk = state.drunk;
	}

	if (state.mintAls) {
		pony.options.mintAls = state.mintAls;
	}

	pony.options.extra = hasFlag(state.flags, CharacterStateFlags.Extra);
}

export function cleanupPonyOptions({ options }: ServerEntity) {
	if (options) {
		if (!options.hold) {
			delete options.hold;
		}
		if (!options.extra) {
			delete options.extra;
		}
	}
}

export function filterForbidden(name: string) {
	const isForbidden = isForbiddenName(name);
	return isForbidden ? repeat('?', name.length) : name;
}

export function updatePony(pony: ServerEntity, account: IAccount, character: ICharacter) {
	const info = character.info || '';
	const ponyInfo = decompressPony(info);
	const originalName = replaceEmojis(character.name);
	const allowedName = filterForbidden(originalName);
	const options: PonyOptions = {};
	const level = supporterData(account);

	if (character.tag && canUseTag(account, character.tag)) {
		options.tag = character.tag;
	} else if (!isNullUndefined(level) && !hasFlag(character.flags, CharacterFlags.HideSupport)) {
		options.tag = `sup${level}`;
	}

	pony.options = options;
	pony.extraOptions = createExtraOptions(character);
	pony.canFly = canPonyFly(ponyInfo);
	pony.canMagic = canPonyMagic(ponyInfo);

	// name
	setEntityName(pony, allowedName);

	// info
	pony.info = info;

	if (hasFlag(character.flags, CharacterFlags.BadCM) && ponyInfo.cm) {
		ponyInfo.cm = undefined;
		pony.infoSafe = compressPony(ponyInfo);
		pony.encryptedInfoSafe = encryptInfo(pony.infoSafe);
	} else {
		pony.infoSafe = pony.info;
		pony.encryptedInfoSafe = encryptInfo(info);
	}

	// crc
	pony.__crc = createCharacterCRC(account._id.toString(), originalName);
}

function createCharacterCRC(accountId: string, characterName: string) {
	const characterNameBuffer = encodeString(characterName)!;
	const accountIdBuffer = encodeString(accountId)!;
	const buffer = new Uint32Array(Math.ceil((characterNameBuffer.byteLength + accountIdBuffer.byteLength) / 4));
	const bufferUint8 = new Uint8Array(buffer.buffer);
	bufferUint8.set(characterNameBuffer);
	bufferUint8.set(accountIdBuffer, characterNameBuffer.byteLength);
	return computeCRC(buffer) & 0xffff;
}

export function createExtraOptions(character: ICharacter) {
	const options: any = {
		ex: true,
	};

	if (character.auth && !isForbiddenName(character.auth.name)) {
		options.site = {
			provider: character.auth.provider,
			name: character.auth.name,
			url: character.auth.url,
		};
	}

	return options;
}

export function logRemovedCharacter({ _id, account, name, info }: ICharacter) {
	log(systemMessage(`${account}`, `removed pony [${_id}] "${name}" ${info}`));
}


const COPY_DISTANCE = 20;
const COPY_DETECTION = SECOND * 30;
const COPY_MATCH = 0.85; // 85%
export async function swapCharacter(client: IClient, world: World, query: QueryFilter<ICharacter>) {
	const { server, offlineClients, activeClients } = world;
	if (client.isSwitchingMap)
		return;

	if (client.dead) {
		return;
	}
	const now = Date.now();

	if ((now - client.lastSwap) < SWAP_TIMEOUT) {
		return;
	}
	client.lastSwap = now;


	const updateOffline = () => {
		const offlineClient = offlineClients.getClientByCharacterId(client.accountId, client.characterId);
		if (offlineClient) {
			offlineClient.pony.options = client.pony.options;
			// Cloning is necessary to prevent overwriting
			offlineClient.characterState = cloneDeep(client.characterState);
			if (client.pony.options) {
				const hold = client.pony && client.pony.options && client.pony.options.hold;
				const gun = client.pony && client.pony.options && client.pony.options.gun;
				if (hold) {
					offlineClient.characterState.hold = getEntityTypeName(hold);
					offlineClient.pony.holdData = offlineClient.characterState.holdData = client.pony.holdData;
				} else {
					offlineClient.characterState.hold = undefined;
					offlineClient.pony.holdData = offlineClient.characterState.holdData = undefined;
				}

				if (gun) {
					const weapon = getBattleSaddleFromType(gun);
					offlineClient.characterState.gun = weapon && weapon.name ? weapon.name : undefined;
					offlineClient.pony.gunData = offlineClient.characterState.gunData = client.pony.gunData;
				} else {
					offlineClient.characterState.gun = undefined;
					offlineClient.pony.gunData = offlineClient.characterState.gunData = undefined;
				}
			} else {
				offlineClient.characterState.hold = undefined;
			}
		}
	};

	const character = await queryCharacter(query);

	if (!character) {
		return saySystem(client, `${client.localization.get(lCantFindChar)}`);
	}

	if (client.characterId === character._id.toString()) {
		return saySystem(client, `${client.localization.get(lCantSwitchToSameChar)}`);
	}

	if (isPonyFlying(client.pony) && !canPonyFly(decompressPony(character.info || ''))) {
		return saySystem(client, `${client.localization.get(lCantSwapCharInFlight)}`);
	}

	if (character.lastEdited) {
		const accountDate = (new Date(character.lastEdited)).getTime();
		if (accountDate > client.connectedTime) { // character has been modified in while player being in game
			const now = Date.now();
			const diff = now - accountDate;
			if (diff < COPY_DETECTION) {
				if (isCopyingCharacter(client, world, character)) {
					// client.shadowed = true; // should we temporarily shadow cloner?
					// return saySystem(client, `Cloning detected`); // should we block switching?
				}
			}
		}
	}
	const characterState = getCharacterState(character, server.id, client.map);
	if (characterState && isPonyFlying(client.pony) && isDrunk(characterState.drunk)) {
		return saySystem(client, `${client.localization.get(lCantSwapDrunkCharInFlight)}`);
	}
	if (client.mintAlsDeathIncoming) {
		delete client.mintAlsDeathIncoming;
	}

	if (client.drunkDeathIncoming) {
		delete client.drunkDeathIncoming;
	}

	updateOffline(); //updating before swap
	const state = createCharacterState(client.pony, client.map, client.health.current);

	updateCharacterState(client.characterId, server.id, state)
		.catch(logger.error);
	Character.updateOne({ _id: character._id }, { lastUsed: new Date() }).exec()
		.catch(logger.error);

	const oldCharacterId = client.characterId;
	updateClientCharacter(client, character);
	activeClients.updateClientByCharacterId(client, oldCharacterId);
	updatePony(client.pony, client.account, client.character);
	updatePonyFromState(client.pony, getCharacterState(character, server.id, client.map));
	const options = client.pony.options as PonyOptions;
	if (!options.tag) {
		options.tag = undefined;
	}

	if (!options.drunk) {
		options.drunk = undefined;
	}

	if (!options.mintAls) {
		options.mintAls = undefined;
	}

	updateOffline(); //updating after swap
	options.expr = encodeExpression(undefined);

	const td = client.tokenData as TokenData;
	td.character = client.character;

	client.pony.state &= ~EntityState.Magic;
	client.pony.state &= ~EntityState.OpenedWings;

	if (!isDrunk(options.drunk || 0) && isDrunkSittingState(client.pony.state)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonySitting));
	} else if (!isDrunk(options.drunk || 0) && isDrunkStandingState(client.pony.state)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyStanding));
	} else {
		setDrunkAndState(client, options.drunk || 0);
	}
	if (options.mintAls) {
		addMintAltEffect(client);
	}

	pushUpdateEntity({
		entity: client.pony, options: { hold: 0, gun: 0, toy: 0, ...options },
		flags: UpdateFlags.Info | UpdateFlags.Name | UpdateFlags.Options | UpdateFlags.State,
	});

	cleanupPonyOptions(client.pony);
	client.myEntity(client.pony.id, client.characterName, client.character.info!, client.characterId, client.pony.__crc || 0);
	client.actionParam(-1, Action.GunHoldUpdate, client.pony.gunData);
	client.actionParam(-1, Action.HoldUpdate, client.pony.holdData);
	const holdItem = getHoldItemName(client.pony);
	client.reporter.systemLog(`Swapped to "${client.characterName}" (h:${holdItem}) cid: ${client.characterId}`);
	client.lastSwap = Date.now();
}
function getSimilarityScore(obj: any, obj2: any): number {
	const obj1Type = typeof obj;
	const obj2Type = typeof obj2;

	if (obj1Type !== obj2Type) {
		return 0;
	}
	switch (obj1Type) {
		case 'boolean':
		case 'string':
		case 'number': {
			return obj === obj2 ? 1 : 0;
		}
		case 'object': {
			if (obj === null && obj2 === null) {
				return 1;
			} else if (obj2 === null) {
				return 0;
			} else if (obj === null) {
				return 0;
			} else {
				const keys = Object.keys(obj);
				let total = 0;
				let score = 0;

				for (let i = 0; i < keys.length; i++) {
					total++;
					score += getSimilarityScore(obj[keys[i]], obj2[keys[i]]);
				}
				return total ? score / total : 0;
			}
		}
	}
	return 0;
}


function getScore(clientPonyInfo: PonyInfoNumber, characterInfo: string, victim: IClient) {
	if (!victim.character.info)
		return 0;
	if (characterInfo === victim.character.info) {
		return 1;
	}
	return getSimilarityScore(clientPonyInfo, decompressPony(victim.character.info));
}

function isCopyingCharacter(client: IClient, world: World, character: ICharacter) {
	if (!character.info)
		return false;
	const clientPonyInfo = decompressPony(character.info);
	const target = client.selected;
	const reportFunction = (victim: IClient, score: number) => {
		client.reporter.mod.other(
			'Potential character copy detected!',
			`Victim [${victim.accountName}] [${victim.accountId}]\n Match score: ${Math.round(score * 100)}%\n Details:\nV:[${victim.character.info}] -> C:[${character.info}]`);
	};

	if (target && target.client) {
		const score = getScore(clientPonyInfo, character.info, target.client);
		if (score > COPY_MATCH) {
			reportFunction(target.client, score);
			return true;
		}
	}
	const victims = world.activeClients.clients.filter(c => c !== client && c.map === client.map && distance(client.pony, c.pony) < COPY_DISTANCE);
	for (const victim of victims) {
		const score = getScore(clientPonyInfo, character.info, victim);
		if (score > COPY_MATCH) {
			reportFunction(victim, score);
			return true;
		}
	}
	return false;
}
