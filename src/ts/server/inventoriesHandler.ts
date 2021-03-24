import { INVENTORY_SIZE, SECOND } from '../common/constants';
import { InventoryObject } from '../common/interfaces';
import { /* cloneDeep, */ repeat } from '../common/utils';
import { updateAccount } from './db';
import { createReporter } from './reporter';
import { IClient } from './serverInterfaces';
import { World } from './world';
import { debounce } from 'lodash';

/*
	It is not possible to modify database every second as the Mongo
	will throw error that it cannot save document parallel. This object is safely storing items with delay
*/
interface Cancelable {
	cancel(): void;
	flush(): void;
}
interface InventoryUpdate {
	inventory: InventoryObject;
	saving: boolean;
	using: boolean;
	debounceSave: (() => Promise<void>) & Cancelable;
}

interface InventoryMap {
	[key: string]: InventoryUpdate;
}

export class InventoriesHandler {
	private readonly saveTime = SECOND * 2;
	private updateAccount = updateAccount;
	private inventoryMap: InventoryMap = {};

	constructor(private world: World) {
		if (DEVELOPMENT) {
			(global as any).inventoryDBHandler = this;
		}
	}
	public static emptyInventoryObject(): InventoryObject {
		const items = repeat(INVENTORY_SIZE, null);
		return {
			items,
		};
	}
	async clientJoin(client: IClient) {
		if (this.inventoryMap[client.accountId])
			return;
		const inventory = client.account.inventory ? client.account.inventory : InventoriesHandler.emptyInventoryObject();
		this.inventoryMap[client.accountId] = {
			inventory,
			saving: false,
			using: false,
			debounceSave: debounce(() => this.storeInventoryDebounce(client.accountId), this.saveTime)
		};
		return this.getClientInventory(client);
	}
	clientLeave(client: IClient) {
		return this.forceSaveInventoryByAccountId(client.accountId);
	}
	storeInventoryClient(client: IClient, inventory: InventoryObject) {
		return this.storeInventory(client.accountId, inventory);
	}
	storeInventory(accountId: string, inventory: InventoryObject): boolean {
		const existingInventory = this.inventoryMap[accountId];
		if (existingInventory) {
			if (existingInventory.saving)
				return false;

			existingInventory.inventory = inventory;
			existingInventory.using = true;
			existingInventory.debounceSave();
		} else {
			this.inventoryMap[accountId] = {
				inventory,
				saving: false,
				using: false,
				debounceSave: debounce(() => this.storeInventoryDebounce(accountId), this.saveTime),
			};
			createReporter(this.world.server, accountId).error(new Error('Client ref does not exist'));
		}
		return true;
	}
	private async forceSaveInventoryByAccountId(accountId: string): Promise<boolean> {
		const obj = this.inventoryMap[accountId];
		if (obj) {
			if (obj.saving) {
				return false;
			}
			obj.saving = true;
			obj.using = false;
			obj.debounceSave.cancel();
			try {
				await this.updateAccount(accountId, { inventory: obj.inventory});
			} catch (error) {
				createReporter(this.world.server, accountId).error(error, 'Unable to save inventory');
				setTimeout(() => {
					this.forceSaveInventoryByAccountId(accountId);
				}, SECOND * 10);
			}
			obj.saving = false;
			if (!obj.using) {
				delete this.inventoryMap[accountId];
			}
			return true;
		}
		return false;
	}
	getClientInventory(client: IClient) {
		return this.getAccountInventory(client.accountId);
	}
	getAccountInventory(accountId: string): InventoryObject {
		const existingInventory = this.inventoryMap[accountId];
		if (existingInventory) {
			existingInventory.using = true;

			//return cloneDeep(existingInventory.inventory); // slower and safer but create not very good for gc
			return existingInventory.inventory; // faster but can be risky if database cannot catch up
		}
		createReporter(this.world.server, accountId).error(new Error('Unable to obtain client inventory'));
		return InventoriesHandler.emptyInventoryObject();
	}
	async storeAll() {
		const keys = Object.keys(this.inventoryMap);
		for (let i = 0; i < keys.length; i++) {
			try {
				await this.updateAccount(keys[i], { inventory: this.inventoryMap[i].inventory});
				delete this.inventoryMap[keys[i]];
			} catch (error) {
				createReporter(this.world.server, keys[i]).error(new Error('Unable to save inventory'));
			}
		}
	}
	async storeInventoryDebounce(accountId: string) {
		if (!this.inventoryMap[accountId])
			return;

		const obj = this.inventoryMap[accountId]!;

		try {
			await this.updateAccount(accountId, { inventory: obj.inventory});
		} catch (error) {
			createReporter(this.world.server, accountId).error(error, 'Unable to save inventory');
			obj.debounceSave();
		}
	}
}
