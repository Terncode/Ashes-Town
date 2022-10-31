import { last, repeat } from 'lodash';
import { toByteArray } from 'base64-js';
import { encodeString } from 'ag-sockets/dist/utf8';
import { PonyOptions, EntityState, UpdateFlags, PonyInfoNumber } from '../common/interfaces';
import { ICharacter, IAccount, Character, MongoQuery, queryCharacter } from './db';
import { isForbiddenName } from '../common/security';
import { supporterData } from '../common/adminUtils';
import { CharacterFlags, CharacterState, ServerConfig, CharacterStateFlags } from '../common/adminInterfaces';
import { hasFlag, randomPoint, bitmask, computeCRC, cloneDeep, distance } from '../common/utils';
import { log, systemMessage, logger } from './logger';
import { World } from './world';
import { ServerEntity, ServerMap, IClient, TokenData } from './serverInterfaces';
import { pony as ponyEntity, getEntityType, getEntityTypeName } from '../common/entities';
import { PONY_INFO_KEY, SECOND, SWAP_TIMEOUT } from '../common/constants';
import { decompressPony, compressPony } from '../common/compressPony';
import { canFly, canMagic } from '../client/ponyUtils';
import { canUseTag } from '../common/tags';
import { replaceEmojis } from '../client/emoji';
import { setEntityName, pushUpdateEntity, updateEntityState } from './entityUtils';
import { saySystem } from './chat';
import { isPonyFlying, isDrunk, isDrunkSittingState, isDrunkStandingState, setPonyState } from '../common/entityUtils';
import { createCharacterState, updateClientCharacter, setDrunkAndState, addMintAltEffect, removeTheFence, getHoldItemName } from './playerUtils';
import { encodeExpression } from '../common/encoders/expressionEncoder';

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
	const byAccountAndCharacterId = (c: IClient) => c.accountId === accountId && c.characterId === characterId;

	// const online = world.clients.find(byAccountAndCharacterId);
	// if (online) {
	// 	return online.characterState;
	// }
	const offlines =  world.offlineClients.filter(byAccountAndCharacterId);
	if (offlines.length) {
		return last(offlines)!.characterState;
	}

	return undefined;
}

export function getAndFixCharacterState(
	server: ServerConfig, character: ICharacter, account: IAccount, world: World
): CharacterState {
	const map = world.getPublicMap('stable2');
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

	if (state.hold) {
		const type = getEntityType(state.hold);

		if (type) {
			pony.options.hold = type;
		}
	} else if (pony.options.hold) {
		pony.options.hold = 0;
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

	if (state.health) {
		pony.options.health = state.health;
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
	const level = supporterData(account)?.actualLevel;

	if (character.tag && canUseTag(account, character.tag)) {
		options.tag = character.tag;
	} else if (level && !hasFlag(character.flags, CharacterFlags.HideSupport)) {
		options.tag = `sup${level}`;
	}

	pony.options = options;
	pony.extraOptions = createExtraOptions(character);
	pony.canFly = canFly(ponyInfo);
	pony.canMagic = canMagic(ponyInfo);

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
	pony.crc = createCharacterCRC(account._id.toString(), originalName);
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
const COPY_MATCH = 0.5; // 80%
export async function swapCharacter(client: IClient, world: World, query: MongoQuery<ICharacter>) {
	const { server, offlineClients } = world;
	if (client.isSwitchingMap)
		return;

	if (client.dead) {
		return;
	}

	if ((Date.now() - client.lastSwap) < SWAP_TIMEOUT) {
		return;
	}

	if (client.frozen) {
		saySystem(client, `You cannot swap character right now`);
		return;
	}
	const updateOffline = () => {
		const offlineClient = offlineClients.find(c => c.accountId === client.accountId && c.characterId === client.characterId);
		if (offlineClient) {
			offlineClient.pony.options = client.pony.options;
			// Cloning is necessary to prevent overwriting
			offlineClient.characterState = cloneDeep(client.characterState);
			if (client.pony.options) {
				if (client.pony.options.hold) {
					offlineClient.characterState.hold = getEntityTypeName(client.pony.options.hold);
				} else {
					offlineClient.characterState.hold = undefined;
				}
			} else {
				offlineClient.characterState.hold = undefined;
			}
		}
	};

	const character = await queryCharacter(query);

	if (!character) {
		return saySystem(client, `Can't find character`);
	}

	if (client.characterId === character._id.toString()) {
		return saySystem(client, `Cannot switch to same character`);
	}

	if (isPonyFlying(client.pony) && !canFly(decompressPony(character.info || ''))) {
		return saySystem(client, `Can't swap to that character in-flight`);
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
		return saySystem(client, `Can't swap to drunk character in-flight`);
	}
	if (client.mintAlsDeathIncoming) {
		delete client.mintAlsDeathIncoming;
	}

	if (client.drunkDeathIncoming) {
		delete client.drunkDeathIncoming;
	}
	const oldOptions = client.pony.options;
	removeTheFence(client);
	updateOffline(); //updating before swap
	const state = createCharacterState(client.pony, client.map);
	updateCharacterState(client.characterId, server.id, state)
		.catch(logger.error);
	Character.updateOne({ _id: character._id }, { lastUsed: new Date() }).exec()
		.catch(logger.error);
	updateClientCharacter(client, character);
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
	if (oldOptions && oldOptions.health !== undefined) {
		options.health = oldOptions.health;
	}
	removeTheFence(client, true);
	updateOffline(); //updating after swap
	options.expr = encodeExpression(undefined);

	const td = client.tokenData as TokenData;
	td.character = client.character;
	td.accountId = client.characterId;

	client.pony.state &= ~EntityState.Magic;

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
		entity: client.pony, options: { hold: 0, toy: 0, ...options },
		flags: UpdateFlags.Info | UpdateFlags.Name | UpdateFlags.Options | UpdateFlags.State,
	});

	cleanupPonyOptions(client.pony);
	client.myEntity(client.pony.id, client.characterName, client.character.info!, client.characterId, client.pony.crc || 0);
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
	const victims = world.clients.filter(c => c !== client && c.map === client.map && distance(client.pony, c.pony) < COPY_DISTANCE);
	for (const victim of victims) {
		const score = getScore(clientPonyInfo, character.info, victim);
		if (score > COPY_MATCH) {
			reportFunction(victim, score);
			return true;
		}
	}
	return false;
}
