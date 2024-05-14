import { Router } from 'express';
import { auth } from '../requestUtils';
import { RemovedDocument } from '../internal';
import { Config } from '../api/game';
import apiAccount from './api-account';
import apiPony from './api-pony';
import apiGame from './api-game';
import { ServerConfig, Settings } from '../../common/interfaces/settingsInterfaces';

export default function (server: ServerConfig, settings: Settings, config: Config, assetsPathMap: string, removedDocument: RemovedDocument) {
	const app = Router();

	app.use(auth);

	app.use(apiAccount(server, settings));
	app.use(apiPony(server, settings, removedDocument));
	app.use(apiGame(server, settings, config, assetsPathMap));

	return app;
}
