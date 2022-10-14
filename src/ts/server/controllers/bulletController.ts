import { random } from 'lodash';
import { isEntityColliding } from '../../common/collision';
import { REGION_SIZE } from '../../common/constants';
import { isFacingRight } from '../../common/entityUtils';
import { bulletEntities } from '../../common/weapons/weaponCommon';
import { MapFirearmUsage, Point, WeaponDescription } from '../../common/interfaces';
import { attachDebugMethod, clamp, distance, distanceXY, pushUniq, removeItem } from '../../common/utils';
import { getEntityNameFromType } from '../../components/services/model';
import { getDestFromVelocity as updateEntityVelocity } from '../entityUtils';
import { getExpectedRegion, transferToRegion } from '../regionUtils';
import { BulletServerEntity, Controller, IClient, ServerEntity, ServerMap, ServerParty, ServerRegion } from '../serverInterfaces';
import { timingEnd, timingStart } from '../timing';
import { World } from '../world';

export interface LaserWeapon {
	client: IClient;
	weaponDef: WeaponDescription;
}

export class BulletController implements Controller {
	private readonly killDistance = 0.75;
	private readonly laserKillDistance = 0.75;
	// How many clients are allowed in region before optimization kicks in
	// setting this to lower value also reduces victim checking
	private readonly regionLimitOptimization = 3;
	private bullets: BulletServerEntity[] = [];
	private lasers: LaserWeapon[] = [];

	constructor(private world: World) {
		attachDebugMethod('BulletController', this);
	}
	initialize() {}
	update(delta: number) {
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
		// check lares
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

	addMovingBullet(bullet: ServerEntity, initialPos: Point, def: WeaponDescription, map: ServerMap, owner: ServerEntity, party?: ServerParty) {
		this.world.addEntity(bullet, map);
		if (DEVELOPMENT && !bulletEntities.has(bullet.type)) {
			throw new Error(`Entity "${getEntityNameFromType(bullet.type)}" is not bullet type`);
		}
		const bulletServerEntity: BulletServerEntity = bullet as BulletServerEntity;
		if (map.firearmUsage === MapFirearmUsage.PartyOnly) {
			bulletServerEntity.party = party;
		}
		bulletServerEntity.weaponDef = def;
		bulletServerEntity.map = map;
		bulletServerEntity.owner = owner;
		bulletServerEntity.initialPos = initialPos;

		this.updateBulletRegionChecker(bulletServerEntity);
		pushUniq(this.bullets, bullet);
	}
	addLasterBullet(client: IClient, weaponDef: WeaponDescription) {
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
	updateLaser(client: IClient, weapon: WeaponDescription) {
		const range = 2;
		const map = client.map;
		const pony = client.pony;
		const right  = isFacingRight(client.pony);
		const centerRegionIndex = this.getRegionIndex(pony.x, pony.y, map);
		const regionCenter = map.regions[centerRegionIndex];

		let region: ServerRegion | undefined;
		if (right) {
			if (regionCenter.x < map.regionsX - 1) {
				region = map.regions[centerRegionIndex + 1];
			}
		} else if (regionCenter.x > 0) {
			region = map.regions[centerRegionIndex - 1];
		}
		const checkRegions = [regionCenter, region];

		for (let i = 0; i < checkRegions.length; i++) {
			if (checkRegions[i]) {
				for (let j = 0; j < checkRegions[i]!.clientPonies.length; j++) {
					if (checkRegions[i]!.clientPonies[j].offline)
						continue;
					const actualRage = right ? range : -range;
					const dist = distanceXY(pony.x + actualRage, pony.y,
													checkRegions[i]!.clientPonies[j].pony.x, checkRegions[i]!.clientPonies[j].pony.y);
					if (dist < this.laserKillDistance) {
						const bulletDamage = weapon.specifications.damage;
						const randomDamage = random(bulletDamage * 0.75, bulletDamage || 1);
						const health = checkRegions[i]!.clientPonies[j].health.get();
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

		const targetRegion = getExpectedRegion(bullet, map);
		const regionChanged = currentRegion !== targetRegion;

		if (regionChanged) {
			transferToRegion(bullet, targetRegion, map);
			this.updateBulletRegionChecker(bullet);
		} else {
			//updateEntity(entity, regionChanged);
			//updateRegion(entity, map);
		}
		const len = bullet.regions.length;
		if (!(Math.random() < bullet.weaponDef.specifications.accuracy / 100)) {
			return false;
		}
		for (let i = 0; i < len; i++) {
			if (bullet.regions[i]) {
				const lenPonies = bullet.regions[i]!.clientPonies.length;

				// if are too many clients in region the for loop is going to shrink itself
				// for skipping some of clients checking
				const optimizationSkipping = Math.ceil(lenPonies / this.regionLimitOptimization) || 1;
				for (let j = random(0, optimizationSkipping - 1); j < lenPonies; j += optimizationSkipping) {
					if (bullet.regions[i]!.clientPonies[j].pony === bullet.owner)
						continue;
					if (bullet.party) {
						if (!bullet.regions[i]!.clientPonies[j].party) {
							continue;
						}
						if (bullet.regions[i]!.clientPonies[j].party!.id !== bullet.party.id) {
							continue;
						}
					}
					const dis = distance(bullet.regions[i]!.clientPonies[j].pony, bullet);
					if (dis < this.killDistance) {
						const bulletDistance = distance(bullet.initialPos, bullet);
						const distanceDamage = 1 - (bulletDistance / 20);
						const bulletDamage = Math.floor(bullet.weaponDef.specifications.damage * distanceDamage);
						if (bulletDamage) {
							const randomDamage = random(bulletDamage * 0.75, bulletDamage || 1);
							const health = bullet.regions[i]!.clientPonies[j].health.get();
							bullet.regions[i]!.clientPonies[j].health.set(Math.round(health - randomDamage));
						}
						return true;
					}
				}
			}
		}
		return false;
	}
	private updateBulletRegionChecker(bullet: BulletServerEntity) {
		bullet.regions = this.getCrossRegions(bullet.x, bullet.y, bullet.map, bullet.vx > 0);
	}
	private getRegionIndex(x: number, y: number, map: ServerMap) {
		const rx = clamp(Math.floor(x / REGION_SIZE), 0, map.regionsX - 1) | 0;
		const ry = clamp(Math.floor(y / REGION_SIZE), 0, map.regionsY - 1) | 0;
		return (rx + ((ry * map.regionsX) | 0)) | 0;
	}
	private getCrossRegions(x: number, y: number, map: ServerMap, right: boolean): (ServerRegion | undefined)[] {
		/*
			It might be impossible to detect distance of some of the victims being of the edge of a region
			in this case we are giving attritional 5 regions around the the region itself to increase search region

			:Map example
			_ _ _ _ _
			_ L O R _
			_ L X R _
			_ L O R _
			_ _ _ _ _

			_ Region that we don't care about it
			X Target region
			O Region that should always be checked
			L Region left
			R Region right
		*/
		const centerRegionIndex = this.getRegionIndex(x, y, map);
		const regionCenter = map.regions[centerRegionIndex];
		const regionTop = map.regions[centerRegionIndex - map.regionsX];
		const regionBottom = map.regions[centerRegionIndex + map.regionsX];
		let sideRegion1: ServerRegion | undefined = undefined;
		let sideRegion2: ServerRegion | undefined = undefined;
		let sideRegion3: ServerRegion | undefined = undefined;

		if (right) {
			if (regionCenter.x < map.regionsX - 1) {
				sideRegion1 = map.regions[centerRegionIndex + 1 - map.regionsX];
				sideRegion2 = map.regions[centerRegionIndex + 1];
				sideRegion3 = map.regions[centerRegionIndex + 1 + map.regionsX];
			}
		} else {
			if (regionCenter.x > 0) {
				sideRegion1 = map.regions[centerRegionIndex - 1 - map.regionsX];
				sideRegion2 = map.regions[centerRegionIndex - 1];
				sideRegion3 = map.regions[centerRegionIndex - 1 + map.regionsX];
			}
		}
		return [regionTop, regionCenter, regionBottom, sideRegion1, sideRegion2, sideRegion3];
	}
}
