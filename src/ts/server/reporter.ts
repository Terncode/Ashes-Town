import { Request } from 'express';
import { truncate } from 'lodash';
import { Reporter } from './serverInterfaces';
import { Event, ID } from './db';
import * as Logger from './logger';
import { getOrigin } from './originUtils';
import { writeAuditLog } from './logger';
import { server } from './config';
import { IOriginInfo, IEvent, IAccount, OriginInfo } from '../common/interfaces/dbInterfaces';
import { ServerConfig } from '../common/interfaces/settingsInterfaces';
import { AuditLogAction } from '../common/interfaces/adminInterfaces';

const maxDescLength = 300;
const maxExtendedDescriptionLen = 4096;

/* istanbul ignore next */
const createLogEvent = (config: ServerConfig) =>
	async (
		sourceAccount: ID | undefined, account: ID | undefined, pony: ID | undefined, originInfo: IOriginInfo | undefined, type: string,
		message: string, desc?: string, stack = true, shouldTruncate = true
	) => {
		const server = config.id;

		if (desc && shouldTruncate) {
			desc = truncate(desc, { length: maxDescLength });
		}

		const origin = originInfo && { ip: originInfo.ip, country: originInfo.country };

		try {
			const event = stack && await Event.findOne({ server, account, pony, type, message, origin }).exec();
			if (event) {
				if (!event.desc || ((event.desc.length < maxDescLength || !shouldTruncate) && desc && event.desc.indexOf(desc) === -1)) {
					const newDescription = truncate(`${desc || ''}\n${event.desc || ''}`.trim(), { length: maxExtendedDescriptionLen });
					event.desc = newDescription;
				}
				return Event.updateOne({ _id: event._id }, { desc: event.desc, count: event.count + 1 }).exec();
			} else {
				return Event.create(<IEvent>{ server, account, sourceAccount, pony, type, message, origin, desc });
			}
		} catch (error) {
			Logger.logger.error(error);
		}

		return null;
	};

const ignoreWarnings = ['Suspicious message', 'Spam'];

/* istanbul ignore next */
export function createReporter(server: ServerConfig, account?: ID, pony?: ID, originInfo?: IOriginInfo): Reporter {
	const logEvent = createLogEvent(server);
	const accountId = `${account}`;

	const log = (type: string, message: string, desc?: string, stack = true, sourceAccount?: ID, truncate = true) => {
		logEvent(sourceAccount, account, pony, originInfo, type, message, desc, stack, truncate);

		if (DEVELOPMENT) {
			Logger.logger.debug('[event]', `[${type}]`, message);
		}
	};
	const info = (message: string, desc?: string) => {
		log('info', message, desc);
	};
	const warn = (message: string, desc?: string, truncate = true) => {
		log('warning', message, desc, undefined, undefined, truncate);

		if (ignoreWarnings.indexOf(message) === -1) {
			Logger.logSystem(accountId, message);
		}
	};
	const warnLog = (message: string) => {
		Logger.logger.warn(message);
	};
	const system = (message: string, desc?: string, logEvent = true) => {
		if (logEvent) {
			log('info', message, desc);
		}

		Logger.logSystem(accountId, message);
	};
	const systemLog = (message: string) => {
		Logger.logSystem(accountId, message);
		DEVELOPMENT && Logger.logger.log(message);
	};
	const setPony = (newPony: any) => {
		pony = newPony;
	};
	const danger = (message: string, desc?: string) => {
		log('danger', message, desc);
		Logger.logger.error(message, desc || '');
		if (accountId) {
			Logger.logSystem(accountId, `[danger]: ${desc}`);
		}
	};
	const error = (error: Error, desc?: string) => {
		if (!error.stack)
			Error.captureStackTrace(error);

		const actualDesc = `${error.stack}\n${desc}`;
		log('danger', error.message, actualDesc, undefined, undefined, false);
		Logger.logger.error(error, desc || '');
		if (accountId) {
			Logger.logSystem(accountId, `[error] ${error.message}: ${desc}`);
		}
	};
	const suspicious = (message: string) => {
		log('Mod-Suspicious', 'Suspicious messages', message);
	};
	const report = (account: IAccount, desc?: string) => {
		log('Mod-Report', `Report`, desc, false, account._id, false);
	};
	const other = (message: string, desc?: string, truncate = true) => {
		log('Mod-Other', message, desc, undefined, undefined, truncate);
	};
	const auditLog = (action: AuditLogAction, desc?: string, actionAccount?: IAccount, ponyID?: ID, originInfo?: OriginInfo) => {
		const actionAccountID = actionAccount ? actionAccount.id : undefined;
		const data = writeAuditLog(server, action, account!.toString(), actionAccountID, ponyID && ponyID.toString(), originInfo, desc);
		if (DEVELOPMENT) {
			Logger.logger.debug('[event]', `[Mod-Audit]`, account);
		}
		if (actionAccount) {
			Logger.log(Logger.formatMessage(actionAccount._id, '[audit-log]', data));
		}
	};

	return { info, warn, warnLog, danger, error, system, systemLog, setPony, mod: {
		suspicious, report, other, auditLog
	}};
}

/* istanbul ignore next */
export function createFromRequest(server: ServerConfig, req: Request, pony?: any) {
	const user = req && req.user as IAccount | undefined;
	const account = user ? user.id : undefined;
	const origin = req ? getOrigin(req) : undefined;
	return createReporter(server, account, pony, origin);
}


export const globalReporter = createReporter(server);
