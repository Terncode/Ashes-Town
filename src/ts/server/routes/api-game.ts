import { Router } from 'express';
import { limit, offline as createOffline, wrap, validAccount as createValidAccount, hash, createMapFile } from '../requestUtils';
import { createJoinGame, Config } from '../api/game';
import { findServer } from '../internal';
import { findCharacter, hasActiveSupporterInvites } from '../db';
import { createJoin } from '../internal';
import { getOrigin, addOrigin } from '../originUtils';
import { version } from '../config';
import { IAccount } from '../../common/interfaces/dbInterfaces';
import { ServerConfig, Settings } from '../../common/interfaces/settingsInterfaces';

export default function (server: ServerConfig, settings: Settings, config: Config, assetsPathMap: string) {
	const offline = createOffline(settings);
	const validAccount = createValidAccount(server);
	const join = createJoin();
	const app = Router();

	let inQueue = 0;

	const joinGame = createJoinGame(findServer, config, findCharacter, join, addOrigin, hasActiveSupporterInvites);

	app.post('/game/join', offline, limit(60, 5 * 60), hash, validAccount, wrap(server, async req => {
		if (inQueue > 100) {
			return {};
		} else {
			try {
				inQueue++;
				const { ponyId, serverId, version, url, alert } = req.body;
				return await joinGame(req.user as IAccount, ponyId, serverId, version, url, alert, getOrigin(req));
			} finally {
				inQueue--;
			}
		}
	}));

	const mapFiles = createMapFile(assetsPathMap);
	app.get('/game/map-tile/:version/:type/:x-:y.png', DEVELOPMENT ? (_ ,__, next) => next() : limit(1024, 5 * 60), hash, (req, res) => {
		const clientVersion = req.params.version;
		if (clientVersion !== version) {
			res.status(404).end();
		}
		const maps = mapFiles.get(req.params.type);
		if (maps) {
			const path = maps.get(`${req.params.x}-${req.params.y}.png`);
			if (path) {
				res.sendFile(path);
			} else {
				res.status(404).end();
			}
		} else {
			res.status(404).end();
		}
	});


	return app;
}
