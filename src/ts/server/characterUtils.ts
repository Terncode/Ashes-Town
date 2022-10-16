import { last, repeat } from 'lodash';
import { toByteArray } from 'base64-js';
import { encodeString } from 'ag-sockets/dist/utf8';
import { PonyOptions, EntityState, UpdateFlags, Action } from '../common/interfaces';
import { ICharacter, IAccount, Character, MongoQuery, queryCharacter } from './db';
import { isForbiddenName } from '../common/security';
import { supporterLevel } from '../common/adminUtils';
import { CharacterFlags, CharacterState, ServerConfig, CharacterStateFlags } from '../common/adminInterfaces';
import { hasFlag, randomPoint, bitmask, computeCRC, cloneDeep } from '../common/utils';
import { log, systemMessage, logger } from './logger';
import { World } from './world';
import { ServerEntity, ServerMap, IClient } from './serverInterfaces';
import { pony as ponyEntity, getEntityType } from '../common/entities';
import { HEALTH_DAMAGE_COOLDOWN, PONY_INFO_KEY, SWAP_TIMEOUT } from '../common/constants';
import { decompressPony, compressPony } from '../common/compressPony';
import { canFly, canMagic } from '../client/ponyUtils';
import { canUseTag } from '../common/tags';
import { replaceEmojis } from '../client/emoji';
import { setEntityName, pushUpdateEntity, updateEntityState } from './entityUtils';
import { saySystem } from './chat';
import { isPonyFlying, isDrunk, isDrunkSittingState, isDrunkStandingState, setPonyState } from '../common/entityUtils';
import { createCharacterState, updateClientCharacter, setDrunkAndState, addMintAltEffect } from './playerUtils';
import { encodeExpression } from '../common/encoders/expressionEncoder';
import {  getBattleSaddleFromName, getBattleSaddleFromType } from '../common/battleSaddleMap';
import { getEntityNameFromType } from '../components/services/model';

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

export async function updateCharacterState(characterId: string, serverId: string, state: CharacterState) {
	await Character.updateOne({ _id: characterId }, { [`state.${serverId}`]: state }).exec();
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
	const map = world.getStable2Map();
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
		if (!options.gun) {
			delete options.gun;
		}
		if (!options.extra) {
			delete options.extra;
		}
		if (!options.health) {
			delete options.health;
		}
		if (!options.healthDamageTaken) {
			delete options.healthDamageTaken;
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
	const level = supporterLevel(account);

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

export async function swapCharacter(client: IClient, { server, offlineClients }: World, query: MongoQuery<ICharacter>) {
	if (client.isSwitchingMap)
		return;

	if (!client.firearmState.state.reloading || !client.firearmState.state.rapidShooting)
		return;

	if (client.dead) {
		saySystem(client, 'You have to respawn before switching character!');
		return;
	}

	const now = Date.now();

	if ((now - client.lastSwap) < SWAP_TIMEOUT) {
		return;
	}
	if ((now - client.health.lastTakenDamage) < HEALTH_DAMAGE_COOLDOWN) {
		saySystem(client, 'You just just took damage! You cannot switch your character right now!');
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
				const hold = client.pony && client.pony.options && client.pony.options.hold;
				const gun = client.pony && client.pony.options && client.pony.options.gun;
				if (hold) {
					offlineClient.characterState.hold = getEntityNameFromType(hold);
					offlineClient.pony.gunData = offlineClient.characterState.gunData = client.pony.holdData;
				} else {
					offlineClient.characterState.hold = undefined;
					offlineClient.pony.gunData = offlineClient.characterState.gunData = undefined;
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
		return saySystem(client, `Can't find character`);
	}

	if (isPonyFlying(client.pony) && !canFly(decompressPony(character.info || ''))) {
		return saySystem(client, `Can't swap to that character in-flight`);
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

	updateOffline(); //updating before swap
	const state = createCharacterState(client.pony, client.map);
	updateCharacterState(client.characterId, server.id, state)
		.catch(logger.error);
	Character.updateOne({ _id: character._id }, { lastUsed: new Date() }).exec()
		.catch(logger.error);
	updateClientCharacter(client, character);
	updatePony(client.pony, client.account, client.character);
	const swapPonyState = getCharacterState(character, server.id, client.map);
	updatePonyFromState(client.pony, swapPonyState);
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
	if (!options.health) {
		options.health = undefined;
	}
	updateOffline(); //updating after swap
	options.expr = encodeExpression(undefined);


	client.pony.state &= ~EntityState.Magic;

	client.pony.gunData = swapPonyState.gunData;
	client.pony.holdData = swapPonyState.holdData;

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
	client.actionParam(-1, Action.GunHoldUpdate, client.pony.gunData);
	client.actionParam(-1, Action.HoldUpdate, client.pony.holdData);
	client.reporter.systemLog(`Swapped to "${client.characterName}"`);
	client.lastSwap = Date.now();
}
