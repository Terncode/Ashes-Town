import { delay } from 'bluebird';
import { random, sample, sampleSize } from 'lodash';
import { SECOND } from '../../../common/constants';
import { setPonyState } from '../../../common/entityUtils';
import { TileType, EntityState, Weather, CreateEntityMethod, Flying } from '../../../common/interfaces';
import { distanceXY, includes, point, randomBoolean } from '../../../common/utils';
import { getTile, getRegionGlobal } from '../../../common/worldMap';
import { updateEntityOptions, updateEntityState } from '../../entityUtils';
import { effectEntity, effectEntities } from '../../maps/utils/mapUtils';
import { killPlayer } from '../../playerUtils';
import { IClient, ServerMap, ServerRegion } from '../../serverInterfaces';
import { World } from '../../world';
import { IDeadlyChaseNPCObservable, DeadlyChaseNPCObservable } from './deadlyChaseNPCObservable';
import * as entities from '../../../common/entities';
import { ChaserBehavior, DeadlyChaseNPCCore, Spawnable } from './deadlyChaseNPCCore';
import { dropInventoryItem } from '../../inventoryServerUtils';
import { toys } from '../../../common/toys';
import { hasToyUnlocked2 } from '../../toys';
import { addOneItemToInventory, invGift, invGiftWeapons } from '../../../common/inventory';
import { saySystem } from '../../chat';
import { DefinedLocalization } from '../../../common/localization';
import { CircularTileBreakageInRadius } from '../../maps/utils/circularTileBreakage';
import { CountDownSign } from '../../maps/utils/countDownSign';

export const lDiedOnGiantSpawn = DefinedLocalization.define({
	default: 'You died on Giant spawn',
	//ru: ''
});

export const lDeadStomp = DefinedLocalization.define({
	default: 'You have been stomped',
	//ru: ''
});


export const lGiftToyGiven = DefinedLocalization.define({
	default: 'Gift (toy) was given to you because you dealt $DAMAGE+HP damage.',
	//ru: ''
});

export const lGiftWeaponGiven = DefinedLocalization.define({
	default: 'Gift (weapon) was given to you because you dealt $DAMAGE+HP damage.',
	//ru: ''
});

export const lGiftDroppedOnGround = DefinedLocalization.define({
	default: 'Failed to add into inventory. Gift was dropped on ground',
	//ru: ''
});

interface AIProps {
    spawnable: Spawnable;
    behavior: ChaserBehavior;
}
interface MainAIProps extends AIProps {
	dropItems: number;
}
export interface GiantProperties {
    propsAI: MainAIProps;
	additionalNpc?: AIProps[];
    bigCooldown: number; // on killed
    smallCooldown: number; // despawned
    cooldownSign?: CreateEntityMethod;
    cooldownActive?: CreateEntityMethod;
	rewardOnDamage?: {
		damage: number,
		fn: (client: IClient) => void;
	};

    rubbishText?: {
        change: number;
        text: string[];
    };
}

export function createGiantWithCountDownSign(x: number, y: number, world: World, map: ServerMap, props: GiantProperties) {
	const npcObserve: IDeadlyChaseNPCObservable = {};
	const npcAI = new DeadlyChaseNPCObservable(props.propsAI.spawnable, map, world, props.propsAI.behavior, npcObserve);

	world.aiController.add(npcAI);
	const additionalNpcs: DeadlyChaseNPCCore[] = [];

	if (props.additionalNpc) {
		for (const npcProp of props.additionalNpc) {
			const npc = new DeadlyChaseNPCCore(npcProp.spawnable, map, world, npcProp.behavior);
			additionalNpcs.push(npc);
			world.aiController.add(npc);
		}
	}

	let active = false;

	const resetObserve = () => {
		delete npcObserve.onDeath;
		delete npcObserve.onDespawn;
		delete npcObserve.onHurt;
		active = false;
	};

	npcObserve.dropItemsOnDeath = (x, y, _client, _items, internalRanomizerItems) => {
		const items = sampleSize(internalRanomizerItems, props.propsAI.dropItems);
		for (const item of items) {
			const xx = x + random(-3, 3, true);
			const yy = y + random(-2, 2, true);
			const flying: Flying = {
				start: point(xx, yy - 0.75),
				end: point(xx, yy),
			};
			dropInventoryItem(item(), xx, yy, world, map, flying, false);
		}
	};

	let nextMsg = 0;
	let nextJump = 0;
	const calculateDamage = (x1: number, y1: number, x2: number, y2: number) => {
		const range = 10;
		const distance = distanceXY(x1, y1, x2, y2);
		if (distance < range) {
			return Math.round((range - distance) * 10);
		}
		return 0;
	};

	const damageInRange = (x: number, y: number ,region: ServerRegion, deathLocale: string | number) => {
		const damagedClients: IClient[] = [];
		for (const client of region.clients) {
			if (!client.dead && !client.isSwitchingMap) {
				const dmg = calculateDamage(x, y, client.pony.x, client.pony.y);
				if (dmg) {
					const newHealth = client.health.current - dmg;
					if (newHealth < 0) {
						killPlayer(client, deathLocale);
					} else {
						client.health.set(newHealth);
						damagedClients.push(client);
					}
				}
			}
		}
		const ignore = [npcAI.npc, ...additionalNpcs.map(ai => ai.killableNPC)];
		for (const killable of map.killable) {
			if (!includes(ignore, killable)) {
				const dmg = calculateDamage(x, y, killable.x, killable.y);
				if (dmg) {
					killable.healthHandler.set(killable.healthHandler.current - dmg);
				}
			}
		}
		return damagedClients;
	};
	const animateShake = async (clients: IClient[]) =>  {
		const levels = [4, /*3, 2, 1,*/ 0];
		for (let i = 0; i < levels.length; i++) {
			const level = levels[i];
			for (const client of clients) {
				const option = { shaking: level };
				if (!client.dead && !client.offline && !client.isSwitchingMap){
					updateEntityOptions(client.pony, option);
				}
			}
			await delay(SECOND * 2);
		}
	};

	const jump = async () => {
		const isJumpCancelled = (): boolean => {
			if (!(npcAI.npc && npcAI.npc.region)) {
				// The AI was killed durning jump faze. exiting out to prevent errors
				npcAI.resume();
				nextJump = -random(2, 7);
				return true;
			}
			return false;
		};

		if (npcAI.npc && npcAI.npc.region && npcAI.npc.region.clients.length) {
			// Do not jump while in water
			const tile = getTile(map, npcAI.npc.x, npcAI.npc.y);
			if (tile === TileType.Water || tile === TileType.WalkableWater ||
				tile === TileType.SewerWater || tile === TileType.StableWater ||
				tile === TileType.SwampWater) {
				nextJump = -random(2, 7);
				return;
			}


			const tileBreaker = new CircularTileBreakageInRadius(npcAI.npc.x, npcAI.npc.y, 7, {
				[TileType.Ice]: {
					replacerTile: TileType.Water,
					effect: {
						entity: entities.poof
					},
				},
				[TileType.SnowOnIce]: {
					replacerTile: TileType.Water,
					effect: {
						entity: entities.poof
					},
				},
				[TileType.Grass]: {
					replacerTile: TileType.Dirt,
					effect: {
						entity: entities.npcAttackLandingSnowCrash
					},
				},
				[TileType.Grass2]: {
					replacerTile: TileType.Dirt,
					effect: {
						entity: entities.npcAttackLandingSnowCrash
					},
				}
			}, map, world);

			const tileCircle = tileBreaker.getAffectedTiles();
			for (const circle of tileCircle) {
				const tileEntities = circle.map(e => entities.npcAttackJumpingTile(e.x, e.y));
				effectEntities(tileEntities, map, world, SECOND * 3);
			}

			npcAI.suspend(); // suspending AI
			effectEntity(entities.landmineExplosion(npcAI.npc.x, npcAI.npc.y), map, world, SECOND); // charge animation
			await delay(SECOND * 2);
			if (isJumpCancelled())
				return;

			effectEntity(entities.npcAttackJumping(npcAI.npc.x, npcAI.npc.y), map, world, SECOND); // before jump entity
			updateEntityState(npcAI.npc, setPonyState(npcAI.npc.state, EntityState.PonyJumping));
			await delay(SECOND);

			// The AI was killed durning jump faze. exiting out to prevent errors
			if (isJumpCancelled())
				return;

			effectEntity(entities.npcAttackLanding(npcAI.npc.x, npcAI.npc.y), map, world, SECOND); // after jump entity
			const dmgc = damageInRange(npcAI.npc.x, npcAI.npc.y, getRegionGlobal(map, npcAI.npc.x, npcAI.npc.y), lDeadStomp);
			animateShake(dmgc);
			tileBreaker.breakTiles();
			setTimeout(async() => {
				// restoration code
				while(!tileBreaker.restore(32)) { // how many tile should it restore each "tick"
					await delay(SECOND); // delay of each "tick"
				}
			}, SECOND * 5);

			updateEntityState(npcAI.npc, setPonyState(npcAI.npc.state, EntityState.PonyStanding));
			setTimeout(() => {
				for (const client of dmgc) {
					updateEntityOptions(client.pony, { shaking: 0 });
				}
				npcAI.resume();  // resuming ai AI
				nextJump = -random(2, 7);
			}, SECOND * 0.25);

		} else  {
			nextJump = -random(2, 7);
		}
	};

	const sign = new CountDownSign(x, y, 30, map, world);
	sign.onTrigger = async (obj) => {
		if (obj.entity.region!.clients.length === 0) {
			obj.reset();
			return;
		}
		if (!npcAI.handleAutoSpawn(x, y)) {
			obj.reset();
			return;
		}
		nextJump = -random(2, 7);
		for (const npc of additionalNpcs) {
			for (let i = 0; i < 10; i++) {
				if (npc.handleAutoSpawn(x + random(-5, 5, true), y + random(-5, 5, true))) {
					break;
				}
			}
		}

		if (props.cooldownActive) {
			sign.changeSignEntity(props.cooldownActive);
		}
		effectEntity(entities.landmineExplosion(106, 23), map, world, SECOND);
		damageInRange(x, y, getRegionGlobal(map, x, y), lDiedOnGiantSpawn);
		active = true;
		const time = world.time;
		world.setTime(0);
		world.setFreezeTime(true);
		world.setWeather(Weather.Blizzard, true); // Changing weather
		obj.setText('Oh no');
		setTimeout(() => {
			sign.textVisibility(false);
		}, SECOND * 20);
		nextMsg = -20;
		await delay(SECOND);

		if (props.rewardOnDamage) {
			const clientDamageMap = new Map<string, number>();
			npcObserve.onHurt = (damage, client) => {
				if (client) {
					let currentDamage = clientDamageMap.get(client.accountId) || 0;
					currentDamage += damage;
					if (currentDamage > props.rewardOnDamage!.damage) {
						props.rewardOnDamage!.fn(client);
						currentDamage = 0;
					}
					clientDamageMap.set(client.accountId, currentDamage);
				}
			};
		}
		const onDisappear = () => {
			active = false;
			resetObserve();
			obj.reset();
			world.setWeather(Weather.None);
			sign.textVisibility(true);
			if (props.cooldownSign) {
				sign.changeSignEntity(props.cooldownSign);
			}
			world.setWeather(Weather.None, false);
			world.unfreezeTimeInstant(time);
			for (const npc of additionalNpcs) {
				npc.despawn();
			}
		};

		npcObserve.onDeath = () => onDisappear();
		npcObserve.onDespawn = () => {
			obj.setTime(10);
			onDisappear();
		};

	};

	sign.onUpdate = (obj, delta) => {
		if (active) {
			nextJump += delta;
			if (nextJump > 5) {
				nextJump = -60;
				jump();
			}
			if (props.rubbishText) {
				nextMsg += delta;
				if (nextMsg > props.rubbishText.change) {
					const text = sample(props.rubbishText.text)!;
					obj.setText(text);
					nextMsg = 0;
				}
			}
		}
	};

	return () => {
		npcAI.deactivate();
		world.aiController.remove(npcAI);
		for (const npc of additionalNpcs) {
			world.aiController.remove(npc);
		}
		sign.destroy();
	};
}

function giveToyGift(client: IClient, damage: number, world: World, map: ServerMap) {
	const inv = client.inventory.get();
	if (addOneItemToInventory(invGift(1), inv, client.inventory.size())) {
		const giftMessage = client.localization.get(lGiftToyGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, giftMessage);
		client.inventory.save(inv);
	} else {
		const fallback = client.localization.get(lGiftDroppedOnGround);
		const giftMessage = client.localization.get(lGiftToyGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, `${giftMessage}\n${fallback}`);
		dropInventoryItem(invGift(1), client.pony.x, client.pony.y, world, map);
	}
}

function giveWeaponGift(client: IClient, damage: number, world: World, map: ServerMap) {
	const inv = client.inventory.get();
	if (addOneItemToInventory(invGiftWeapons(1), inv, client.inventory.size())) {
		const giftMessage = client.localization.get(lGiftWeaponGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, giftMessage);
		client.inventory.save(inv);
	} else {
		const fallback = client.localization.get(lGiftDroppedOnGround);
		const weaponMessage = client.localization.get(lGiftWeaponGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, `${weaponMessage}\n${fallback}`);
		dropInventoryItem(invGiftWeapons(1), client.pony.x, client.pony.y, world, map);
	}
}


export function createRewardWithGifts(onDamageDealt: number, world: World, map: ServerMap): GiantProperties['rewardOnDamage'] {
	const fn = (client: IClient) => {
		let canHaveToys = false;
		for (const toy of toys) {
			if (!hasToyUnlocked2(toy, client.account.state?.toys)) {
				canHaveToys = true;
				break;
			}
		}
		if (canHaveToys) {
			const toyGift = randomBoolean();

			if (toyGift) {
				giveToyGift(client, onDamageDealt, world, map);
			} else {
				giveWeaponGift(client, onDamageDealt, world, map);
			}
		} else {
			giveWeaponGift(client, onDamageDealt, world, map);
		}
	};

	return {
		damage: onDamageDealt,
		fn,
	};
}
