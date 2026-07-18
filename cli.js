require('./src/scripts/server/boot');
global.DEVELOPMENT = false;
const mongoose = require('mongoose');
const fs = require('fs');
const _ = require('lodash');
const { decompressPony } = require('./src/scripts/common/compressPony');
const ponyInfo = require('./src/scripts/common/ponyInfo');
const db = require('./src/scripts/server/db');
const { get } = require('lodash');
const config = require('./src/scripts/server/config').config;

const argv = require('yargs')(process.argv.slice(2))
	.option('addrole', { type: 'array' })
	.option('removerole', { type: 'array' })
	.option('removeheld', { type: 'array'}).argv;

mongoose.connect(config.db, {
	//reconnectTries: Number.MAX_VALUE,
	//useNewUrlParser: true,
	//useCreateIndex: true,
	//useFindAndModify: false,
});

function iterate(query, onData, onEnd = () => process.exit()) {
	query.cursor().on('data', onData).on('end', onEnd);
}

function generatePonyStats() {
	const sets = {};
	const fields = {};
	const defaultPony = ponyInfo.createDefaultPony();
	const ignore = [
		'cm', 'eyeshadowColor', 'eyeWhites', 'eyeColorRight', 'eyeColorLeft', 'coatFill', 'coatOutline',
		'frecklesColor',
	];
	const keys = Object.keys(defaultPony).filter(key => !_.includes(ignore, key));
	const setFields = keys.filter(key => typeof defaultPony[key] === 'object' && 'type' in defaultPony[key]);
	const otherFields = keys.filter(key => typeof defaultPony[key] !== 'object' || !('type' in defaultPony[key]));
	let done = 0;

	setFields.forEach(key => sets[key] = new Map());
	otherFields.forEach(key => fields[key] = new Map());

	iterate(db.Character.find({}, '_id name info'), doc => {
		try {
			const pony = decompressPony(doc.info);

			for (const key of setFields) {
				const stats = sets[key];
				const { type = 0, pattern = 0 } = pony[key] || {};
				const row = stats.get(type) || new Map();
				stats.set(type, row);
				row.set(pattern, 1 + (row.get(pattern) || 0));
			}

			for (const key of otherFields) {
				const stats = fields[key];
				const value = pony[key];
				stats.set(value, 1 + (stats.get(value) || 0));
			}

			if ((++done % 10000) === 0) {
				console.log('done', done);
			}
		} catch (e) {
			console.log(e);
			console.log('id: ', doc._id);
			console.log('info: ', doc._info);
		}
	}, () => {
		const setsData = _.flatten(Object.keys(sets)
			.sort()
			.map(key => {
				const patterns = _.range(0, 1 + _.max(entries(sets[key]).map(e => _.max(entries(e[1]).map(x => x[0])))));

				return [
					[],
					[key],
					['', '', 'pattern'],
					['', '', ...patterns],
					...entries(sets[key])
						.sort(([a], [b]) => a - b)
						.map(([key, value], i) => [i === 0 ? 'type' : '', key, ...patterns.map(pat => value.get(pat) || 0)]),
				];
			}));

		const fieldsData = _.flatten(Object.keys(fields)
			.sort()
			.map(key => [
				[],
				[key],
				...entries(fields[key]).sort(([a], [b]) => a - b).map(([key, value]) => ['', key, value]),
			]));

		fs.writeFileSync('stats.csv', `${toCsv(setsData)}\n\n${toCsv(fieldsData)}`, 'utf8');
		console.log('done');
		process.exit();
	});

	function entries(map) {
		return Array.from(map.entries());
	}

	function toCsv(data) {
		return data.map(x => x.map(v => v === undefined ? 'undefined' : v).join(';')).join('\n');
	}
}

async function fixCharacterStates() {
	const config = require('./config.json');

	const total = await db.Character.countDocuments({ state: { $exists: true } }).exec();
	let migrated = 0;
	let updating = 0;
	let done = false;

	console.log('started', total);

	iterate(db.Character.find({ state: { $exists: true } }, '_id name state'), doc => {
		const before = doc.state;
		const after = {};

		for (const { id, name } of config.servers) {
			const state = _.clone(before[name]);

			if (state) {
				if (!state.hold) {
					delete state.hold;
				}

				if (!state.map) {
					delete state.map;
				}

				const flags = (state.right ? 1 : 0) | (state.extra ? 2 : 0);
				delete state.right;
				delete state.extra;

				if (flags) {
					state.flags = flags;
				}

				after[id] = state;
			}

			if (before[id]) {
				after[id] = _.clone(before[id]);
			}
		}

		updating++;
		db.Character.updateOne({ _id: doc._id }, { state: after }).exec().then(() => undefined, e => e).then(e => {
			migrated++;
			updating--;

			if (e) {
				console.error(e);
			}

			if ((migrated % 10000) === 0) {
				console.log('migrated', migrated, 'of', total);
			}

			if (done && updating === 0) {
				console.log('ALL DONE');
			}
		});
	}, () => {
		done = true;
		console.log('done iterating');
	});
}

async function updateCharacterPositions() {
	const servers = ['main', 'safe', 'safe-ru'];
	const total = await db.Character.countDocuments({ state: { $exists: true } }).exec();
	let done = 0;

	console.log('updating', total);

	iterate(db.Character.find({ state: { $exists: true } }, '_id name state'), doc => {
		const state = doc.state;

		if (state) {
			let changed = false;

			for (const server of servers) {
				if (state[server]) {
					state[server].x += 40;
					state[server].y += 40;
					changed = true;
				}
			}

			if (changed) {
				db.Character.updateOne({ _id: doc._id }, { state }).exec().catch(e => console.error(e)).then(() => {
					done++;

					if ((done % 10000) === 0) {
						console.log(`done ${done} / ${total}`);
					}
				});
			} else {
				done++;

				if ((done % 10000) === 0) {
					console.log(`done ${done} / ${total}`);
				}
			}
		}
	}, () => console.log('done'));
}

async function createPerfTestAccounts() {
	const ponies = await db.Character.find({ account: '57ae2336a67f4dc52e123ed1' }).exec();

	for (let i = 0; i < 1000; i++) {
		const account = await db.Account.create({ name: `perf-${i}` });
		const char = ponies[i % ponies.length];
		await db.Character.create({ account: account._id, name: `perf-${i}`, info: char.info });
	}

	process.exit();
}

function settingsStats() {
	let filterSwearWords = [0, 0];
	let filterCyrillic = [0, 0];
	let ignorePartyInvites = [0, 0];
	let ignorePublicChat = [0, 0];
	let seeThroughObjects = [0, 0];
	let chatlogOpacity = _.times(100, () => 0);
	let chatlogRange = _.times(13, () => 0);
	let filterWords = [];

	iterate(db.Account.find({}, 'settings'), doc => {
		if (doc.settings) {
			filterSwearWords[doc.settings.filterSwearWords | 0]++;
			filterCyrillic[doc.settings.filterCyrillic | 0]++;
			ignorePartyInvites[doc.settings.ignorePartyInvites | 0]++;
			ignorePublicChat[doc.settings.ignorePublicChat | 0]++;
			seeThroughObjects[doc.settings.seeThroughObjects | 0]++;
			chatlogOpacity[doc.settings.chatlogOpacity | 0]++;
			chatlogRange[doc.settings.chatlogRange | 0]++;
			doc.settings.filterWords && filterWords.push(doc.settings.filterWords);
		}
	}, () => {
		const pad = 20;
		filterWords.forEach(x => console.log(JSON.stringify(x)));
		console.log('---------------------------------------------');
		console.log(`${_.padStart(`filterSwearWords`, pad)}: ${filterSwearWords.join(', ')}`);
		console.log(`${_.padStart(`filterCyrillic`, pad)}: ${filterCyrillic.join(', ')}`);
		console.log(`${_.padStart(`ignorePartyInvites`, pad)}: ${ignorePartyInvites.join(', ')}`);
		console.log(`${_.padStart(`ignorePublicChat`, pad)}: ${ignorePublicChat.join(', ')}`);
		console.log(`${_.padStart(`seeThroughObjects`, pad)}: ${seeThroughObjects.join(', ')}`);
		console.log(`${_.padStart(`chatlogRange`, pad)}: ${chatlogRange.join(', ')}`);
		console.log(`${_.padStart(`chatlogOpacity`, pad)}: ${chatlogOpacity.join(', ')}`);
		console.log('done');
		process.exit();
	});
}

async function clearOrphanedIgnores() {
	const ids = new Set();
	const updates = [];
	let removed = 0;

	iterate(db.Account.find({}, '_id').lean(), doc => ids.add(doc._id.toString()), () => {
		iterate(db.Account.find({ ignores: { $exists: true, $not: { $size: 0 } } }, '_id ignores').lean(), doc => {
			const remove = [];

			if (doc.ignores) {
				for (const ignore of doc.ignores) {
					if (!ids.has(ignore) || doc._id.toString() === ignore) {
						remove.push(ignore);
					}
				}
			}

			if (remove.length) {
				removed += remove.length;
				updates.push(db.Account.updateOne({ _id: doc._id }, { $pull: { ignores: { $in: remove } } }).exec()
					.then(() => console.log('removed'), err => console.error(err)));
			}
		}, async () => {
			await Promise.all(updates);
			console.log('done, removed: ', removed);
			process.exit();
		});
	});
}

async function toggleRole(give, id, roles) {
	if (typeof id === 'string' && id.length === 24 && ['superadmin', 'admin', 'mod', 'dev', 'devRU', 'op', 'qa', 'eventee'].indexOf(roles) !== -1) {
		if (give) {
			await db.Account.updateOne({ _id: id }, { $addToSet: { roles } }).exec();
		} else {
			await db.Account.updateOne({ _id: id }, { $pull: { roles } }).exec();
		}
		console.log('done');
	} else {
		console.log('error: usage: node cli.js --addrole <account_id> <role_name>');
		console.log('  roles: superadmin, admin, mod, dev, devru, op, qa, eventee');
	}

	process.exit();
}

function invPrices() {
	const invItems = require('./src/scripts/common/inventory');

	// [inventory item, price(in case it cannot convert to inventory)]
	const prices = {
		evergrain: [invItems.invEvergrain, 10],
		mintals:   [undefined, 1],
		whiskey:   [invItems.invWhiskey, 6],
		vodka:     [invItems.invVodka, 6],
		water:     [invItems.invWater, 3],
		beer1:     [invItems.invBeer, 2],
		beer2:     [invItems.invBeer2, 2],
		confetti:  [undefined, 0],
		gifts:     [undefined, 3],
	};
	return prices;
}

async function convertInv() {
	console.log(`Running convert inventory script...`);
	const invUtils = require('./src/scripts/server/inventoryServerUtils');
	const invHandlers = require('./src/scripts/server/InventoriesHandler');

	// [inventory item, price(in case it cannot convert to inventory)]
	const prices = invPrices();
	const keys = Object.keys(prices);

	let updating = 0;
	let totalUpdates = 0;
	let done = false;

	iterate(db.Account.find({ state: { $exists: true } }, '_id state'), async doc => {
		if (doc.state) {
			oldState = JSON.parse(JSON.stringify(doc.state));

			const addCaps = (number) => {
				if (!doc.state.caps) {
					doc.state.caps = 0;
				}
				doc.state.caps += number;
			};

			let userInventory = invHandlers.InventoriesHandler.emptyInventoryObject();
			for (let i = 0; i < keys.length; i++) {
				const key = keys[i];

				if (typeof doc.state[key] === 'string') {
					doc.state[key] = parseInt(doc.state[key], 10);
				}

				if (doc.state[key] && typeof doc.state[key] === 'number') {
					const price = prices[key][1];

					if (prices[key][0]) {
						let inventoryItemsToAdd = [];
						let counter = doc.state[key];
						const maxQuantity = prices[key][0].maxQuantity;
						while (counter > 0) {
							let value = 0;
							if (counter < maxQuantity) {
								value = counter;
								counter = 0;
							} else {
								value = maxQuantity;
								counter -= maxQuantity;
							}
							inventoryItemsToAdd.push(prices[key][0](value));
						}

						for (let j = 0; j < inventoryItemsToAdd.length; j++) {
							const selectedInvItem = inventoryItemsToAdd[j];

							while (selectedInvItem.quantity > 0) {
								const added = invUtils.addItemToInventory(selectedInvItem, userInventory);

								if (!added) {
									if (selectedInvItem.quantity > 0) {
										const addPrice = Math.round(price * selectedInvItem.quantity);
										selectedInvItem.quantity = 0;
										addCaps(addPrice);
									}
								}
							}
						}

					} else {
						addCaps(price * doc.state[key]);
					}
				}
				if (doc.state[key] !== undefined) {
					doc.state[key] = null;
					delete doc.state[key];
				}
			}
			const update = {inventory: userInventory, state: doc.state};

			updating++;
			totalUpdates++;
			try {
				await db.Account.updateOne({ _id: doc._id }, update).exec();
			} catch (error) {
				console.error(error || `Unable to update ${_id}`);
			} finally {
				updating--;
				if (done && updating === 0) {
					console.info(`Updated ${totalUpdates} accounts`);
					process.exit(0);
				}
			}
		}
	}, () => {
		console.log(`Done iterating...`);
		if (totalUpdates === 0) {
			console.log(`Nothing changed...`);
			process.exit();
		} else {
			done = true;
		}
	});
}

const capsDumpFile = 'capsDump.json';
function failedCapsUpdateScrapper() {
	console.log(`Scraping caps from accounts`);
	// no types in js file
	// { _id : caps++; }
	const capsData = {};

	let totalCaps = 0;

	const prices = invPrices();
	const keys = Object.keys(prices);

	iterate(db.Account.find({ state: { $exists: true } }, '_id state'), async doc => {
		if (doc.state) {
			oldState = JSON.parse(JSON.stringify(doc.state));

			const addCaps = (number) => {
				totalCaps += number;
				const id = doc._id;
				if (!capsData[id]) {
					capsData[id] = 0;
				}
				capsData[id] += number;
			};

			for (let i = 0; i < keys.length; i++) {
				const key = keys[i];


				if (typeof doc.state[key] === 'string') {
					doc.state[key] = parseInt(doc.state[key], 10);
				}

				if (doc.state[key] && typeof doc.state[key] === 'number') {
					const price = prices[key][1];

					if (!prices[key][0]) {
						const capsToAdd = price * doc.state[key];

						if (capsToAdd > 0) { // only add if caps is not 0 to make file as small as possible
							addCaps(capsToAdd);
						}
					}
				}
				if (doc.state[key] !== undefined) {
					doc.state[key] = null;
					delete doc.state[key];
				}
			}
		}
	}, () => {
		const fs = require('fs');
		fs.writeFileSync(capsDumpFile, JSON.stringify(capsData), 'utf-8');
		console.log(`Scraped accounts ${Object.keys(capsData).length}. Total caps ${totalCaps}`);
		process.exit();
	});
}


async function getTotalCaps() {
	console.log(`Querying caps`);
	let total = 0;

	iterate(db.Account.find({ state: { $exists: true } }, '_id state'), async doc => {
		if (doc.state) {
			const accountCaps = doc.state.caps;
			if (accountCaps) {
				total += accountCaps;
			}
		}
	}, () => {
		console.log(`Total caps collected across accounts ${total}`);
		process.exit();
	});
}


async function sueBank() {
	console.log(`Updating caps`);
	const object = require(`./${capsDumpFile}`);
	const keys = Object.keys(object);
	for (const id of keys) {
		const caps = object[id];

		try {
			const doc = await db.Account.findOne({ _id: id});
			if(!doc) {
				throw new Error(`Unable to find account ${id}`);
			}

			if (!doc.state) {
				doc.state = {};
			}

			if (!doc.state.caps) {
				doc.state.caps = 0;
			}
			doc.state.caps += caps;

			const update = { state: doc.state };

			await db.Account.updateOne({ _id: doc._id }, update).exec();

		} catch (error) {
			console.error(`An error occurred on account ${id} should add ${caps} Caps but failed`, error);
		}
	}

	fs.renameSync(capsDumpFile, `${capsDumpFile}.used`, 'utf-8');
	process.exit();
}


async function resetSupporters() {
	console.log(`Resetting supporters`);
	const promises = [];
	iterate(db.Account.find({ state: { $exists: true } }, '_id supporter'), async doc => {
		if (typeof doc.supporter === 'number') {
			promises.push(db.Account.updateOne({ _id: doc._id }, {$unset: {supporter:1}}).exec());
		}
	}, () => {
		console.log(`Updating ${promises.length} Accounts`);
		Promise.all(promises).then(() => {
			console.log('done');
			process.exit();
		});

	});
}

async function removeHeldItem(entityName, capsRefund) {
	if (!entityName) {
		console.error('Specify item!');
		process.exit(1);
	}
	const refundMoney = typeof capsRefund === 'number' ? capsRefund : undefined;

	const entities = require('./src/scripts/common/entities');
	const entity = entities.getEntityType(entityName);
	if (!entity) {
		console.error(`Entity "${entityName}" does not exist`);
		process.exit(1);
	}

	const total = await db.Character.countDocuments({ state: { $exists: true } }).exec();
	let migrated = 0;
	let updating = 0;
	let done = false;

	console.log('started', total);
	const capsToUpdate = {};

	const refoundAccounts = async () => {
		let totalAccountsUpdate = 0;
		let totalCaps = 0;
		const accountsIds = Object.keys(capsToUpdate);
		console.log(`Refunding ${accountsIds.length} accounts`);
		for (const id of accountsIds) {
			try {
				const dbAccount = await db.Account.findOne({ _id: id});
				if (!dbAccount) {
					throw new Error('Account does not exist!');
				}

				if (dbAccount && dbAccount.state && dbAccount.state.caps && typeof dbAccount.state.caps === 'number') {
					totalCaps += capsToUpdate[id];
					totalAccountsUpdate++;
					dbAccount.state.caps += capsToUpdate[id];
					await db.Account.updateOne({ _id: dbAccount._id }, {state: dbAccount.state}).exec();
				}
			} catch (error) {
				console.error(error);
			}
		}
		console.log(`Done refund ${totalCaps} caps to ${totalAccountsUpdate} accounts`);
		process.exit(0);
	};

	iterate(db.Character.find({ state: { $exists: true } }, '_id account name state'), doc => {
		const state = doc.state;
		const keys = Object.keys(state);
		const account = doc.account.toString();
		let shouldUpdate = false;

		for (const key of keys) {
			if (state[key] && state[key].hold === entityName) {
				delete state[key].hold;

				if (refundMoney) {
					if (!capsToUpdate[account]) {
						capsToUpdate[account] = 0;
					}
					capsToUpdate[account] += refundMoney;
				}
				shouldUpdate = true;
			}
		}
		updating++;
		if (!shouldUpdate) {
			migrated++;
			updating--;
			if ((migrated % 10000) === 0) {
				console.log('progress', migrated, 'of', total);
			}

			if (done && updating === 0) {
				if (!refundMoney)	{
					console.log('All done');
					process.exit(0);
				} else {
					refoundAccounts();
				}
			}
			return;
		}

		db.Character.updateOne({ _id: doc._id }, { state }).exec().then(() => undefined, e => e).then(e => {
			migrated++;
			updating--;

			if (e) {
				console.error(e);
			}

			if ((migrated % 10000) === 0) {
				console.log('progress', migrated, 'of', total);
			}

			if (done && updating === 0) {
				if (!refundMoney)	{
					console.log('All done');
					process.exit(0);
				} else {
					refoundAccounts();
				}
			}
		});
	}, () => {
		done = true;
		console.log('done iterating');
		if (updating === 0) {
			refoundAccounts();
		}
	});
}


function removeInvItem(itemId) {
	let removed = 0;
	let updating = 0;
	let done = false;
	console.log('Starting iteration');
	iterate(db.Account.find({}, '_id inventory'), async doc => {
		if (doc && doc.inventory && doc.inventory.items) {
			const inventory = doc.inventory;
			let updated = false;
			for (let i = 0; i < doc.inventory.items.length; i++) {
				if (doc.inventory.items[i] && doc.inventory.items[i].id === itemId) {
					removed += doc.inventory.items[i].quantity;
					doc.inventory.items[i] = undefined;
					updated = true;
				}
			}
			if (updated) {
				updating++;
				try {
					await db.Account.updateOne({ _id: doc._id }, { inventory }).exec();
					updating--;
					if (updating === 0 && done) {
						console.log(`Removed ${removed} ${itemId}`);
						process.exit();
					}
				} catch (error) {
					console.error(error || `Unable to update ${_id}`);
				}
			}
		}
	}, () => {
		console.log(`Done iterating...`);
		if (updating === 0) {
			console.log(`Nothing changed...`);
			process.exit();
		} else {
			done = true;
		}
	});
}

function correctItems() {
	const KEEP = 2;
	const itemId = 'wpn_melee_unique_krivbekhavi';
	const entityId = 'wpn_melee_unique_krivbekhavi';
	let updating = 0;
	let ccc = 0;
	let done = false;

	const map = new Map();
	let c = 0;
	iterate(db.Account.find({}, '_id inventory'), async doc => {
		c++;
		if(c % 10000 === 0) {
			console.log(`Scanned ${c} accounts`);
		}
		const inventory = doc.inventory;
		const _id = doc._id.toString();
		if (inventory) {
			let count = 0;
			for (let i = 0; i < inventory.items.length; i++) {
				if (inventory.items[i] && inventory.items[i].id === itemId) {
					count += inventory.items[i].quantity;
					if (count > KEEP) {
						inventory.items[i] = null;
					}
				}
			}
			if (count) {
				map.set(_id, count);
			}
			if (count > KEEP) {
				console.log(`Correcting inventory ${_id}`);
				updating++;
				try {
					await db.Account.updateOne({ _id }, { inventory }).exec();
					updating--;
					ccc++;
					if (updating === 0 && done) {
						console.log(`Corrected ${ccc}`);
						process.exit();
					}
				} catch (error) {
					console.error(error || `Unable to account update ${_id}`);
				}
			}
		}
	}, () => {
		let cc = 0;
		iterate(db.Character.find({}, '_id account state'), async doc => {
			cc++;
			if(cc % 10000 === 0) {
				console.log(`Scanned ${cc} characters`);
			}
			const chId = doc._id.toString();
			const account = doc.account;
			const state = doc.state;
			if (state) {
				let count = map.get(account.toString()) || 0;
				const servers = Object.keys(state);
				for (const server of servers) {
					if (state[server].hold === entityId) {
						count++;
						if (count > KEEP) {
							delete state[server].hold;
						}
					}
				}
				if (count > KEEP) {
					updating++;
					try {
						console.log(`Correcting character state ${account}`);
						await db.Character.updateOne({ _id: chId }, { state }).exec();
						updating--;
						ccc++;
						if (updating === 0 && done) {
							console.log(`Corrected ${ccc}`);
							process.exit();
						}
					} catch(error) {
						console.error(error || `Unable to update character ${chId}`);
					}
				}
			}
		}, () => {
			if (!updating) {
				console.log(`Corrected ${ccc}`);
				process.exit();
			}
			done = true;
		});
	});
}


function inspectItems() {
	const itemId = 'wpn_melee_unique_krivbekhavi';
	const entityId = 'wpn_melee_unique_krivbekhavi';

	const map = new Map();
	let c = 0;
	iterate(db.Account.find({}, '_id inventory'), async doc => {
		c++;
		if(c % 10000 === 0) {
			console.log(`Scanned ${c} accounts`);
		}
		const inventory = doc.inventory;
		const _id = doc._id.toString();
		if (inventory) {
			let count = 0;
			for (let i = 0; i < inventory.items.length; i++) {
				if (inventory.items[i] && inventory.items[i].id === itemId) {
					count += inventory.items[i].quantity;
				}
			}
			if (count) {
				map.set(_id, [count, 0]);
			}
		}
	}, () => {
		let cc = 0;
		iterate(db.Character.find({}, '_id account state'), async doc => {
			cc++;
			if(cc % 10000 === 0) {
				console.log(`Scanned ${cc} characters`);
			}
			const account = doc.account;
			const state = doc.state;
			if (state) {
				let count = 0;
				const servers = Object.keys(state);
				for (const server of servers) {
					if (state[server].hold === entityId) {
						count++;
					}
				}
				if (count) {
					const data = map.get(account.toString()) || [0];
					data[1] = count;
					map.set(account, data);
				}
			}
		}, () => {
			const fileName = 'items.txt';
			const sorted = Array.from(map)
				.sort((a,b) => a[1][0] + a[1][1] > b[1][0] + b[1][1] ? -1 : 1);

			let total = 0;

			for (const item of sorted) {
				total += item[1][0] + item[1][1];
			}
			const string = sorted.map(e => `[${e[0]}] ${e[1][0]} + ${e[1][1]} = ${e[1][0] + e[1][1]}`).join('\n');
			const output = [
				`Total ${itemId} + ${entityId} = ${total}`,
				string
			].join('\n');
			fs.writeFileSync(fileName, output, 'utf-8');
			process.exit(0);
		});
	});

}

async function renameInventoryItems(dictionary) {
	return new Promise(async r => {
		let i = 0;
		const updates = [];
		const total = await db.Account.countDocuments({}).exec();
		console.log(`Running inventory item updater on ${total} accounts.`);

		for (const [from, to] of dictionary) {
			console.log(`${from} -> ${to}`);
		}
		iterate(db.Account.find({}, '_id inventory'), async doc => {
			i++;
			if( i % 10000 === 0) {
				console.log(`[${Math.floor(i / total * 100)}%] Scanning inventories ${i}/${total}`);
			}
			// const clone = JSON.parse(JSON.stringify(doc.inventory || {}));
			let newInventory;
			if (doc.inventory) {
				const inventory = doc.inventory;
				for (let i = 0; i < inventory.items.length; i++) {
					const item = inventory.items[i];
					if (item) {
						for (const [from, to] of dictionary) {
							if (item.id === from) {
								item.id = to;
								newInventory = inventory;
							}
						}
					}
				}
			}

			if (newInventory) {
				const accId = doc._id.toString();
				const fn = async () => {
				 	await db.Account.updateOne({ _id: accId }, { inventory: newInventory }).exec();
				};
				updates.push(fn);
			}

		}, async () => {
			console.log('='.repeat(32));
			console.log('Iteration completed!');
			console.log(`Running inventory update on ${updates.length} accounts`);
			let len = updates.length;
			for (let i = 0; i < updates.length; i++) {
				if (i % 100 === 0 || i === 0) {
					console.log(`[${Math.floor(i / len * 100)}%]: Inventory update ${i}/${len}`);
				}
				try {
					await updates[i]();
				} catch (error) {
					console.error(error);
					await new Promise(r => setTimeout(r, 1000));
				}
			}
			console.log(`[100%]: Inventory update`);
			console.log(`Inventory update done`);
			r();
		});
	});
}

async function renameStateItems(dictionary) {
	return new Promise(async r => {
		let i = 0;
		const updates = [];
		const total = await db.Character.countDocuments({}).exec();
		console.log(`Running character hold state updater on ${total} characters.`);

		for (const [from, to] of dictionary) {
			console.log(`${from} -> ${to}`);
		}
		iterate(db.Character.find({}, '_id state'), async doc => {
			i++;
			if( i % 10000 === 0) {
				console.log(`[${Math.floor(i / total * 100)}%] Scanning states ${i}/${total}`);
			}
			//const clone = JSON.parse(JSON.stringify(doc.state || {}));
			let newState;
			if (doc.state) {
				const state = doc.state;
				const keys = Object.keys(state);
				if(keys.length) {
					for (const key of keys) {
						if(state[key] && state[key].hold) {
							for (const [from, to] of dictionary) {
								if (state[key].hold === from) {
									state[key].hold = to;
									newState = state;
								}
							}
						}
					}
				}
			}

			if (newState) {
				const chrId = doc._id.toString();
				const fn = async () => {
					await db.Character.updateOne({ _id: chrId }, { state: newState }).exec();
				};
				updates.push(fn);
			}

		}, async () => {
			console.log('='.repeat(32));
			console.log('Iteration completed!');
			console.log(`Running state update on ${updates.length} characters`);
			let len = updates.length;
			for (let i = 0; i < updates.length; i++) {
				if (i % 100 === 0 || i === 0) {
					console.log(`[${Math.floor(i / len * 100)}%]: State update ${i}/${len}`);
				}
				try {
					await updates[i]();
				} catch (error) {
					console.error(error);
					await new Promise(r => setTimeout(r, 1000));
				}
			}
			console.log(`[100%]: State update ${i}/${len}`);
			console.log(`State update done`);
			r();
		});
	});
}


async function renameStateAndInv() {
	const inventoryItemsRenameDictionary = [
		// old        new
		['gift', 'gift-toy'],
	];
	const heldItemRenameDictionary = [
		// old        new
		['gift-5', 'gift-2'],
		['gift-6', 'gift-3'],
	];

	await new Promise(r => setTimeout(r, 1000));
	console.log('='.repeat(32));
	await renameInventoryItems(inventoryItemsRenameDictionary);
	console.log('='.repeat(32));
	await renameStateItems(heldItemRenameDictionary);
	console.log('='.repeat(32));
	console.log('Cooling down...');
	setTimeout(() => {
		console.log('Done');
		process.exit(0);
	}, 1000 * 10);
}


function correctState() {
	const removeServer = [
		//'main',
		//'ru',
		//'es',
		//'event',
  		'test',
  		'dev',
  		'safe',
  		'ru_safe',
  		'saferu',
  		'mainru'
	];
	const removeHeld = [
		'fence-1',
		'confetti-1'
	];

	let i = 0;

	const updates = [];
	iterate(db.Character.find({}, '_id state'), async doc => {
		i++;
		if( i % 10000 === 0) {
			console.log(i);
		}
		if (doc.state) {
			const state = doc.state;
			let updateState = false;
			//const copy = JSON.parse(JSON.stringify(state));
			for (let i = 0; i < removeServer.length; i++) {
				const server = removeServer[i];
				if (state[server]) {
					delete state[server];
					updateState = true;
				}
			}
			const obj = Object.values(doc.state);
			for (const value of obj) {
				if (value.hold) {
					if (removeHeld.includes(value.hold)) {
						updateState = true;
						delete value.hold;
					}
				}
			}
			if (updateState) {
				const chrId = doc._id.toString();
				const fn = async () => {
					await db.Character.updateOne({ _id: chrId }, { state }).exec();
				};
				updates.push(fn);
			}
		}
	}, async () => {
		console.log('iteration completed');
		console.log(`Running update on ${updates.length} characters`);
		let len = updates.length;
		for (let i = 0; i < updates.length; i++) {
			if (i % 100 === 0 || i === 0) {
				console.log(`${i}/${len} (${Math.round(i / len * 100)}%)`);
			}
			try {
				await updates[i]();
			} catch (error) {
				console.error(error);
			}
		}
		console.log(`Done`);
		process.exit(1);
	});

}

function updateSupporterDatabase() {
	const logEntry = {
		message: String,
		date: Date,
	};

	const originInfo = {
		ip: String,
		country: String,
		last: Date,
	};


	const mergeInfo = {
		id: String,
		name: String,
		//code: Number,
		date: Date,
		reason: String,
		data: Object,
		split: Boolean,
	};

	const accountSchema = new mongoose.Schema({
		name: String,
		birthdate: Date,
		birthyear: Number,
		emails: { type: [String], index: true },
		lastVisit: Date,
		lastUserAgent: String,
		lastBrowserId: String,
		lastOnline: Date,
		lastCharacter: mongoose.Schema.Types.ObjectId,
		roles: [String],
		origins: [originInfo],
		note: String,
		noteUpdated: Date,
		ignores: [String],

		flags: Number,

		settings: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
		counters: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
		inventory: {type: mongoose.Schema.Types.Mixed },

		supporter: Number,

		supporterLevel : Number,
		supporterFlags: Number,

		supporterLog: [logEntry],
		supporterTotal: Number,
		supporterDeclinedSince: Date,
		merges: [mergeInfo],
		banLog: [logEntry],
		mute: Number,
		shadow: Number,
		ban: Number,
		// auths: [{ type: Schema.Types.ObjectId, ref: 'Auth' }],
		state: Object,
		alert: Object,
		savedMap: String,
	}, { timestamps: true });

	delete mongoose.models['Account']; // Throwing out new model;

	const account = mongoose.model('Account', accountSchema);
	const promises = [];
	let i = 0;
	iterate(account.find({ state: { $exists: true } }, '_id supporter'), async doc => {
		if (i % 1000 === 0 || i === 0) {
			console.log(`I: ${i}`);
		}
		i++;

		if (doc.supporter !== undefined) {
			const update = {};
			if (doc.supporter) {
				update.supporterFlags = doc.supporter;
			}

			promises.push(account.updateOne({
				_id: doc._id,
			}, {
				...update,
				$unset: {
					supporter: 1,
				}
			}).exec());
		}
	}, () => {
		console.log(`Updating ${promises.length} Accounts`);
		Promise.all(promises).then(() => {
			console.log('done');
			process.exit();
		});

	});

}

if (argv.correctstate) {
	correctState();
} else if (argv.settingsstats) {
	settingsStats();
} else if (argv.shift) {
	updateCharacterPositions();
} else if (argv.correctitems) {
	correctItems();
} else if (argv.inspectitems) {
	inspectItems();
} else if (argv.clearignores) {
	clearOrphanedIgnores();
} else if (argv.addrole) {
	toggleRole(true, argv.addrole[0], argv.addrole[1]);
} else if (argv.removerole) {
	toggleRole(false, argv.removerole[0], argv.removerole[1]);
} else if (argv.convertinv) {
	convertInv();
} else if (argv.capsscraper) {
	failedCapsUpdateScrapper();
} else if (argv.suebank) {
	sueBank();
} else if (argv.caps) {
	getTotalCaps();
}  else if (argv.removeheld) {
	removeHeldItem(argv.removeheld[0], argv.removeheld[1]);
} else if (argv.resetsupporters) {
	resetSupporters();
} else if (argv.removeinvitem) {
	removeInvItem(argv.removeinvitem);
} else if (argv.dbsupportupdate) {
	updateSupporterDatabase();
}  else {
	console.log('invalid arg');
	process.exit();
}
