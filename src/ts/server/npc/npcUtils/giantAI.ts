import { delay } from 'bluebird';
import { clamp, random, sample, sampleSize } from 'lodash';
import { MAX_HEALTH, SECOND } from '../../../common/constants';
import { setPonyState } from '../../../common/entityUtils';
import { TileType, EntityState, Weather, CreateEntityMethod, Flying } from '../../../common/interfaces';
import { distanceXY, includes, point } from '../../../common/utils';
import { updateEntityOptions, updateEntityState } from '../../entityUtils';
import { effectEntity, effectEntities } from '../../maps/utils/mapUtils';
import { animateShake, killPlayer } from '../../playerUtils';
import { IClient, ServerMap, ServerRegion } from '../../serverInterfaces';
import { World } from '../../world';
import * as entities from '../../../common/entities';
import { ChaserBehavior, DeadlyChaseNPCCore, Spawnable } from './deadlyChaseNPCCore';
import { dropInventoryItem } from '../../inventoryServerUtils';
import { CircularTileBreakageInRadius, TileBreakageInRadiusSpecification } from '../../maps/utils/circularTileBreakage';
import { CountDownSign, SignMethods } from '../../maps/utils/countDownSign';
import { DefinedLocalization } from '../../../common/localization';
import { isEntityColliding } from '../../../common/collision';
import { AutoChaserBehavior, AutoSpawnable, DeadlyChaseNPCAutoSpawnable } from './deadlyChaseNPCAutoSpawnable';
import { getRegionGlobal } from '../../../common/region';
import { getTile } from '../../../common/tileUtils';

export const lDiedOnGiantSpawn = DefinedLocalization.define({
	default: 'Standing near suspicious objects is not a good idea',
	ru: 'Стоять рядом с подозрительными объектами - не очень хорошая идея'
});

export const lDeadStomp = DefinedLocalization.define({
	default: 'You have been stomped',
	ru: 'Вас раздавили'
});

export interface AIProps {
    spawnable: Spawnable;
    behavior: ChaserBehavior;
}

export interface AIAdditionalProps extends AIProps {
	x: number;
	y: number;
}

export interface AIPropsAutoSpawn {
    spawnable: AutoSpawnable;
    behavior: AutoChaserBehavior;
}
export interface MainAIProps extends AIProps {
	dropItems: number;
}
export interface GiantProperties {
    propsAI: MainAIProps;
	additionalNpc?: AIAdditionalProps[];
	additionalNpcAutoSpawn?: AIPropsAutoSpawn[];
    bigCooldown: number; // on killed
    smallCooldown: number; // despawned
    cooldownSign?: CreateEntityMethod;
    cooldownActivated?: CreateEntityMethod;
	rewardOnDamage?: {
		damage: number,
		fn: (client: IClient) => void;
	};

    rubbishText?: {
        change: number;
        text: string[];
    };
}

const tileBreakerSpec: TileBreakageInRadiusSpecification = {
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
};

export class GiantAI extends DeadlyChaseNPCCore implements SignMethods {
	private SPAWN_DAMAGE_MULTIPLAYER = 1.40;
	private JUMP_DAMAGE_MULTIPLAYER = 1.50;
	private isGiantOnMap = false;
	private countDownSign: CountDownSign;
	private additionalNpcs: {x: number, y: number, ai: DeadlyChaseNPCCore}[] = [];
	private additionalNpcsAuto: DeadlyChaseNPCCore[] = [];
	private lastBaseTime = 0;
	private clientDamageMap = new Map<string, number>();
	private nextRubbishMessage = 0;
	private nextJump = 0;
	private jumpDamageArea = 10;

	constructor(private x: number, private y: number, world: World, private map: ServerMap,private  props: GiantProperties) {
		super(props.propsAI.spawnable, map, world, props.propsAI.behavior);
		world.aiController.add(this);

		if (props.additionalNpc) {
			for (const npcProp of props.additionalNpc) {
				const npc = new DeadlyChaseNPCCore(npcProp.spawnable, map, world, npcProp.behavior);
				this.additionalNpcs.push({ai: npc, x:npcProp.x, y:npcProp.y});
				world.aiController.add(npc);
			}
		}
		if (props.additionalNpcAutoSpawn) {
			for (const npcProp of props.additionalNpcAutoSpawn) {
				const npc = new DeadlyChaseNPCAutoSpawnable(npcProp.spawnable, map, world, npcProp.behavior);
				this.additionalNpcsAuto.push(npc);
			}
		}
		this.countDownSign = new CountDownSign(x, y, props.bigCooldown, map, world, props.cooldownSign);
		this.countDownSign.onTrigger = (self, delta, now) => this.onTrigger(self, delta, now);
		this.countDownSign.onUpdate = (self, delta) => this.onUpdate(self, delta);
	}

	onUpdate(sign: CountDownSign, delta: number) {
		if (this.isGiantOnMap) {
			this.nextJump += delta;
			if (this.nextJump > 5) {
				this.nextJump = -60;
				this.jump();
			}
			if (this.props.rubbishText) {
				this.nextRubbishMessage += delta;
				if (this.nextRubbishMessage > this.props.rubbishText.change) {
					const text = sample(this.props.rubbishText.text)!;
					sign.setText(text);
					this.nextRubbishMessage = 0;
				}
			}
		}
	}

	async onTrigger(sign: CountDownSign, _delta: number, _now: number) {
		if (sign.entity.region!.clients.length === 0) {
			sign.reset();
			return;
		}
		if (!this.handleAutoSpawn(this.x, this.y - 2, false, true)) {
			sign.reset();
			sign.setTime(this.props.smallCooldown);
			return;
		}
		this.nextJump = -random(2, 7);
		for (const npc of this.additionalNpcs) {
			if (npc.ai.killableNPC) {
				continue;
			}
			for (let i = 0; i < 10; i++) {
				const x = npc.x + random(-3, 3, true);
				const y = npc.y + random(-3, 3, true);
				if (npc.ai.handleAutoSpawn(x, y, true)) {
					break;
				}
			}
			if (!npc.ai.killableNPC) {
				npc.ai.handleAutoSpawn(npc.x, npc.y, true);
			}
		}

		if (this.props.cooldownActivated) {
			this.countDownSign.changeSignEntity(this.props.cooldownActivated);
		}

		for (const autoSpawnNpc of this.additionalNpcsAuto) {
			this.world.aiController.add(autoSpawnNpc);
		}

		effectEntity(entities.landmineExplosion(this.x, this.y), this.map, this.world, SECOND);
		this.damageInRange(this.x, this.y, getRegionGlobal(this.map, this.x, this.y), lDiedOnGiantSpawn, this.SPAWN_DAMAGE_MULTIPLAYER);
		this.isGiantOnMap = true;
		this.lastBaseTime = this.world.baseTime;
		this.world.setTime(0);
		this.world.setFreezeTime(true);
		this.world.setWeather(Weather.Blizzard, true); // Changing weather
		sign.setText('Oh no');

		setTimeout(() => {
			sign.textVisibility(false);
		}, SECOND * 20);

		this.nextRubbishMessage = -20;
		await delay(SECOND);
	}

	protected onDeath(client?: IClient | undefined): void {
		super.onDeath(client);
		this.onDisappear();
	}

	protected onHurt(damage: number, client?: IClient | undefined): void {
		if (this.props.rewardOnDamage) {
			if (client) {
				let currentDamage = this.clientDamageMap.get(client.accountId) || 0;
				currentDamage += damage;
				if (currentDamage > this.props.rewardOnDamage!.damage) {
					this.props.rewardOnDamage!.fn(client);
					currentDamage = 0;
				}
				this.clientDamageMap.set(client.accountId, currentDamage);
			}
		}
		super.onHurt(damage, client);
	}

	private onDisappear() {
		this.isGiantOnMap = false;
		this.countDownSign.reset();
		this.world.setWeather(Weather.None);
		this.countDownSign.textVisibility(true);
		if (this.props.cooldownSign) {
			this.countDownSign.changeSignEntity(this.props.cooldownSign);
		}
		this.world.setWeather(Weather.None, false);
		this.world.unfreezeTimeInstant(this.lastBaseTime);
		// for (const npc of this.additionalNpcs) {
		// 	npc.ai.despawn();
		// }
		for (const autoSpawnNpc of this.additionalNpcsAuto) {
			this.world.aiController.remove(autoSpawnNpc);
		}
	}

	protected dropItemsOnDeath(x: number, y: number): void {
		const items = sampleSize(this.generatedDropItems, this.props.propsAI.dropItems);
		const dropRange = 20; // 20 is a bit hight isn't?
		for (const item of items) {
			let dynamicDropRage = dropRange;
			for (let i = 0; i < 25; i++) {
				const xx = x + random(-dynamicDropRage, dynamicDropRage, true);
				const yy = y + random(-dynamicDropRage, dynamicDropRage, true);
				if (!isEntityColliding(xx,yy, this.map, false)) {
					const flying: Flying = {
						start: point(xx, yy - 0.75),
						end: point(xx, yy),
					};
					dropInventoryItem(item(), xx, yy, this.world, this.map, flying, false);
					break;
				}
				if (i % 5 === 0) {
					dynamicDropRage -= dropRange * 0.15;
					dynamicDropRage = clamp(dynamicDropRage, 2, dropRange);
				}
			}
		}
	}

	private shouldCancelJump(): boolean {
		if (!(this.entity && this.entity.region)) {
			// The AI was killed!
			this.resume();
			this.nextJump = -random(2, 7);
			return true;
		}
		return false;
	}

	private calculateDamage(x1: number, y1: number, x2: number, y2: number, range = 10) {
		const distance = distanceXY(x1, y1, x2, y2);
		if (distance < range) {
			return Math.round(((range - distance) / range)  * 100);
		}
		return 0;
	}

	despawn() {
		this.countDownSign.setTime(this.props.smallCooldown);
		super.despawn();
	}

	private damageInRange(x: number, y: number, region: ServerRegion, deathLocale: string | number, multiplayer =  1,  range?: number) {
		const damagedClients: IClient[] = [];
		for (const client of region.clients) {
			if (!client.dead && !client.isSwitchingMap) {
				const dmg = clamp(this.calculateDamage(x, y, client.pony.x, client.pony.y, range) * multiplayer, 0, MAX_HEALTH);
				if (dmg) {
					const newHealth = client.health.current - dmg;
					if (newHealth <= 0) {
						killPlayer(client, deathLocale);
					} else {
						client.health.set(newHealth);
						damagedClients.push(client);
					}
				}
			}
		}
		const ignore = [
			this.killableNPC,
			...this.additionalNpcs.map(obj => obj.ai.killableNPC),
			...this.additionalNpcsAuto.map(ai => ai.killableNPC).filter(e => e)
		];
		for (const killable of this.map.killable) {
			if (!includes(ignore, killable)) {
				const dmg = this.calculateDamage(x, y, killable.x, killable.y, range);
				if (dmg) {
					killable.healthHandler.set(killable.healthHandler.current - dmg);
				}
			}
		}
		return damagedClients;
	}

	async jump(): Promise<boolean> {
		this.nextJump = -100;

		if (this.killableNPC && this.killableNPC.region && this.killableNPC.region.clients.length) {
			// Do not jump while in water
			const tile = getTile(this.map, this.killableNPC.x, this.killableNPC.y);
			if (tile === TileType.Water || tile === TileType.WalkableWater ||
				tile === TileType.SewerWater || tile === TileType.StableWater ||
				tile === TileType.SwampWater) {
				this.nextJump = -random(2, 7);
				return false;
			}

			const tileBreaker = new CircularTileBreakageInRadius(this.killableNPC.x, this.killableNPC.y, this.jumpDamageArea, tileBreakerSpec, this.map, this.world);

			const tileCircle = tileBreaker.getAffectedTiles();
			for (const circle of tileCircle) {
				const tileEntities = circle.map(e => entities.npcAttackJumpingTile(e.x, e.y));
				effectEntities(tileEntities, this.map, this.world, SECOND * 3);
			}

			this.suspend(); // suspending AI
			//effectEntity(entities.landmineExplosion(this.killableNPC.x, this.killableNPC.y), this.map, this.world, SECOND); // charge animation

			await delay(SECOND * 2);
			if (this.shouldCancelJump())
				return false;

			effectEntity(entities.npcAttackJumping(this.killableNPC.x, this.killableNPC.y), this.map, this.world, SECOND); // before jump entity
			updateEntityState(this.killableNPC, setPonyState(this.killableNPC.state, EntityState.PonyJumping));

			await delay(SECOND);
			if (this.shouldCancelJump())
				return false;

			tileBreaker.breakTiles();
			effectEntity(entities.npcAttackLanding(this.killableNPC.x, this.killableNPC.y), this.map, this.world, SECOND); // after jump entity
			const dmgc = this.damageInRange(this.killableNPC.x, this.killableNPC.y, getRegionGlobal(this.map, this.killableNPC.x, this.killableNPC.y), lDeadStomp, this.JUMP_DAMAGE_MULTIPLAYER, this.jumpDamageArea);
			animateShake(dmgc);
			setTimeout(async() => {
				// restoration code
				while (!tileBreaker.restore(32)) { // how many tile should it restore each "tick"
					await delay(SECOND); // delay of each "tick"
				}
			}, SECOND * 5);

			updateEntityState(this.killableNPC, setPonyState(this.killableNPC.state, EntityState.PonyStanding));
			setTimeout(() => {
				for (const client of dmgc) {
					updateEntityOptions(client.pony, { shaking: 0 });
				}
				this.resume();  // resuming ai AI
				this.nextJump = -random(2, 7);
			}, SECOND * 0.25);
			return true;
		} else  {
			this.nextJump = -random(2, 7);
			return false;
		}
	}

	destroy() {
		this.countDownSign.destroy();
		this.deactivate();
		this.world.aiController.remove(this);
		for (const npc of this.additionalNpcs) {
			this.world.aiController.remove(npc.ai);
		}
		for (const autoSpawnNpc of this.additionalNpcsAuto) {
			this.world.aiController.remove(autoSpawnNpc);
		}
	}
}
