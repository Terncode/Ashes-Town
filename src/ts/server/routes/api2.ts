import { Router } from 'express';
import { GameStatus, ServerInfo, ServerInfoShort } from '../../common/interfaces/interfaces';
import { offline } from '../requestUtils';
import { servers } from '../internal';
import { version } from '../config';
import { isServerOffline } from '../serverUtils';
import { StatsTracker } from '../stats';
import { MIN_ADULT_AGE } from '../../common/constants';
import { InternalGameServerState } from '../../common/interfaces/apisInterfaces';
import { ServerLiveSettings, Settings } from '../../common/interfaces/settingsInterfaces';

const syncProfile = {
	budget: 0x1403,
	weights: {
		move: 20,
		chat: 5,
		region: 18,
		entity: 14,
		action: 3,
		map: 15,
		emote: 4,
		party: 5,
	},
};

function isServerSafe(server: InternalGameServerState) {
	return server.state.alert !== 'EN' && server.state.alert !== 'ES' && server.state.alert !== 'RU';
}

function isUnderage(server: InternalGameServerState) {
	return server.state.alert !== 'underage';
}

function toServerState(server: InternalGameServerState): ServerInfo {
	const { name, path, desc, flag, alert, online, settings, require, host } = server.state;

	return {
		id: server.id,
		name,
		path,
		desc,
		host,
		flag,
		alert,
		dead: false,
		online,
		offline: isServerOffline(server),
		filter: !!settings.filterSwears,
		require,
	};
}

function toServerStateShort(server: InternalGameServerState): ServerInfoShort {
	return {
		id: server.id,
		online: server.state.online,
		offline: isServerOffline(server),
	};
}

function getGameStatus(
	servers: InternalGameServerState[], live: ServerLiveSettings, short: boolean, age: number
): GameStatus {
	const adult = age >= MIN_ADULT_AGE;

	return {
		version,
		update: live.updating ? true : undefined,
		servers: servers
			.filter(s => isServerSafe(s) || adult)
			.filter(s => isUnderage(s) || !adult)
			.map(short ? toServerStateShort : toServerState),
	};
}

export default function (settings: Settings, live: ServerLiveSettings, statsTracker: StatsTracker) {
	const app = Router();

	app.get('/game/status', offline(settings), (req, res) => {
		const d = typeof req.query?.d === 'number' ? req.query?.d : (typeof req.query?.d === 'string' ? parseInt(req.query?.d, 16) : 0);
		const status = getGameStatus(servers, live, req.query.short === 'true', d | 0);
		res.json(status);
		statsTracker.logRequest(req, status);
	});

	app.get('/game/sync', offline(settings), (_, res) => {
		res.json(syncProfile);
	});

	app.post('/csp', offline(settings), (_, res) => {
		//logger.warn('CSP report', getIPFromRequest(req), req.body['csp-report']);
		res.sendStatus(200);
	});

	return app;
}
