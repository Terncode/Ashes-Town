import { HOUR, SECOND } from '../../common/constants';
import { InventoryObject } from '../../common/interfaces/interfaces';
import { isErrorAlike } from '../../common/utils';
import { updateAccount } from '../db';
import { createReporter } from '../reporter';
import { IClient, IClientService, TokenData } from '../serverInterfaces';
import { World } from '../world';
import { emptyInventory, getInventorySlotsCount } from '../../common/inventory';
import { debounce } from 'lodash';

interface InventoryEntry {
	inventory: InventoryObject;
	clients: Set<IClient>;
	changed: boolean;
	saving?: Promise<void>;
	debounceSave: ReturnType<typeof debounce>;
}

interface SavedInventory {
	inventory: InventoryObject;
	savedAt: number;
}

export class InventoriesService implements IClientService {
	private readonly saveTime = SECOND * 5;
	private readonly rememberTime = HOUR;
	private updateAccount = updateAccount;
	private entries = new Map<string, InventoryEntry>();
	private savedInventories = new Map<string, SavedInventory>();

	constructor(private world: () => World) {

	}
	public static emptyInventoryObject(client?: IClient): InventoryObject {
		return emptyInventory(getInventorySlotsCount(client ? client.supporter : undefined));
	}
	clientConnected(client: IClient) {
		const { accountId } = client;
		const entry = this.entries.get(accountId) || this.createEntry(accountId, this.getInitialInventory(client));
		entry.clients.add(client);
	}
	async clientDisconnected(client: IClient) {
		const entry = this.entries.get(client.accountId);
		if (!entry) {
			return;
		}
		client.account.inventory = entry.inventory;
		if (client.offline) {
			entry.clients.delete(client);
		}
		entry.changed = true;
		await this.save(client.accountId, entry);
	}
	storeInventoryClient(client: IClient, inventory: InventoryObject) {
		if (!this.entries.has(client.accountId)) {
			client.reporter.error(new Error('Unable to store inventory of disconnected client'));
			return false;
		}
		return this.storeInventory(client.accountId, inventory);
	}
	storeInventory(accountId: string, inventory: InventoryObject): boolean {
		const entry = this.entries.get(accountId) || this.createEntry(accountId, inventory);
		entry.inventory = inventory;
		entry.changed = true;
		entry.debounceSave();
		return true;
	}
	getClientInventory(client: IClient) {
		const entry = this.entries.get(client.accountId);
		return entry ? entry.inventory : client.account.inventory || InventoriesService.emptyInventoryObject(client);
	}
	getAccountInventory(accountId: string): InventoryObject {
		const entry = this.entries.get(accountId);
		if (entry) {
			return entry.inventory;
		}
		throw new Error('Unable to obtain client inventory');
	}
	private createEntry(accountId: string, inventory: InventoryObject) {
		const entry: InventoryEntry = {
			inventory,
			clients: new Set(),
			changed: false,
			debounceSave: debounce(() => this.save(accountId, entry), this.saveTime),
		};
		this.entries.set(accountId, entry);
		return entry;
	}
	private getInitialInventory(client: IClient) {
		const { loadedAt = 0 } = (client.tokenData || {}) as Partial<TokenData>;
		const saved = this.savedInventories.get(client.accountId);
		this.savedInventories.delete(client.accountId);
		if (saved && saved.savedAt >= loadedAt) {
			return saved.inventory;
		}
		return client.account.inventory || InventoriesService.emptyInventoryObject(client);
	}
	private save(accountId: string, entry: InventoryEntry) {
		entry.debounceSave.cancel();
		if (!entry.saving) {
			entry.saving = Promise.resolve().then(() => this.saveChanges(accountId, entry));
		}
		return entry.saving;
	}
	private async saveChanges(accountId: string, entry: InventoryEntry) {
		while (entry.changed) {
			entry.changed = false;
			try {
				await this.updateAccount(accountId, { inventory: entry.inventory });
			} catch (e) {
				const error = isErrorAlike(e) ? e as Error : new Error(JSON.stringify(e));
				createReporter(this.world().server, accountId).error(error, 'Unable to save inventory');
				entry.changed = true;
				entry.debounceSave();
				break;
			}
		}
		entry.saving = undefined;
		if (!entry.changed && !entry.clients.size) {
			this.entries.delete(accountId);
			this.rememberSaved(accountId, entry.inventory);
		}
	}
	private rememberSaved(accountId: string, inventory: InventoryObject) {
		const now = Date.now();
		for (const [id, { savedAt }] of this.savedInventories) {
			if (now - savedAt > this.rememberTime) {
				this.savedInventories.delete(id);
			}
		}
		this.savedInventories.set(accountId, { inventory, savedAt: now });
	}
}
