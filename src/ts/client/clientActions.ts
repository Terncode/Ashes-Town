import { NgZone } from '@angular/core';
import {
	MapInfo, WorldState, Action, NotificationFlags, Pony, LeaveReason,
	SayData, MapState, Apply, InfoFlags, PonyData, FriendStatusData, WorldMap,
	PartyMember, PartyFlags, EntityState, AudioType, Playable,
} from '../common/interfaces/interfaces';
import { hasFlag, findById, getTimer, bitmask, toFixed, writeClipboard } from '../common/utils';
import { createPony, updateHealthBar } from './pony';
import { setTileAtRegion, findEntityById, createWorldMap, removeRegions, } from './worldMap';
import { GameService } from '../components/services/gameService';
import { PonyTownGame } from './game';
import { supportsLetAndConst, isInIncognitoMode } from './clientUtils';
import { savePlayerPosition, setAclCookie } from './sec';
import {
	addNotification, removeNotification, markGameAsLoaded, resetGameFields, isSelected
} from './gameUtils';
import { Model } from '../components/services/model';
import { decodeUpdate } from '../common/encoders/updateDecoder';
import {
	updatePonyInfoWithPoof, subscribeRegion, handleUpdates, handleUpdateEntity,
	handleRemoveEntity, handleSays, handleEntityInfo, handleUpdatePonies,
	filterEntityName, handleUpdateFriends
} from './handlers';
import { nameToHTML } from '../common/emoji';
import { createLightData } from '../common/timeUtils';
import { defaultPalette } from '../generated/sprites';
import { decodeIntractableInterface } from '../common/encoders/interactableDecoder';
import { decodeInventory } from '../common/encoders/inventoryDecoder';
import { ClientActionsTemplate } from '../common/clientActionsTemplate';
import { AdditionalHoldData, ShootDes, ShootType } from '../common/interfaces/interfaces';
import { isPony } from '../common/entities/entityUtils';
import { toWorldX, toWorldY } from '../common/positionUtils';
import { centerCameraOn, updateCamera } from '../common/camera';
import { mockPaletteManager } from '../common/paletteManager';
import { decodeParty } from '../common/encoders/partyDecoder';
import { updateParty } from './partyUtils';
import { PONY_INFO_KEY, SECOND, tileHeight, tileWidth } from '../common/constants';
import { audioMap, AudioSprite } from '../generated/audioFiles';
import { enumToPlayable } from './audio/audioUtils';
import { gunHoldWeapons, battleSaddleWeapons } from '../common/weapons/weaponCommon';

function findPonyById(map: WorldMap, id: number) {
	const entity = findEntityById(map, id);
	return entity && isPony(entity) ? entity : undefined;
}

export class ClientActions extends ClientActionsTemplate {
	constructor(
		private gameService: GameService, private game: PonyTownGame,
		private model: Model, private zone: NgZone
	) {
		super();
	}
	private apply: Apply = func => this.zone.run(func);
	connected() {
		resetGameFields(this.game);
		this.game.__map = createWorldMap();
		this.game.__inventory = { items: [] };
		this.game.__player = undefined;
		this.apply(() => this.gameService.joined());

		const supportsWasm = typeof WebAssembly !== 'undefined';
		const info = 0 |
			(isInIncognitoMode ? InfoFlags.Incognito : 0) |
			(supportsWasm ? InfoFlags.SupportsWASM : 0) |
			(supportsLetAndConst() ? InfoFlags.SupportsLetAndConst : 0);

			this.game.send(server => server.actionParam2(Action.Info, info));
		this.game.weaponHandler?.resetActiveStatus();
	}
	disconnected() {
		this.model.updatePonyObjectState(this.game);
		resetGameFields(this.game);
		this.apply(() => this.gameService.disconnected());
	}
	invalidVersion() {
		DEVELOPMENT && !TESTS && console.error('Invalid version');
	}
	// @Method({ binary: [Bin.U32] })
	queue(place: number) {
		this.game.placeInQueue = place;
	}
	// @Method({ binary: [Bin.Obj, Bin.Bool] })
	worldState(state: WorldState, initial: boolean) {
		this.game.placeInQueue = 0;
		this.game.setWorldState(state, initial);
	}
	// @Method({ binary: [Bin.Obj, Bin.Obj] })
	mapState(info: MapInfo, state: MapState) {
		this.game.__map = createWorldMap(info, state);
		this.game.__player = undefined;
		this.game.setupMap();
		//this.game.drawHealthBars = hasFlag(info.flags, MapFlags.EnableMelee);
		this.game.lightData = createLightData(this.game.season, this.game.holiday);
		this.game.weatherHandler.updateWeather(true);
		this.game.mapEditing.initMap();
	}
	// @Method({ binary: [Bin.Obj] })
	mapUpdate(state: MapState) {
		//const weatherChange = this.game.__map.state.weather !== state.weather;
		this.game.__map.state = state;
		this.game.lightData = createLightData(this.game.season, this.game.holiday);
		this.game.weatherHandler.updateWeather();
		this.game.forceClear();
		//if (weatherChange) {
		//	this.game.audio.initTracks(this.game.season, this.game.holiday, this.game.__map.type, this.game.__map.state.weather);
		//}
	}
	// @Method({ binary: [] })
	mapSwitching() {
		this.game.loaded = false;
		this.game.placeInQueue = 0;

		if (this.game.__player) {
			this.game.__player.vx = 0;
			this.game.__player.vy = 0;
		}
	}
	// @Method({ binary: [Bin.I32, Bin.I32, Bin.U8Array] })
	mapTest(width: number, height: number, buffer: Uint8Array) {
		const data = new Uint32Array(width * height);
		(new Uint8Array(data.buffer)).set(buffer);
		this.game.minimap = { width, height, data };
		this.game.mapEditing.initMap();
	}
	// @Method({ binary: [BinEntityId, Bin.Str, Bin.Str, Bin.Str, Bin.U16] })
	myEntity(id: number, name: string, info: string, characterId: string, crc: number) {
		this.game.__playerId = id;
		this.game.__playerName = name;
		this.game.__playerInfo = info;

		this.game.__model.updatePonyObjectState(this.game);
		this.game.__playerCharId = characterId;

		const pony = findById(this.model.__ponies, characterId);

		if (pony) {
			this.model.selectPony(pony);
		}

		if (this.game.__party) {
			this.game.__party.members.forEach(m => m.self = m.id === id);
			this.game.onPartyUpdate.next();
		}

		const entity = findEntityById(this.game.__map, id) as Pony | undefined;

		if (entity) {
			entity.name = name;
			updatePonyInfoWithPoof(this.game, entity, info, crc);
		}

		this.game.onActionsUpdate.next();
	}
	// @Method({ binary: [[Bin.U8], [Bin.U8Array], Bin.U8Array, [Bin.U8Array], BinSayDatas] })
	update(unsubscribes: number[], subscribes: Uint8Array[], updates: Uint8Array | null, regions: Uint8Array[], says: SayData[]) {
		removeRegions(this.game.__map, unsubscribes, this.game.weatherHandler);

		for (const subscribe of subscribes) {
			subscribeRegion(this.game, subscribe);
		}

		if (subscribes.length) {
			markGameAsLoaded(this.game);
		}

		if (updates) {
			handleUpdates(this.game, updates);
		}

		for (const region of regions) {
			const { x, y, updates, removes, tiles } = decodeUpdate(region);

			for (const update of updates) {
				handleUpdateEntity(this.game, update);
			}

			for (const id of removes) {
				handleRemoveEntity(this.game, id);
			}

			for (const tile of tiles) {
				setTileAtRegion(this.game.__map, x, y, tile.x, tile.y, tile.type);
			}

			if (tiles.length) {
				this.game.mapEditing.onTileUpdate();
			}
		}

		for (const [id, message, type] of says) {
			handleSays(this.game, id, message, type);
		}
	}
	// @Method({ binary: [Bin.F32, Bin.F32, Bin.Bool] })
	fixPosition(x: number, y: number, safe: boolean, resetVelocity: boolean) {
		if (DEVELOPMENT && !TESTS && !safe) {
			console.error(`fix position (${x.toFixed(3)}, ${y.toFixed(3)})`);
		}
		const player = this.game.__player;

		if (player) {
			const correctCam = Math.max(player.x, x) - Math.min(player.x, x) > toWorldX(this.game.camera.current.w) ||
				Math.max(player.y, y) - Math.min(player.y, y) > toWorldY(this.game.camera.current.h);
			player.x = x;
			player.y = y;
			if (resetVelocity) {
				player.vx = 0;
				player.vy = 0;
			}
			savePlayerPosition();
			if (correctCam) {
				centerCameraOn(this.game.camera.current, player);
				updateCamera(this.game.camera.current, player, this.game.__map);
				this.game.animateCamera();
			}
		}

		this.game.send(server => server.fixedPosition());
	}

	// @Method({ binary: [BinEntityId, Bin.U8, Bin.Obj, Bin.Str, Bin.Str] })
	actionParam(id: number, action: Action, param: any, string?: string, banTimer?: string) {
		switch (action) {
			case Action.ACL:
				if (id === this.game.__playerId && param) {
					setAclCookie(param);
				}
				if (banTimer) {
					this.model.banTimer = banTimer;
				}
				if (string) {
					let timer = '';
					if (banTimer !== undefined) {
						const r = getTimer(banTimer);
						timer += r ? `\n${getTimer(banTimer)}` : '';
					}
					this.model.accountAlert = string + timer;
				}
				break;
			case Action.FriendsCRC:
				this.game.nextFriendsCRC = 0;
				break;
			case Action.SupportUpdate:
				if (this.model.__account) {
					this.model.__account.supporter = param;
				}
				break;
			case Action.MoneyUpdate:
				this.game.__money = param;
				this.game.__onMoneyUpdate.next(this.game.__money);
				break;
			case Action.Freeze:
				this.game.frozen = param;
				break;
			case Action.KickReason:
				this.gameService.leftMessage = string;
				break;
			case Action.GunHoldUpdate:
				this.game.gunData = param as AdditionalHoldData;
				break;
			case Action.HoldUpdate:
				this.game.holdData = param as AdditionalHoldData;
				break;
			default:
				DEVELOPMENT && !TESTS && console.error(`actionParam: Invalid action: ${action}`);
		}
	}
	// @Method({ binary: [Bin.U8] })
	left(reason: LeaveReason) {
		this.model.updatePonyObjectState(this.game);
		this.game.__player = undefined;
		this.game.__map = createWorldMap();
		this.apply(() => this.gameService.left('clientActions.left', reason));
		this.game.mapEditing.initMap();
	}
	// @Method({ binary: [BinNotificationId, BinEntityId, Bin.Str, Bin.Str, Bin.Str, Bin.U8, Bin.U8Array] })
	addNotification(id: number, entityId: number, name: string, message: string, note: string,
		flags: NotificationFlags, playable: number, fallbackPonyInfo?: Uint8Array) {

		const defaultCharacter = hasFlag(flags, NotificationFlags.Supporter) ? this.game.supporterPony : this.game.offlinePony;
		const createOrUseDefaultCharacter = () => {
			return fallbackPonyInfo ?
			createPony(0, 0, fallbackPonyInfo ? bitmask(fallbackPonyInfo, PONY_INFO_KEY) : '',
				mockPaletteManager.addArray(defaultPalette), mockPaletteManager) : defaultCharacter;
		};
		const pony = (entityId && findPonyById(this.game.__map, entityId)) || createOrUseDefaultCharacter();
		const filteredName = filterEntityName(this.game, name, hasFlag(flags, NotificationFlags.NameBad));
		message = message.replace(/#NAME#/g, nameToHTML(filteredName || ''));
		this.apply(() => {
			addNotification(this.game, { id, message, note, pony, flags, open: false, fresh: true });
			this.game.audioEngine?.playNotification(audioMap.get(playable) as Playable);
		});
	}
	// @Method({ binary: [BinNotificationId] })
	removeNotification(id: number) {
		this.apply(() => removeNotification(this.game, id));
	}
	// @Method({ binary: [BinEntityId, BinEntityId] })
	updateSelection(currentId: number, newId: number) {
		if (isSelected(this.game, currentId)) {
			const pony = findPonyById(this.game.__map, newId);
			if (pony) {
				this.game.select(newId ? pony : undefined);
			}
			if (!pony) { // TODO: Maybe not wait for player to get added onto map
				setTimeout(() => {
					this.game.select(newId ? findPonyById(this.game.__map, newId) : undefined);
				}, SECOND);
			}
		}
		this.game.onEntityIdUpdate.next({ old: currentId, new: newId });
	}
	// @Method({ binary: [[Bin.U8Array]] })
	updateParty(buffer: Uint8Array | undefined) {
		const partyUpdate = decodeParty(buffer);
		let members: undefined | PartyMember[];
		let pvp = false;
		if (partyUpdate) {
			const findPony = (id: number) => this.game.__map.__entitiesById.get(id) ||
			this.game.__selected && this.game.__selected.id === id ? this.game.__selected :
			this.game.__party?.members.find(e => e.id === id)?.pony;

			if (partyUpdate.type === 'normal') {
				members = partyUpdate.members.map<PartyMember>(([id, flags]) => ({
					id,
					pony: findPonyById(this.game.__map, id) || this.game.fallbackPonies.get(id),
					self: id === this.game.__playerId,
					leader: hasFlag(flags, PartyFlags.Leader),
					pending: hasFlag(flags, PartyFlags.Pending),
					offline: hasFlag(flags, PartyFlags.Offline),
					deaths: 0,
					kills: 0
				}));
			} else if (partyUpdate.type === 'pvp') {
				members = [];
				for (const [id, flags, deaths, kills, health] of partyUpdate.members) {
					members.push({
						id,
						pony: findPonyById(this.game.__map, id) || this.game.fallbackPonies.get(id),
						self: id === this.game.__playerId,
						leader: hasFlag(flags, PartyFlags.Leader),
						pending: hasFlag(flags, PartyFlags.Pending),
						offline: hasFlag(flags, PartyFlags.Offline),
						deaths,
						kills
					});
					const toUpdate = findPony(id);
					if (toUpdate) {
						updateHealthBar(toUpdate, this.game, health);
					}
				}

				for (const [id, flags] of partyUpdate.pending) {
					members.push({
						id,
						pony: findPonyById(this.game.__map, id) || this.game.fallbackPonies.get(id),
						self: id === this.game.__playerId,
						leader: hasFlag(flags, PartyFlags.Leader),
						pending: hasFlag(flags, PartyFlags.Pending),
						offline: hasFlag(flags, PartyFlags.Offline),
						deaths:0,
						kills: 0,
					});
				}
				pvp = true;

			}  else if (partyUpdate.type === 'announce') {
				if (!this.game.__party) {
					DEVELOPMENT && console.error('Announcing pvp while not in party!');
					return;
				}
				const party = this.game.__party;
				this.apply(() => {
					party.pvp = partyUpdate.pvp;
					if (!partyUpdate.pvp) {
						for (const member of party.members) {
							member.deaths = 0;
							member.kills = 0;
						}
					}
					this.game.onPartyUpdate.next();
				});
				return;
			} else if (partyUpdate.type === 'health-update') {
				if (this.game.__party) {
					const toUpdate = findPony(partyUpdate.member);
					if (toUpdate) {
						updateHealthBar(toUpdate, this.game, partyUpdate.health);
					}
					return;
				}
			} else if (partyUpdate.type === 'pvp-update') {
				if (this.game.__party) {
					const member = this.game.__party.members.find(e => e.id === partyUpdate.member);
					this.apply(() => {
						if (member) {
							member.kills = partyUpdate.kills;
							member.deaths = partyUpdate.deaths;
						}
						this.game.onPartyUpdate.next();
					});
					return;
				}
			}
		}

		if (members) {
			const missing = members.filter(p => !p.pony).map(p => p.id);
			if (missing.length) {
				this.game.send(server => server.getPonies(missing));
			}
		}

		this.apply(() => {
			this.game.__party = updateParty(this.game.__party, members, pvp);
			this.game.onPartyUpdate.next();
		});
	}
	// @Method({ binary: [[BinEntityId, Bin.Obj, Bin.U8Array, Bin.U8Array, BinEntityPlayerState, Bin.Bool]] })
	updatePonies(ponies: PonyData[]) {
		handleUpdatePonies(this.game, ponies);
	}
	// @Method({ binary: [Bin.Obj, Bin.Bool] })
	updateFriends(friends: FriendStatusData[], removeMissing: boolean) {
		handleUpdateFriends(this.game, friends, removeMissing);
	}
	// @Method({ binary: [BinEntityId, Bin.Str, Bin.U32, Bin.Bool] })
	entityInfo(id: number, name: string, crc: number, nameBad: boolean) {
		handleEntityInfo(this.game, id, name, crc, nameBad);
	}
	// @Method({ binary: [Bin.U8Array] })
	interactableInterface(buffer: Uint8Array ) {
		const intractable = decodeIntractableInterface(buffer);
		if (!intractable) {
			this.game.onInterface.next(undefined);
			return;
		}
		this.game.onInterface.next(intractable);
		//this.game.releaseKeys();
	}
	// @Method({ binary: [Bin.Obj] })
	entityList(value: { name: string; x: number; y: number; z: number, state: EntityState }[], screen: boolean) {
		if (DEVELOPMENT || BETA) {
			let list = '';
			const entitiesText = true; // set this to false if you want old output
			const processEntity = (name: string, x: number, y: number, z: number, state: EntityState) => {
				let enclose = (text: string) => text;
				if (hasFlag(state, EntityState.OverrideZ) && hasFlag(state, EntityState.FacingRight)) {
					enclose = (text: string) => `setFacingRight(setOverrideZ(${text}, ${z}))`;
				} else if (hasFlag(state, EntityState.OverrideZ)) {
					enclose = (text: string) => `setOverrideZ(${text}, ${z})`;
				} else if (hasFlag(state, EntityState.FacingRight)) {
					enclose = (text: string) => `setFacingRight(${text})`;
				}

				if (screen) {
					return `addScreen(${enclose(`entities.${name}(${x}, ${y})`)});`;
				}
				return `add(${enclose(`${entitiesText ? 'entities.' : ''}${name}(${toFixed(x, 3)}, ${toFixed(y, 3)}${entitiesText ? ')' : ''}`)});`;
			};


			list = value.map(({ name, x, y, z, state }) => processEntity(name, x,y,z,state)).join('\n');
			if (writeClipboard(list)) {
				this.game.sysMsg(`Copied to clipboard\n${list}`);
			}
			console.log(`ENTITIES:\n${list}`);
		}
	}
	// @Method({ binary: [Bin.U8Array] })
	syncInventory(inventoryBuffer: Uint8Array) {
		const inventory = decodeInventory(inventoryBuffer);
		this.game.__inventory = inventory;
		this.game.onInventoryUpdate.next(inventory);
		DEVELOPMENT && console.log('Inventory updated');
	}
	// @Method({binary: [BinEntityId, Bin.Str]})
	announceDeath(id: number, message?: string) {
		const self = this.game.__player && this.game.__player.id === id;
		if (self) {
			this.game.triggerDeadScreen(message);
		}
		const entity = this.game.__map.__entitiesById.get(id);
		if (entity) {
			if (entity.healthBar) {
				entity.healthBar.health = 0;
			}
			//playEffect(this.game, entity, poof.type);
			//removeEntity(this.game.map, entity);
		}
	}
	sound(sprite: AudioSprite, audioType: AudioType, volume?: number, x?: number, y?: number, distance?: number) {
		const playable = enumToPlayable(sprite);
		volume ||= undefined;
		distance ||= undefined;

		switch (audioType) {
			case AudioType.UI:
				this.game.audioEngine?.playUI(playable);
				break;
			case AudioType.Notification:
				this.game.audioEngine?.playNotification(playable);
				break;
			case AudioType.Static:
				this.game.audioEngine?.playStatic(playable, volume);
				break;
			case AudioType.Position:
				this.game.audioEngine?.playOnPos(playable, x! / tileWidth, y! / tileHeight,  distance!, volume || undefined);
				break;
			default:
				throw new Error('Not supported playable');
		}
	}
	// @Method({ binary: [Bin.Obj] })
	testPositions(data: { frame: number; x: number | undefined; y: number | undefined; moved: boolean; }[]) {
		if (DEVELOPMENT) {
			const round = (x: number) => Math.round(x * 100);
			const same = (ax = 0, ay = 0, bx = 0, by = 0) => round(ax) === round(bx) && round(ay) === round(by);
			const fmt = (x: number | undefined) => (x === undefined ? '-' : x.toFixed(2)).padStart(5);

			for (let i = 1; i < data.length; i++) {
				if (data[i - 1].frame !== (data[i].frame - 1)) {
					data.splice(i, 0, { frame: data[i - 1].frame + 1, x: undefined, y: undefined, moved: false });
				}
			}

			const clientIndex = this.game.positions.findIndex(p => p.moved);
			const serverIndex = data.findIndex(p => p.moved);
			const offset = serverIndex - clientIndex;

			const dat = data.map((p, i) => {
				const pt = this.game.positions[i - offset] || { x: undefined, y: undefined };
				return { frame: p.frame, ax: p.x, ay: p.y, bx: pt.x, by: pt.y, serverMoved: p.moved, clientMoved: pt.moved };
			});

			const log = dat.map(({ frame, ax, ay, bx, by, serverMoved, clientMoved }, i) =>
				`${frame.toString().padStart(7)} | ` +
				`${fmt(ax)}, ${fmt(ay)} ${serverMoved ? 'M' : ' '} | ` +
				`${fmt(bx)}, ${fmt(by)} ${clientMoved ? 'M' : ' '} | ` +
				`${same(ax, ay, bx, by) ? '= ' : '  '} ` +
				`${i > 0 && dat[i - 1].frame !== (frame - 1) ? 'I ' : '  '}`)
				.join('\n');

			console.log(
				`  frame |     server     |     client     |    \n` +
				`-----------------------------------------------\n` +
				`${log}`);
		}
	}

	// @Method({ binary: [BinEntityId, Bin.U16, Bin.Bool, Bin.Bool, Bin.F32, Bin.I8] })
	entityShoot(id: number, hold: number, broke: boolean, mouth: boolean, newX: number, laserType: number) {
		const pony = findPonyById(this.game.__map, id);
		if (!pony || !isPony(pony)) {
			return;
		}

		const weaponType = hold;
		const weapon = gunHoldWeapons.get(weaponType) || battleSaddleWeapons.get(weaponType);
		if (!weapon) {
			return;
		}

		const shootDes: ShootDes = {
			type: weaponType,
			shootType: mouth ? ShootType.Mouth : ShootType.BattleSaddle,
			newX: newX,
			break: broke,
			laserType: laserType,
		};
		this.game.weaponHandler?.shoot(pony, shootDes);
	}

	// @Method({ binary: [Bin.U8, Bin.Bool, Bin.Bool] })
	syncFirearmState(_type: number, reloading: boolean, _rapidShooting: boolean) {
		this.game.weaponHandler?.setReload(reloading);
	}
}
