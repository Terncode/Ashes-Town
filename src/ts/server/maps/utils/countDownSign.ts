import { EntityUpdateBase, IClient, ServerEntity, ServerMap } from '../../serverInterfaces';
import { World } from '../../world';
import * as entities from '../../../common/entities';
import { UpdateController } from '../../controllers';
import { getMapController, getOrCreateMapController } from './mapUtils';
import { pushUpdateEntityToClient, setEntityName } from '../../entityUtils';
import { CreateEntityMethod, TradeType, UpdateFlags } from '../../../common/interfaces';
import { clamp } from '../../../common/utils';
import { hasRole } from '../../../common/accountUtils';
import { createTrade, openClientTrade, removeTrader, TraderMethods } from '../../trade';
import { saySystem } from '../../chat';
import { INTERACTION_CLOSE } from '../../../common/encoders/interactableEncoder';
import { last } from 'lodash';
import { teleportTo } from '../../playerUtils';

export interface SignMethods {
    onTrigger: (_self: CountDownSign, _delta: number, _now: number) => void;
    onUpdate: (_self: CountDownSign, _delta: number, _now: number) => void;
}

export class CountDownSign implements SignMethods {
    private readonly SECOND = 1;
    private readonly MINUTE = this.SECOND * 60;
    private readonly HOUR = this.MINUTE * 60;
    private readonly DAY = this.HOUR * 24;

    private textVisible = true;
    private signUpdateObj: EntityUpdateBase;
    private signText = '';
    private currentTime = 0;
    private paused = false;
    entity: ServerEntity;
	private ui: TraderMethods;
	private tradeIds = new Map<number, (client: IClient) => void>()

	constructor(private x: number, private y: number, private seconds: number, private map: ServerMap, private world: World, signEntity = entities.sign) {
		this.ui = createTrade(x, y, map);
		const setCountDown = (setNewTime: number) => {
			this.setText('Manually override');
			this.currentTime = clamp(setNewTime, 60, this.DAY * 30);
		};
		this.createUIAdmin('+ 1 minute', () => setCountDown(this.currentTime + 60));
		this.createUIAdmin('- 1 minute', () => setCountDown(this.currentTime - 60));
		this.createUIAdmin('+ 30 minutes', () => setCountDown(this.currentTime + (60 * 30)));
		this.createUIAdmin('- 30 minute', () => setCountDown(this.currentTime - (60 * 30)));
		this.createUIAdmin('+ 1 hour', () => setCountDown(this.currentTime + (60 * 60)));
		this.createUIAdmin('- 1 hour', () => setCountDown(this.currentTime - (60 * 60)));
		this.createUIAdmin('Trigger', (client) => {
			this.currentTime = 0;
			this.paused = true;
			this.setText('Manually triggered');
			teleportTo(client, this.x + 10, this.y);
			this.onTrigger(this, 0, Date.now());
		});
		this.ui.trader.message = 'Coutdown sign';
		this.ui.trader.onTrade = (event) => {
			event.preventDefault();
			if (hasRole(event.client.account, 'superadmin')) {
				const fn = this.tradeIds.get(event.trade.id);
				if (fn) {
					fn(event.client);
					event.client.interactableInterface(INTERACTION_CLOSE);
				} else {
					saySystem(event.client, 'Invalid option');
				}

			} else {
				event.client.reporter.danger('Attempted to configure cooldown sign!');
			}
		};
		this.currentTime = seconds;
    	this.textVisible = true;
    	this.entity = signEntity(x, y);
    	this.correctOptions();
    	world.addEntity(this.entity, map);
    	const controller = getOrCreateMapController(map.controllers, UpdateController);
    	controller.addEntity(this.entity);
    	this.entity.serverUpdate = (delta, now) => this.serverUpdate(delta, now);

    	this.signUpdateObj = {
    		entity: this.entity,
    		flags: UpdateFlags.Name
    	};
	}

	private createUIAdmin(name: string,  fn: (client: IClient) => void) {
		let lastId = last(Array.from(this.tradeIds).map(e => e[0])) || 0;
		lastId++;
		this.ui.trader.trades.push({ type: TradeType.Custom, buyPrice: 1, sellPrice: 0, id: lastId, name: name});
		this.tradeIds.set(lastId, fn);
	}

	private correctOptions() {
    	if (!this.entity.options) {
    		this.entity.options = {
    			nameVisible: this.textVisible,
    		};
    	} else {
    		this.entity.options.nameVisible = this.textVisible;
    	}
		this.entity.interact = (_, client) => {
			if (hasRole(client.account, 'superadmin') && client.pony.options?.hold === entities.screwdriver.type) {
				openClientTrade(client, this.ui.trader);
			}
		};
	}

	destroy() {
    	this.world.removeEntity(this.entity, this.map);
    	const updateCtrl = getMapController(this.map.controllers, UpdateController);
    	if (updateCtrl) {
    		updateCtrl.removeEntity(this.entity);
    	}
		removeTrader(this.ui.trader);
	}

	setText(text: string) {
    	if (text !== this.signText) {
    		setEntityName(this.entity, text);

    		if (this.entity.region) {
    			for (let i = 0; i < this.entity.region.clients.length; i++) {
    				pushUpdateEntityToClient(this.entity.region.clients[i], this.signUpdateObj);
    			}
    		}
    		this.signText = text;
    	}
	}

	reset() {
    	this.currentTime = this.seconds;
    	this.paused = false;
		this.textVisibility(true);
	}

	setTime(newTime: number){
    	this.currentTime = newTime;
    	this.paused = false;
	}

	textVisibility(state: boolean) {
    	if (this.textVisible === state)
    		return;
    	this.textVisible = state;
    	this.correctOptions();
		if (this.entity.region) {
    		const update: EntityUpdateBase = {
    			entity: this.entity,
    			options: this.entity.options,
    			flags: UpdateFlags.Options
    		};
    		for (let i = 0; i < this.entity.region.clients.length; i++) {
    			pushUpdateEntityToClient(this.entity.region.clients[i], update);
    		}
    	}
	}

	changeSignEntity(entity: CreateEntityMethod) {
    	if (this.entity.type === entity.type)
    		return;

    	this.world.removeEntity(this.entity, this.map);
    	const updateController = getOrCreateMapController(this.map.controllers, UpdateController);
    	updateController.removeEntity(this.entity);

    	this.world.removeEntity(this.entity, this.map);
    	this.entity = entity(this.x, this.y);
    	this.entity.serverUpdate = (delta, now) => this.serverUpdate(delta, now);
    	updateController.addEntity(this.entity);
    	this.correctOptions();
    	this.signUpdateObj = {
    		entity: this.entity,
    		flags: UpdateFlags.Name
    	};
    	this.world.addEntity(this.entity, this.map);
	}

	private serverUpdate(delta: number, now: number) {
    	this.onUpdate(this, delta, now);
    	if (this.paused)
    		return;

    	this.currentTime -= delta;
    	if (this.currentTime < 0) {
    		this.paused = true;
    		this.onTrigger(this, delta, now);
    	} else {
    		this.setText(this.formatSeconds(Math.floor(clamp(this.currentTime, 0, Number.MAX_SAFE_INTEGER))));
    	}
	}


	private formatSeconds(second: number) {
    	second = Math.ceil(second);

    	const s = Math.ceil(second) % 60;
    	const d = (Math.ceil(second / this.DAY) - 1) % 60;
    	const m = (Math.ceil(second / this.MINUTE) - 1) % 60;
    	const h = (Math.ceil(second / this.HOUR) - 1) % 24;
    	const days = `${d} day${second > 1 ? 's' : ''}`;
    	const hours = `${h} hour${second > 1 ? 's' : ''}`;
    	const minutes = `${m} minute${second > 1 ? 's' : ''}`;
    	const seconds = `${s} second${second > 1 ? 's' : ''}`;
    	if (second > this.DAY) {
    		return days;
    	}
    	if (second > this.HOUR) {
    		return `${hours} ${minutes} ${seconds}`;
    	}
    	if (second > this.MINUTE) {
    		return `${minutes} ${seconds}`;
    	}
    	return seconds;
	}

    onTrigger = (_self: CountDownSign, _delta: number, _now: number) => {};
    onUpdate = (_self: CountDownSign, _delta: number, _now: number) => {};
}
