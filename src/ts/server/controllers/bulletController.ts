import { random } from 'lodash';
import { isEntityColliding } from '../../common/collision';
import { REGION_SIZE } from '../../common/constants';
import { isFacingRight } from '../../common/entities/entityUtils';
import { bulletEntities } from '../../common/weapons/weaponCommon';
import { MapFirearmUsage, Point, FirearmWeaponDescription } from '../../common/interfaces/interfaces';
import { attachDebugMethod, clamp, distance, distanceXY, pushUniq, removeItem } from '../../common/utils';
import { getEntityTypeName } from '../../common/entities';
import { getDestFromVelocity as updateEntityVelocity } from '../entityUtils';
import { getExpectedRegion, transferToRegion } from '../regionUtils';
import { BulletServerEntity, Controller, IClient, ServerEntity, ServerMap, ServerParty, ServerRegion } from '../serverInterfaces';
import { timingEnd, timingStart } from '../timing';
import { World } from '../world';

export interface LaserWeapon {
	client: IClient;
	weaponDef: FirearmWeaponDescription;
}

export class BulletController extends Controller {
	name = 'bullet-controller';
	private readonly minKillDistance = 0.7;
	private readonly additionalKillDistance = 0.25;
	private readonly laserKillDistance = 0.75;
	// How many clients are allowed in region before optimization kicks in
	// setting this to lower value also reduces victim checking
	private readonly regionLimitOptimization = 10;
	private bullets: BulletServerEntity[] = [];
	private lasers: LaserWeapon[] = [];

	constructor(private world: World) {
		super();
		attachDebugMethod('BulletController', this);
	}
	static deserialize(_value: string, _world: World): BulletController {
		throw new Error('BulletController not supported to be created from serialization');
	}
	serialize(): string {
		return '';
	}
	initialize() {}
	update(delta: number, _now: number) {
		timingStart('BulletController.update()');
		const toRemoveBullets: BulletServerEntity[] = [];
		const toRemoveLasers: LaserWeapon[] = [];
		// check bullets
		for (let i = 0; i < this.bullets.length; i++) {
			if (this.updateBullet(delta, this.bullets[i])) {
				toRemoveBullets.push(this.bullets[i]);
			}
		}
		// remove used bullets or expired bullets
		for (let i = 0; i < toRemoveBullets.length; i++) {
			removeItem(this.bullets, toRemoveBullets[i]);
			this.world.removeEntity(toRemoveBullets[i], toRemoveBullets[i].map);
		}
		// check lasers
		for (let i = 0; i < this.lasers.length; i++) {
			if (this.lasers[i].client.offline) {
				toRemoveLasers.push(this.lasers[i]);
			} else {
				this.updateLaser(this.lasers[i].client, this.lasers[i].weaponDef);
			}
		}
		for (let i = 0; i < toRemoveLasers.length; i++) {
			removeItem(this.lasers, toRemoveLasers[i]);
		}
		timingEnd();
	}

	addMovingBullet(bullet: ServerEntity, initialPos: Point, def: FirearmWeaponDescription, map: ServerMap, owner: ServerEntity, party?: ServerParty) {
		if (DEVELOPMENT && !bulletEntities.has(bullet.type)) {
			throw new Error(`Entity "${getEntityTypeName(bullet.type)}" is not bullet type`);
		}
		const bulletServerEntity: BulletServerEntity = bullet as BulletServerEntity;
		if (map.firearmUsage === MapFirearmUsage.PartyOnly) {
			bulletServerEntity.party = party;
		}
		bulletServerEntity.weaponDef = def;
		bulletServerEntity.map = map;
		bulletServerEntity.owner = owner;
		bulletServerEntity.initialPos = initialPos;
		bulletServerEntity.lifeTime = def.bullet.lifeTime;
		if (!this.updateBullet(0, bulletServerEntity)) {
			this.world.addEntity(bullet, map);
			pushUniq(this.bullets, bulletServerEntity);
		}
	}
	addLasterBullet(client: IClient, weaponDef: FirearmWeaponDescription) {
		const exist = this.lasers.find(l => l.client === client);
		if (exist)
			return exist;
		const key: LaserWeapon = { client, weaponDef };
		this.lasers.push(key);
		return key;
	}
	removeLaserBullet(key: LaserWeapon) {
		removeItem(this.lasers, key);
	}
	updateLaser(client: IClient, weapon: FirearmWeaponDescription) {
		const range = 2;
		const map = client.map;
		const pony = client.pony;
		const right = isFacingRight(client.pony);
		const centerRegionIndex = this.getRegionIndex(pony.x, pony.y, map);
		const regionCenter = map.__regions[centerRegionIndex];

		let region: ServerRegion | undefined;
		if (right) {
			if (regionCenter.x < map.regionsX - 1) {
				region = map.__regions[centerRegionIndex + 1];
			}
		} else if (regionCenter.x > 0) {
			region = map.__regions[centerRegionIndex - 1];
		}
		const checkRegions = [regionCenter, region];

		for (let i = 0; i < checkRegions.length; i++) {
			if (checkRegions[i]) {
				for (let j = 0; j < checkRegions[i]!.clientPonies.length; j++) {
					const target = checkRegions[i]!.clientPonies[j];
					if (target === client || target.offline || target.dead)
						continue;
					if (map.firearmUsage === MapFirearmUsage.PartyOnly && (!client.party || target.party !== client.party))
						continue;
					const actualRage = right ? range : -range;
					const dist = distanceXY(pony.x + actualRage, pony.y,
						checkRegions[i]!.clientPonies[j].pony.x, checkRegions[i]!.clientPonies[j].pony.y);
					if (dist < this.laserKillDistance) {
						const bulletDamage = weapon.specifications.damage;
						const randomDamage = random(bulletDamage * 0.75, bulletDamage || 1);
					const health = checkRegions[i]!.clientPonies[j].health.current;
					checkRegions[i]!.clientPonies[j].health.set(Math.round(health - randomDamage));
						return true;
					}
				}
			}
		}
		return false;
	}
	private updateBullet(delta: number, bullet: BulletServerEntity) {
		const map = bullet.map;
		const currentRegion = getExpectedRegion(bullet, map);
		updateEntityVelocity(bullet, delta, map);
		if (isEntityColliding(bullet.x, bullet.y, map, false)) {
			return true;
		}

		bullet.lifeTime -= delta;
		if (bullet.lifeTime < 0) {
			return true;
		}
		const targetRegion = getExpectedRegion(bullet, map);
		const regionChanged = currentRegion !== targetRegion;

		if (regionChanged) {
			transferToRegion(bullet, targetRegion, map);
		}

		const right = bullet.vx > 0;
		const index = right ? map.__regions.length + targetRegion.y * map.regionsX + targetRegion.x : targetRegion.y * map.regionsX + targetRegion.x;
		const checkers = map.regionOptChecks[index];
		const len = checkers.length;
		if (!(Math.random() < bullet.weaponDef.specifications.accuracy / 100)) {
			return false;
		}
		const killDist = (this.minKillDistance + (bullet.weaponDef.bullet.speed / 20) * this.additionalKillDistance);
		for (let i = 0; i < len; i++) {
			const lenPonies = checkers[i]!.clientPonies.length;
			// if there are too many clients in region the for loop is going to shrink itself
			// for skipping some of clients checking
			const optimizationSkipping = Math.ceil(lenPonies / this.regionLimitOptimization) || 1;
			let offset = random(0, lenPonies);
			for (let j = 0; j < lenPonies; j += optimizationSkipping) {
				const jj = (offset + j) % lenPonies;
				if (checkers[i]!.clientPonies[jj].pony === bullet.owner)
					continue;

				if (checkers[i]!.clientPonies[jj].dead)
					continue;

				if (bullet.party) {
					if (!checkers[i]!.clientPonies[jj].party) {
						continue;
					}
					if (checkers[i]!.clientPonies[jj].party!.id !== bullet.party.id) {
						continue;
					}
				}
				const dis = distance(checkers[i]!.clientPonies[jj].pony, bullet);
				if (dis < killDist) {
					const bulletDistance = distance(bullet.initialPos, bullet);
					const distanceDamage = Math.max(0, 1 - (bulletDistance / 20));
					const bulletDamage = Math.floor(bullet.weaponDef.specifications.damage * distanceDamage);
					if (bulletDamage) {
						const randomDamage = this.getRandomDamage(bulletDamage);
						this.damageClient(checkers[i]!.clientPonies[jj], randomDamage);
					}
					return true;
				}
			}
		}
		return false;
	}
	getRandomDamage(maxDamage: number) {
		return random(maxDamage * 0.75, maxDamage || 1);
	}
	damageClient(client: IClient, damage: number) {
		if (damage) {
			const health = client.health.current;
			client.health.set(Math.round(health - damage));
		}
	}
	private getRegionIndex(x: number, y: number, map: ServerMap) {
		const rx = clamp(Math.floor(x / REGION_SIZE), 0, map.regionsX - 1) | 0;
		const ry = clamp(Math.floor(y / REGION_SIZE), 0, map.regionsY - 1) | 0;
		return (rx + ((ry * map.regionsX) | 0)) | 0;
	}
}
