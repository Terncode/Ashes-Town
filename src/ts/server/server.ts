import './boot';
import fs from 'fs';
import Bluebird from 'bluebird';
import mongoose from 'mongoose';
import http from 'http';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import expressSession from 'express-session';
import serveFavicon from 'serve-favicon';
import Rollbar from 'rollbar';
import { Passport } from 'passport';
import MongoStore from 'connect-mongo';
import express from 'express';
import { WebSocketServer } from '@encharm/cws';
import { compact, once } from 'lodash';
import { copySync, removeSync, ensureDirSync } from 'fs-extra';
import { createServerHost, createClientOptions, ServerOptions, ClientExtensions } from 'ag-sockets';
import { config, port, server, args, version } from './config';
import { YEAR, WEEK, SECOND } from '../common/constants';
import { rollbarCheckIgnore } from '../common/rollbar';
import { isBanned } from '../common/admin/adminUtils';
import { delay, includes } from '../common/utils';
import { STAMP } from '../generated/hash';
import { ClientActionsTemplate } from '../common/clientActionsTemplate';
import { ClientAdminActionsTemplate } from '../common/clientAdminActionsTemplate';
import { ServerActions } from './serverActions';
import { AdminServerActions } from './adminServerActions';
import { Account } from './db';
import { logger } from './logger';
import { settings, reloadSettings } from './settings';
import { SocketErrorHandler } from './utils/socketErrorHandler';
import { tokenService } from './serverUtils';
import {
	admin as isAdmin, auth, blockMaps, wrapApi, internal, initLogRequest, notFound, inMemoryStaticFiles,
	createTrollRedirect
} from './requestUtils';
import { StatsTracker } from './stats';
import { start } from './start';
import { createServerActionsFactory } from './serverActionsManager';
import { init, createRemovedDocument } from './internal';
import {
	pollServers, pollDiskSpace, pollCertificateExpirationDate, startBansCleanup, pollMemoryUsage,
	/*startMergesCleanup,*/ startStrayAuthsCleanup, startClearOldIgnores, startCollectingUsersVisitedCount,
	startSupporterInvitesCleanup, startPotentialDuplicatesCleanup, startAccountAlertsCleanup,
	startClearTo10Origns, startClearVeryOldOrigns, pollCpuUsage,
	pollOriginsStats,
	pollOtherStats
} from './polling';
import { pathTo } from './paths';
import { liveSettings } from './liveSettings';
import { createIndex, unsupportedCode } from './routes/index';
import { authRoutes } from './routes/auth';
import api from './routes/api';
import api1 from './routes/api1';
import api2 from './routes/api2';
import apiTools from './routes/api-tools';
import { createInternalApi } from './api/internal';
import { createInternalLoginApi } from './api/internal-login';
import { initLogSwearingAndSpamming } from './api/admin-accounts';
import { InternalAdminApi } from './api/internal-admin';
import { AdminService } from './services/adminService';
import { createEndPoints } from './api/admin';
import { World } from './world';

function getServiceWorker() {
	try {
		const endpointAndContent: [string, Buffer][] = [];
		const workboxFiles = fs.readdirSync(pathTo('build')).filter(s => s.startsWith('workbox'));
		const read = (file: string): [string, Buffer] => [file, fs.readFileSync(pathTo('build', file))];
		for (const workboxFile of workboxFiles) {
			if (workboxFile.endsWith('.map')) {
				if ((DEVELOPMENT || !!args.local)) {
					endpointAndContent.push(read(workboxFile));
				}
			} else {
				endpointAndContent.push(read(workboxFile));
			}
		}
		endpointAndContent.push(['sw.js', fs.readFileSync(pathTo('build', 'sw.js'))]);
		return endpointAndContent;
	} catch {
		return null;
	}
}

let userIndexRef: {render?: (req: express.Request, res: express.Response) => void } = {};

const clientP = mongoose.connect(config.db, {
	//reconnectTries: Number.MAX_VALUE,
}).then(m => m.connection.getClient());

if (DB_PROFILER) {
	(async () => {
		const client = await clientP;
		const dbName = mongoose.connection.db!.databaseName;
		const slowms = 1000;
		console.log(`Database profiling enabled over ${dbName}`);
		const db = client.db(dbName);

		await db.command({ profile: 1, slowms });

		// View profile data
		while (true) {
			await delay(SECOND);
			const profileData = await db.collection('system.profile')
				.find()
				.sort({ ts: -1 })
				.toArray();
			if (profileData.length) {
				for (const data of profileData) {
					console.warn(`[DB-PROFILER] ${data.millis}ms`, data.command);
				}

				await db.command({ profile: 0 });
				await db.collection('system.profile').drop();
				await db.command({ profile: 1, slowms });
			}
		}
	})();
}

const passport = new Passport();
const app = express();
const production = app.get('env') === 'production';
const maxAge = production ? YEAR : 0;
const etag = false;
const limit = !production || args.tools ? '100mb' : '100kb';

Bluebird.config({ warnings: false, longStackTraces: !production });

const rollbar = config.rollbar && new Rollbar({
	accessToken: config.rollbar.serverToken,
	environment: config.rollbar.environment,
	handleUncaughtExceptions: true,
	handleUnhandledRejections: true,
	captureUncaught: true,
	checkIgnore: rollbarCheckIgnore,
} as any);

let assetsPath = pathTo('build', 'assets');
let adminAssetsPath = pathTo('build', 'assets-admin');
let assetsPathMap = pathTo('build', 'assets', 'maps');


ensureDirSync(pathTo('build-copy'));

if (production && args.login) {
	const newAssetsPath = pathTo('build-copy', 'assets');
	removeSync(newAssetsPath);
	copySync(assetsPath, newAssetsPath);
	assetsPath = newAssetsPath;

	assetsPathMap = pathTo('build-copy', 'assets', 'maps');
}

if (production && args.admin) {
	const newAssetsPath = pathTo('build-copy', 'assets-admin');
	removeSync(newAssetsPath);
	copySync(adminAssetsPath, newAssetsPath);
	adminAssetsPath = newAssetsPath;
}


app.set('port', port);
app.set('views', pathTo('views'));
app.set('view engine', 'pug');
app.set('view options', { doctype: 'html' });
app.set('x-powered-by', false);
app.set('etag', false);
app.set('query parser', 'extended');

if (config.proxy) {
	app.set('trust proxy', config.proxy);
}

app.use((_, res, next) => {
	res.setHeader('X-Build-Id', '14031405120e030f0405');
	next();
});

if (production) {
	app.use(require('hsts')({ maxAge }));
	app.use(require('frameguard')({ action: 'sameorigin' }));
	// app.use(require('shrink-ray-current')());
}

if (args.login || args.admin) {
	app.use(serveFavicon(pathTo('favicons', 'favicon.ico')));
}

app.use(morgan('dev', { skip: (_, res) => res.statusCode < 500 || res.statusCode === 503 }));

const serviceWorker = getServiceWorker();

if (serviceWorker) {
	for (const [endpoint, buffer] of serviceWorker) {
		app.get(`/${endpoint}`, (_, res) => {
			res.setHeader('Content-Type', 'application/javascript');
			res.setHeader('Cache-Control', 'public, max-age=0');
			res.send(buffer);
		});
	}
} else {
	app.get('/sw.js', notFound);
}

if (args.login || args.admin) {
	if (production) {
		app.use(inMemoryStaticFiles(assetsPath, '/assets', maxAge));
	}

	app.use('/assets', blockMaps(DEVELOPMENT, !!args.local), express.static(assetsPath, { maxAge, etag }));
	app.use(express.static(pathTo('public'), { maxAge, etag }));
	app.use(express.static(pathTo('favicons'), { maxAge, etag }));
}

app.use(bodyParser.json({ type: ['json', 'application/csp-report'], limit }));
app.use(bodyParser.urlencoded({ extended: true, limit }));
app.use((req, _, next) => {
	req.body = req.body || {};
	next();
});
app.use(require('cookie-parser')());

if (args.login || args.admin) {
	passport.serializeUser<string>((account: any, done) => done(null, account._id.toString()));
	passport.deserializeUser<string>(async (id, done) => {
		try {
			const account = await Account.findById(id).exec();
			done(undefined, account && !isBanned(account) ? account : false);
		} catch (error) {
			done(error);
		}
	});
}

const ignore = [
	'RangeNotSatisfiableError',
	'PreconditionFailedError',
];

app.use((err: any, req: any, res: express.Response, next: any) => {
	const ignored = err instanceof Error && includes(ignore, err.name);
	return next(ignored ? null : err, req, res);
});

if (rollbar) {
	app.use(rollbar.errorHandler());
}

if (!production) {
	app.use('/assets-admin', express.static(pathTo('assets')));
	app.use('/assets-admin', express.static(pathTo('src')));
	app.use('/assets', express.static(pathTo('assets')));
	app.use('/assets', express.static(pathTo('src')));
	app.use(require('errorhandler')());
}

const httpServer = http.createServer(app);
const errorHandler = new SocketErrorHandler(rollbar, server);
const createSession = () => expressSession({
	secret: config.secret,
	resave: false,
	saveUninitialized: false,
	cookie: {
		maxAge: WEEK * 2,
	},
	store: MongoStore.create({ clientPromise: clientP }),
});

const statsPath = pathTo('logs', `stats-${server.id}.csv`);
const stats = new StatsTracker(statsPath);
const sessionMiddlewares = once(() => [createSession(), passport.initialize(), passport.session()] as express.RequestHandler[]);
const adminMiddlewares = once(() => [...sessionMiddlewares(), isAdmin(server, userIndexRef)]);
const socketOptionsBase: ServerOptions = {
	ws: { Server: WebSocketServer },
	hash: STAMP.toString(),
};

initLogRequest(stats.logRequest);
initLogSwearingAndSpamming(stats.logSwearing, stats.logSpamming);

const host = createServerHost(httpServer, {
	path: args.standaloneadmin && !args.game ? '/admin/ws-admin' : server.path,
	ws: { Server: WebSocketServer },
	perMessageDeflate: false,
	errorHandler,
});

let theWorld: World | undefined = undefined;
let sent = 0, received = 0;
let sentPackets = 0, receivedPackets = 0;

if (args.game) {
	const getSettings = () => settings.servers[server.id] || {};

	const { world, createServerActions, hiding } = createServerActionsFactory(
		server, settings, getSettings, {
			stats: () => {
				const result = { sent, received, sentPackets, receivedPackets };
				sent = 0;
				received = 0;
				sentPackets = 0;
				receivedPackets = 0;
				return result;
			}
		});

	const options: ServerOptions = {
		...socketOptionsBase,
		verifyClient: () => !liveSettings.shutdown,
		forceBinary: true,
		onSend: (id: number, name: string, packetSize: number, binary: boolean) => {
			sent += packetSize;
			sentPackets++;
			stats.logSendStats(id, name, binary, packetSize);
		},
		onRecv: (id: number, name: string, packetSize: number, binary: boolean) => {
			received += packetSize;
			receivedPackets++;
			stats.logRecvStats(id, name, binary, packetSize);
		},
	};

	const gameSocket = host.socket(ServerActions, ClientActionsTemplate, createServerActions as any, options);
	const tokens = tokenService(gameSocket);

	start(world, server);
	init(world, tokens);

	theWorld = world;

	const apiInternal = createInternalApi(
		world, server, reloadSettings, getSettings, tokens, hiding, stats, liveSettings);
	app.use('/api-internal', internal(config, server), wrapApi(server, apiInternal));
}

const endPoints = args.admin ? createEndPoints() : undefined;
const adminService = args.admin ? new AdminService() : undefined;
const removedDocument = createRemovedDocument(endPoints, adminService);
const index = createIndex(assetsPath, adminAssetsPath);

if (args.admin) {
	if (args.standaloneadmin) {
		app.use('/admin/assets-admin', ...adminMiddlewares(), express.static(adminAssetsPath, { maxAge, etag }));
		app.get('/admin/assets-admin/*path', (_, res) => res.sendStatus(404));

		const adminApi = new InternalAdminApi(adminService!, endPoints!);
		app.use('/api-internal-admin', internal(config, server), wrapApi(server, adminApi));
	}

	const createClient = (client: ClientAdminActionsTemplate & ClientExtensions) =>
		new AdminServerActions(client, server, settings, adminService!, endPoints!, removedDocument);

	const assetsBase = args.standaloneadmin ? '/admin' : '';
	const adminSocket = host.socket(AdminServerActions, ClientAdminActionsTemplate, createClient, socketOptionsBase);
	const sendAdminPage = (entry: string) => index.admin(production, `${entry}/`, assetsBase, 'bootstrap-admin.js', adminSocket);

	const trollRedirect = createTrollRedirect();
	app.get('/admin', ...sessionMiddlewares(), trollRedirect);
	app.get('/admin/*path', ...sessionMiddlewares(), trollRedirect);

	// Nightmare machine
	app.get('/nmm', ...adminMiddlewares(), sendAdminPage('/nmm'));
	app.get('/nmm/*path', ...adminMiddlewares(), sendAdminPage('/nmm'));
}

if (args.tools) {
	const toolsPage = index.user(
		production, '/tools/', 'style-tools.css', 'bootstrap-tools.js', 'bootstrap-tools.js', undefined, true, !!args.local, false);

	app.get('/tools', ...adminMiddlewares(), auth, (_, res) => res.send(toolsPage.page));
	app.get('/tools/*path', ...adminMiddlewares(), auth, (_, res) => res.send(toolsPage.page));

	app.use('/api-tools', ...adminMiddlewares(), apiTools(server, settings, theWorld));
	app.get('/api-tools/*path', (_, res) => res.sendStatus(404));
}

if (args.login) {
	const socketOptions = createClientOptions(ServerActions, ClientActionsTemplate, socketOptionsBase);

	const userPage = index.user(
		production, '/', 'style.css', 'bootstrap.js', 'bootstrap-es.js', socketOptions, false, !!args.local, !production);
	const offlinePage = fs.readFileSync(pathTo('public', 'offline.html'), 'utf8');
	const unofficialApp = fs.readFileSync(pathTo('public', 'unofficialApp.html'), 'utf8');
	const unofficialApps: string[] = [
		'ru.etysoft.ponytown', //  "3.1v" app version
		'ru.etysoft.ponytownre', // "3.4v" app version
		'com.my.ponytownserser', // misspelled
		'io.cdjiefptservers',
		'ru.vare.ponytownworlds',
	];

	const loader = `${config.host}${index.getRevScript('bootloader.js')}`;
	const script = `${config.host}${index.getRevScript('bootstrap.js')}`;
	const scriptES = `${config.host}${index.getRevScript('bootstrap-es.js')}`;
	const analytics = config.analytics ? 'https://www.google-analytics.com' : '';
	// const workbox = 'https://storage.googleapis.com/workbox-cdn';
	// const rollbarScripts =
	// rollbar ? 'https://d37gvrvc0wt4s1.cloudfront.net https://cdnjs.cloudflare.com/ajax/libs/rollbar.js/' : '';
	const cps = `object-src 'none';`
			+ `frame-src 'self';`
			+ `frame-ancestors 'self';`
			+ `worker-src ${config.host}sw.js;`
			+ `script-src 'unsafe-eval' '${unsupportedCode!.integrity}' blob: ${script} ${scriptES} ${analytics} ${loader};`
			// + `report-uri /api2/csp`
			;

	const linkPreloads: string[] = [
		...userPage.preload,
	];

	app.use('/assets-admin', ...adminMiddlewares(), express.static(adminAssetsPath, { maxAge, etag }));
	app.use('/auth', ...sessionMiddlewares(), authRoutes(
		config.host, server, settings, liveSettings, args.local || DEVELOPMENT, removedDocument, passport /* as Authenticator */ as any));
	app.use('/api', ...sessionMiddlewares(), api(
		server, settings, {
			version,
			host: config.host,
			debug: DEVELOPMENT,
			local: !!args.local
		}, assetsPathMap, removedDocument));
	app.use('/api1', ...sessionMiddlewares(), api1(server, settings));
	app.use('/api2', api2(settings, liveSettings, stats));

	const loginApi = createInternalLoginApi(settings, liveSettings, stats, reloadSettings, removedDocument);
	app.use('/api-internal-login', internal(config, server), wrapApi(server, loginApi));

	app.get('/assets-admin/*path', notFound);
	if (DEVELOPMENT) {
		app.get('/assets/scripts/dev-bootloader.js', (_req, res,_next) => {
			const scriptFile = pathTo('src', 'scripts', 'bootloader.js');
			const moddedFile = fs.readFileSync(scriptFile, 'utf8')
				.replace('DEVELOPMENT', DEVELOPMENT.toString());
			res.send(moddedFile);
		});
	}


	app.get('/assets/*path', notFound);
	app.get('/auth/*path', notFound);
	app.get('/api/*path', notFound);
	app.get('/api1/*path', notFound);
	app.get('/api2/*path', notFound);

	userIndexRef.render = (req, res) => {
		if (settings.isPageOffline) {
			res.send(offlinePage);
		} else {
			const requestedWith = req.get('X-Requested-With');
			const userAgent = req.get('user-agent');
			if (DEVELOPMENT && requestedWith) {
				console.log(`\n${requestedWith}\n`);
			}
			if (!userAgent || /^[0-9]+connection$/.test(userAgent) || userAgent === 'random' || (requestedWith && includes(unofficialApps, requestedWith))) {
				res.send(unofficialApp);
				return;
			}

			if (production && !args.local) {
				res.setHeader('Content-Security-Policy', cps);
				res.setHeader('Link', linkPreloads);
			}

			res.setHeader('Referrer-Policy', 'no-referrer');
			// res.setHeader('X-Frame-Options', 'DENY');
			res.setHeader('X-Content-Type-Options', 'nosniff');
			res.setHeader('X-XSS-Protection', '1; mode=block');
			res.send(userPage.page);

			stats.logRequest(req, userPage.page, '/');
		}
	};

	app.get('/{*path}', userIndexRef.render);
}

app.use((err: any, req: any, res: express.Response, next: any) => {
	if (err instanceof URIError) {
		res.redirect(config.host);
	} else {
		return next(err, req, res);
	}
});

reloadSettings().then(() => {
	if (args.login || args.game) {
		stats.startStatTracking();
	}

	if (args.login || args.admin) {
		pollServers();
	}

	if (args.admin && !args.nocleanup) {
		startStrayAuthsCleanup(removedDocument);
		startClearOldIgnores();
		//startMergesCleanup();
		startBansCleanup();
		startCollectingUsersVisitedCount();
		startSupporterInvitesCleanup();
		startPotentialDuplicatesCleanup(adminService!);
		startAccountAlertsCleanup();
		startClearTo10Origns(adminService!);
		startClearVeryOldOrigns(adminService!);

		pollOriginsStats();
		pollOtherStats();
	}

	if (args.admin) {
		pollDiskSpace();
		pollMemoryUsage();
		pollCpuUsage();
		pollCertificateExpirationDate();
	}

	httpServer.listen(port, () => {
		const options = compact([
			app.get('env'),
			args.login && 'login',
			args.admin && 'admin',
			args.standaloneadmin && '(standaloneadmin)',
			args.tools && 'tools',
			args.game && `game:${server.id}`,
		]);

		logger.info(`Listening on port ${port} (${options.join(', ')})`);
	});
});
