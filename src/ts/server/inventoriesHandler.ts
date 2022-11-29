import { SECOND } from '../common/constants';
import { InventoryObject } from '../common/interfaces';
import { /* cloneDeep, */ attachDebugMethod, isErrorAlike, repeat } from '../common/utils';
import { updateAccount } from './db';
import { createReporter } from './reporter';
import { IClient } from './serverInterfaces';
import { World } from './world';
import { getInventorySlotsCount } from '../common/inventory';
import { debounce } from 'lodash';

/*
	It is not possible to modify database every second as the Mongo
	will throw error that it cannot save document parallel. This object is safely storing items with delay
*/
interface Cancelable {
	cancel(): void;
	flush(): void;
}
// Typescript doesn't want to include lodash type for this function
type DebounceFunction = (() => Promise<void>) & Cancelable;

interface InventoryUpdate {
	inventory: InventoryObject;
	forceSave: boolean;
	autoSave: boolean;
	using: boolean;
	debounceSave: DebounceFunction;
}

interface InventoryMap {
	[key: string]: InventoryUpdate;
}

export class InventoriesHandler {
	private readonly saveTime = SECOND * 5;
	private updateAccount = updateAccount;
	private inventoryMap: InventoryMap = {};

	constructor(private world: World) {
		attachDebugMethod('InventoriesHandler', this);
	}
	public static emptyInventoryObject(client?: IClient): InventoryObject {
		const items = repeat(getInventorySlotsCount(client ? client.supporterData : undefined), null);
		return {
			items,
		};
	}
	async clientJoin(client: IClient) {
		if (this.inventoryMap[client.accountId])
			return;
		const inventory = client.account.inventory ? client.account.inventory : InventoriesHandler.emptyInventoryObject(client);

		this.inventoryMap[client.accountId] = {
			inventory,
			forceSave: false,
			using: false,
			autoSave: false,
			debounceSave: debounce(() => this.storeInventoryDebounce(client.accountId), this.saveTime) as DebounceFunction
		};
		return this.getClientInventory(client);
	}
	clientLeave(client: IClient) {
		if (this.inventoryMap[client.accountId]) {
			client.account.inventory = this.inventoryMap[client.accountId].inventory;
		}
		return this.forceSaveInventoryByAccountId(client.accountId);
	}
	storeInventoryClient(client: IClient, inventory: InventoryObject) {
		return this.storeInventory(client.accountId, inventory);
	}
	storeInventory(accountId: string, inventory: InventoryObject): boolean {
		const existingInventory = this.inventoryMap[accountId];
		if (existingInventory) {
			if (existingInventory.forceSave)
				return false;

			existingInventory.inventory = inventory;
			existingInventory.using = true;
			existingInventory.debounceSave();
		} else {
			this.inventoryMap[accountId] = {
				inventory,
				forceSave: false,
				using: false,
				autoSave: false,
				debounceSave: debounce(() => this.storeInventoryDebounce(accountId), this.saveTime) as DebounceFunction,
			};
			createReporter(this.world.server, accountId).error(new Error('Client ref does not exist'));
		}
		return true;
	}
	private async forceSaveInventoryByAccountId(accountId: string): Promise<boolean> {
		const obj = this.inventoryMap[accountId];
		if (obj) {
			if (obj.forceSave) {
				return false;
			}
			obj.forceSave = true;
			obj.using = false;
			obj.debounceSave.cancel();
			if (obj.autoSave) {
				return false;
			}

			try {
				await this.updateAccount(accountId, { inventory: obj.inventory});
			} catch (error) {
				if (isErrorAlike(error)) {
					createReporter(this.world.server, accountId).error(error as Error, 'Unable to save inventory');
				} else {
					createReporter(this.world.server, accountId).error(new Error(JSON.stringify(error)), 'Unable to save inventory');
				}
				setTimeout(() => {
					this.forceSaveInventoryByAccountId(accountId);
				}, SECOND * 10);
			}
			obj.forceSave = false;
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
		return InventoriesHandler.emptyInventoryObject({ supporterData: undefined} as IClient);
	}
	async storeInventoryDebounce(accountId: string) {
		if (!this.inventoryMap[accountId])
			return;

		const obj = this.inventoryMap[accountId]!;

		try {
			obj.autoSave = true;
			await this.updateAccount(accountId, { inventory: obj.inventory});
			obj.autoSave = false;
			if (obj.forceSave && !obj.using) {
				delete this.inventoryMap[accountId];
				return;
			}
		} catch (error) {
			if (isErrorAlike(error)) {
				createReporter(this.world.server, accountId).error(error as Error, 'Unable to save inventory');
			} else {
				createReporter(this.world.server, accountId).error(new Error(JSON.stringify(error)), 'Unable to save inventory');
			}
			obj.debounceSave();
		}
	}
}
