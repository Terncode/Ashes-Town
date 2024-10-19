import * as fs from 'fs';
import * as path from 'path';
import { compileFile } from 'pug';
import { RequestHandler } from 'express';
import { ClientOptions, Server } from 'ag-sockets';
import { OAuthProvider } from '../../common/interfaces/interfaces';
import { providers, OAuthProviderInfo } from '../oauth';
import { config, version, description } from '../config';
import { TokenData } from '../serverInterfaces';
import { logger } from '../logger';
import { pathTo } from '../paths';
import { writeBinary } from '../../common/binaryUtils';
import { writeObject } from '../../common/binary/binaryWriter';
import { ClientLoaderData, ClientLoaderDataObject } from '../../common/interfaces/commonInterfaces';
import { AUDIO_FORMATS } from '../../common/constants';

interface RevFile {
	name: string;
	path: string;
	url: string;
	contentLength?: number;
}

interface PageOptions {
	isPublic?: boolean;
	production: boolean;
	base: string;
	assets?: string;
	loader: string;
	style: string;
	script: ClientLoaderDataObject;
	scriptES: string;
	token?: string;
	noindex?: boolean;
	socketOptions?: ClientOptions;
	webpack?: boolean;
	local?: boolean;
	loadable?: {
		audio: ClientLoaderDataObject[],
	}
	unsupportedCode?: {
		code: string;
		integrity: string;
	};
}


export const unsupportedCode: PageOptions['unsupportedCode'] = {
	// Update hash if code is changed
	code: [
		'window.onerror=function(){',
		'try{new Function("let a=Symbol();(async()=>{for(let c of[new Map,new Set,new WeakMap]){class b{}b[a]={}}})()")}',
		'catch(_) {var d=document,i="getElementById";',
		'd[i]("loading-text").textContent="You are using a browser that is no longer supported!\\nInstall newer browser to play";',
		'd[i]("loading-error").hidden=true}}',
	].join(''),
	integrity:'sha256-R868IoNRScZld1Y1lg0okYhQ+TeXzy4t9T3eUBm5USs=',
};

function getDevAddress() {
	const address = config.local.split(':')[0];
	const port = config.port;
	const webpackPort = '8091'; // remove hardcoded port
	return { address, webpackPort, port };
}

function getFiles(urlBase: string, dir: string, sub: string): RevFile[] {
	try {
		return fs.readdirSync(path.join(dir, sub))
			.filter(file => new RegExp(`\\.(js|css|png|gif|${AUDIO_FORMATS.join('|')})$`).test(file))
			.map(file => {
				const revFile: RevFile =  {
					name: file.replace(
						new RegExp(`-[a-f0-9]{10}\\.(js|css|png|gif|${AUDIO_FORMATS.join('|')})$`), '.$1'),
					path: path.join(dir, sub, file),
					url: `${urlBase}/${sub}/${file}`
				};
				if (/.js$/.test(file)) {
					try {
						revFile.contentLength = Buffer.byteLength(fs.readFileSync(path.join(dir, sub, file)));
					} catch (error) {
						console.error(error);
					}
				}
				return revFile;
			});
	} catch {
		return [];
	}
}

export function createIndex(assetsPath: string, adminAssetsPath: string) {
	function toOAuthProvider({ id, name, color, auth, connectOnly }: OAuthProviderInfo): OAuthProvider {
		return { id, name, color, disabled: auth ? undefined : true, connectOnly };
	}

	const revServer = new Map<string, RevFile>();

	[
		...getFiles('assets', assetsPath, 'styles'),
		...getFiles('assets', assetsPath, 'audio'),
		...getFiles('assets', assetsPath, 'scripts'),
		...getFiles('assets', assetsPath, 'images'),
		...getFiles('assets-admin', adminAssetsPath, 'styles'),
		...getFiles('assets-admin', adminAssetsPath, 'scripts'),
	].forEach(file => revServer.set(file.name, file));

	function revUrlGetter(dir: string) {
		return (name: string) => {
			const file = revServer.get(name);
			return file && file.url || `assets/${dir}/${name}`;
		};
	}
	function revContentLengthGetter() {
		return (name: string) => {
			const file = revServer.get(name);
			return file && file.contentLength || 0;
		};
	}

	function getRevPath(name: string) {
		return (revServer.get(name) && revServer.get(name)!.path) || path.join(assetsPath, name);
	}

	const getRevScriptURL = revUrlGetter('scripts');
	const getRevAudioURL = revUrlGetter('audio');
	const getRevContentLength = revContentLengthGetter();
	const getRevStyleURL = revUrlGetter('styles');
	const getRevImageURL = revUrlGetter('images');

	const template = compileFile(pathTo('views', 'index.pug'));
	const inlineStyle = fs.readFileSync(getRevPath('style-inline.css'), 'utf8');
	const loadingImage = fs.readFileSync(getRevPath('loading.gif'));
	const oauthProviders = providers.map(toOAuthProvider);

	function encodeSocketOptions(options: ClientOptions | undefined): string {
		if (options) {
			const data = writeBinary(writer => writeObject(writer, options));
			const buffer = Buffer.from(data);
			return buffer.toString('base64');
		} else {
			return '';
		}
	}

	function renderPage(
		{ isPublic, style, loader, script, scriptES, production, noindex, base, socketOptions, token, local, loadable }: PageOptions
	) {
		const loaderData: ClientLoaderData = {
			scripts: [],
			length: 0
		};
		if (DEVELOPMENT) {
			const address = config.local.split(':')[0];
			const webpackPort = '8091';
			if (true) { // DEV LOADER
				loader = loader.replace('bootloader.js', 'dev-bootloader.js');
			}
			//loader = `http://${address}:${webpackPort}${loader}`;
			loaderData.scripts.push({src: `http://${address}:${webpackPort}/assets/scripts/vendor.js`, size: 0});
			loaderData.scripts.push({src: `http://${address}:${webpackPort}${script.src.replace('/adm/', '/')}`, size: 0});
			loaderData.length += loaderData.scripts.length;
		} else {
			loaderData.scripts.push(script);
			loaderData.length++;
		}
		if (loadable) {
			loaderData.length++;
			loaderData.audio = loadable.audio;
		}

		return template({
			doctype: 'html',
			host: config.host,
			title: config.title,
			twitterLink: config.twitterLink,
			discordInviteLink: {
				global: config.discord?.inviteLinkGlobal,
				ru: config.discord?.inviteLinkRu
			},
			email: config.contactEmail,
			logo: `${config.host}${getRevImageURL('logo-120.png')}`,
			loadingImage: `data:image/gif;base64,${loadingImage.toString('base64')}`,
			version,
			description,
			base,
			token,
			sw: config.sw ? 'true' : undefined,
			noindex: noindex || config.noindex,
			production,
			local: local ? 'true' : undefined,
			socketOptions: encodeSocketOptions(socketOptions),
			inlineStyle,
			style,
			script: loaderData,
			loader,
			unsupportedCode,
			scriptES,
			oauthProviders,
			facebookAppId: config.facebookAppId,
			isPublic: isPublic ? 'true' : undefined,
		});
	}

	function admin(
		production: boolean, base: string, assetsBase: string, scriptName: string, socket: Server
	): RequestHandler {
		const socketOptions = socket.options();
		const style = `${assetsBase}/${getRevStyleURL('style-admin.css')}`;
		const script: ClientLoaderDataObject = {
			src: `${assetsBase}/${getRevScriptURL(scriptName)}`,
			size: getRevContentLength(scriptName),
		};
		const loader = `${assetsBase}/${getRevScriptURL('bootloader.js')}`;
		const scriptES = script.src;

		return (req, res) => {
			try {
				const token = socket.token({ account: req.user } as TokenData);
				res.send(renderPage({ production, base, loader, style, script, scriptES, noindex: true, socketOptions, token }));
			} catch (e) {
				logger.error(e);
				res.sendStatus(500);
			}
		};
	}

	function user(
		production: boolean, base: string, styleName: string, scriptName: string, scriptESName: string,
		socketOptions: ClientOptions | undefined, noindex: boolean, local: boolean, isPublic: boolean
	) {
		const style = `/${getRevStyleURL(styleName)}`;
		const script: ClientLoaderDataObject = {
			src: `/${getRevScriptURL(scriptName)}`,
			size: getRevContentLength(scriptName),
		};
		const scriptES = `/${getRevScriptURL(scriptESName)}`;
		const loader = `/${getRevScriptURL('bootloader.js')}`;
		const sprites1 = DEVELOPMENT ? `/assets/images/pony.png` : `/${getRevImageURL('pony.png')}`;
		const sprites2 = DEVELOPMENT ? `/assets/images/pony2.png` : `/${getRevImageURL('pony2.png')}`;
		const audio = AUDIO_FORMATS
			.map(e => {
				const key = `audio-sprites.${e}`;
				if (DEVELOPMENT) {
					const { port, address } = getDevAddress();
					return {
						src: `http://${address}:${port}/${getRevAudioURL(key)}`,
						size: getRevContentLength(key),
					};
				} else {
					return {
						src:  `/${getRevAudioURL(key)}`,
						size: getRevContentLength(key),
					};
				}
			}) as ClientLoaderDataObject[];

		const page = renderPage({ isPublic, production, base, loader, style, script, scriptES, socketOptions, noindex, local, loadable: {
			audio
		} });

		const preload = [
			`<${script.src}>; rel=prefetch; as=script`,
			`<${loader}>; rel=preload; as=script`,
			`<${style}>; rel=preload; as=style`,
			`<${sprites1}>; rel=preload; as=fetch; crossorigin`,
			`<${sprites2}>; rel=preload; as=fetch; crossorigin`,
		];

		return { page, preload };
	}

	return { admin, user, getRevScript: getRevScriptURL, getRevStyle: getRevStyleURL };
}
