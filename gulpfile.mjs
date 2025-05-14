import 'source-map-support';

import fs from 'fs';
import audioSprite from 'audiosprite';
import path from 'path';
import gulp from 'gulp';
import _ from 'lodash';
import gulpif from 'gulp-if';
import rev from 'gulp-rev';
import gulpSass from 'gulp-sass';
import dartSass from 'sass';
import shell from 'gulp-shell';
import cssnano from 'gulp-cssnano';
import imagemin from 'gulp-imagemin';
import autoprefixer from 'gulp-autoprefixer';
import liveServer from 'gulp-live-server';
import sizereport from 'gulp-sizereport';
import { deleteAsync, deleteSync } from 'del';
import os from 'os';
import { hideBin } from 'yargs/helpers';
//import mocha from 'gulp-spawn-mocha';
//import remapIstanbul from 'remap-istanbul/lib/gulpRemapIstanbul';
import childProcess from 'child_process';
import yargs from 'yargs';
import { marked } from 'marked';

const readJson = path => JSON.parse(fs.readFileSync(path, 'utf-8'));
const config = readJson('./config.json');

const spawn = childProcess.spawn;
const argv = yargs(hideBin(process.argv)).argv;

const stamp = Math.floor(Math.random() * 0xffffffff);
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
const HASH = _.range(0, 10).map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
const sass = gulpSass(dartSass);

let development = true;
let event = false;
// function swallowError(e) {
// 	console.log(e.message);
// 	this.emit('end');
// }

function splitName(string) {
	const dotIndex = string.lastIndexOf('.');
	const fileName = dotIndex === -1 ? string : string.slice(0, dotIndex);
	const fileExtension = dotIndex === -1 ? undefined : string.slice(dotIndex + 1, string.length);
	return { fileName, fileExtension };
}

const runAsync = (command, args) => new Promise((resolve, reject) => {
	const proc = spawn(command, args, { shell: true	})
		.on('error', reject)
		.on('exit', resolve);

	proc.stdout.pipe(process.stdout);
	proc.stderr.pipe(process.stderr);
});

const readFile = src => fs.readFileSync(src, { encoding: 'utf-8' });

const lintCode = code => (code.trim() + '\n')
	.replace(/\r\n/g, '\n')
	.replace(/ {2}/g, '\t')
	.replace(/"/g, "'");

const npmScript = (name, args = []) => {
	const func = () => runAsync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', name, ...args]);
	func.displayName = `npm run ${name}`;
	return func;
};

const clean = () => deleteAsync([
	'build/*',
	'temp/*',
	'!temp/.gitignore',
]);

const clearnAdmin = () => deleteAsync([
	'build/assets-admin',
]);

// const manifest = cb => {
// 	const json = {
// 		name: config.title,
// 		short_name: config.title,
// 		start_url: '/',
// 		scope: '/',
// 		theme_color: '#5be16b',
// 		background_color: '#5be16b',
// 		display: 'standalone',
// 		icons: [
// 			{
// 				src: '/android-chrome-192x192.png',
// 				sizes: '192x192',
// 				type: 'image/png'
// 			},
// 			{
// 				src: '/android-chrome-512x512.png',
// 				sizes: '512x512',
// 				type: 'image/png'
// 			}
// 		]
// 	};
// 	cb();
// 	//fs.writeFile('src/ts/generated/changelog.ts', JSON.stringify(json, null, 2), 'utf8', cb);
// };

const buildSprites = () => Promise.resolve() // del(['tools/output/images/*'])
	.then(() => runAsync('node', ['src/scripts/tools/create-sprites.js']))
	.then(() => gulp.src('tools/output/images/*')
		.pipe(gulpif(!argv.fast, imagemin()))
		.pipe(gulp.dest('assets/images')))
	.then(() => gulp.src('tools/output/maps/**/*')
		.pipe(gulp.dest('assets/maps')));


const buildChangelog = (file, truncatedVersions) => {
	if (config.nochangelog) {
		return { changelog: [], truncatedChangelog: [] };
	}
	const changelogRead = readFile(file);
	const tree = marked.lexer(changelogRead);
	const build = [];
	let current;
	for (const token of tree) {
		if (token.type === 'heading') {
			if (current) {
				build.push((current));
			}
			current = {};
			current.text = token.text;
		} else if (token.type === 'list') {
			current.tokens = token.items.map(i => i.text);
		}
	}
	if (current) {
		build.push((current));
	}

	const changelog = build.map(c => {
		const split = c.text.split(' ').filter(e => e);
		return {
			version: split.find(v => (/[\w\.]*/.test(v)) || c.text).trim(),
			date: split.find(d => (/\w{1,2}-\w{1,2}-\w{2,4}/g.test(d)))?.trim(),
			changes: c.tokens
				.filter(x => x)
				.map(x => x.replace(/^\[test\]/, '<span class="badge badge-secondary">test</span>')),
		};
	});
	const truncatedChangelog = [];

	let leaveMajor = true;
	for (let i = 0; i < changelog.length; i++) {
		if (truncatedChangelog.length > truncatedVersions) {
			break;
		}
		truncatedChangelog.push(changelog[i]);
		if (changelog[i].version.endsWith('.0')) {
			leaveMajor = false;
		}
		if (leaveMajor) {
			truncatedVersions++;
		}
	}

	return { changelog, truncatedChangelog };
};


const changelogTask = async cb => {
	const changelogShowVersions = 3;
	const changelogDir = path.join('src', 'ts', 'generated', 'changelog');
	if (!fs.existsSync(changelogDir)) {
		fs.mkdirSync(changelogDir);
	} else {
		const contents = fs.readdirSync(changelogDir);
		for (const file of contents) {
			const targetFile = path.join('src', 'ts', 'generated', 'changelog', file);
			fs.unlinkSync(targetFile);
		}
	}

	const source = 'CHANGELOG.md';
	const { changelog: originalChangelog, truncatedChangelog } = buildChangelog(source, changelogShowVersions);

	const changelogs = {
		default: truncatedChangelog,
	};

	fs.writeFileSync('src/ts/generated/changelog/default.json', JSON.stringify(originalChangelog), 'utf8');
	const localisedChangelogs = fs.readdirSync(path.join('changelogs'));

	for (const file of localisedChangelogs) {
		const lang = file.split('.')[0];
		const { changelog, truncatedChangelog } = buildChangelog(path.join('changelogs', file), changelogShowVersions);
		let warnOnce = false;
		for (let i = 0; i < changelog.length; i++) {
			const targetVersion = changelog[i];
			const original = originalChangelog[i];
			if (original) {
				if (targetVersion.version !== original.version) {
					if (!warnOnce) {
						console.error(`\n\nCHANGELOG VERSIONS DO NOT MATCH("${lang}" ${targetVersion.version} should be ${original.version})\n\n`);
						warnOnce = true;
					}
				}
				// if (targetVersion.changes.length !== original.changes.length) {
				// 	if (!warnOnce) {
				// 		const sentence = targetVersion.changes.length > original.changes.length ? 'more' : 'less';
				// 		console.error(`\n\nCHANGELOG CHANGES DO NOT MATCH("${lang}" ${targetVersion.version} has ${sentence} changes)\n\n`)
				// 		warnOnce = true;
				// 	}
				// }
				changelog[i].date = originalChangelog[i].date;
			} else {
				if (!warnOnce) {
					console.error(`\n\nCHANGELOG "${lang}"" has more versions than original one\n\n`);
					warnOnce = true;
				}
			}
		}
		changelogs[lang] = truncatedChangelog;

		fs.writeFileSync(`src/ts/generated/changelog/${lang}.json`, JSON.stringify(changelog), 'utf8');
	}
	const keys = Object.keys(changelogs).map(k => `'${k}'`);

	const clientChangeLogBuilder = [
		`/* eslint-disable */`,
		'',
		'',
		`export interface Changelog {`,
		`	version: string;`,
		`	date?: string;`,
		`	changes: string[];`,
		`}`,
		'',
		`type ChangelogKeys = ${keys.join(' | ')} | string;`,
		``,
		`export const CHANGELOG: { [key in ChangelogKeys]: Changelog[] } = ${JSON.stringify(changelogs, null, 2)}`
	].join('\n');
	fs.writeFileSync(`src/ts/generated/changelog/changelog.ts`, clientChangeLogBuilder, 'utf8');

	cb();
};

const icons = cb => {
	const root1 = path.join('node_modules', '@fortawesome', 'free-solid-svg-icons');
	const root2 = path.join('node_modules', '@fortawesome', 'free-brands-svg-icons');

	const parseIcon = pathString => {
		const faCode = fs.readFileSync(pathString, 'utf8');
		const exports = {};

		// polly filling require since we don't have that in ES module
		const fakeRequire = relative => {
			const splitPath = pathString.split(path.sep);
			splitPath.pop();
			const newPath = `${splitPath.join(path.sep)}${path.sep}${relative}.js`;
			return parseIcon(newPath);
		};
		const fn = new Function('exports', 'require', faCode);
		fn(exports, fakeRequire);
		return exports;
	};

	const getIconCode = src => JSON.stringify(parseIcon(`./${src}`).definition);
	const iconsTs = readFile('src/ts/client/icons.ts');
	const matched = _.uniq(iconsTs.match(/\bfa[A-Z]\S*\b/g));
	const icons = matched.map(m => ({
		name: m,
		code: fs.existsSync(path.join(root1, `${m}.js`)) ? getIconCode(path.join(root1, `${m}.js`)) : getIconCode(path.join(root2, `${m}.js`)),
	})).sort((a, b) => a.name.localeCompare(b.name));
	const code = `/* eslint-disable */\n\n${icons.map(({ name, code }) => `export const ${name} = ${code};`).join('\n')}`;
	fs.writeFile('src/ts/generated/fa-icons.ts', lintCode(code), 'utf8', cb);
};

const seededRandomVars = cb => {
	const code = [
		`export const DEFINED_RANDOM_SEED = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED2 = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED3 = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED4 = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED5 = ${_.random(100, 999)};`,
	].join('\n');

	fs.writeFile('src/ts/generated/seededRandom.ts', lintCode(code), 'utf8', cb);
};

const shaders = cb => {
	function getShaderCode(filePath) {
		return fs.readFileSync(filePath, 'utf8')
			.replace(/^\s*\n/gm, '').trim();
	}

	const dir = path.join('src', 'ts', 'graphics', 'shaders');
	const code = '/* eslint-disable */\n\n' + fs.readdirSync(dir)
		.map(file => [_.camelCase(file.replace(/\.glsl$/, '')), path.join(dir, file)])
		.map(([name, filePath]) => `export const ${name}Shader = \`${getShaderCode(filePath)}\`;`)
		.join('\n\n');
	fs.writeFile('src/ts/generated/shaders.ts', lintCode(code), 'utf8', cb);
};

const hash = cb => {
	const code = `export const HASH = '${HASH}';\nexport const STAMP = ${stamp};`;
	fs.writeFileSync('src/ts/generated/hash.ts', lintCode(code), 'utf8');
	fs.writeFile('src/ts/generated/hash.json', JSON.stringify({ hash: HASH, stamp }), 'utf8', cb);
};

const rollbar = cb => {
	const { environment, clientToken } = config.rollbar || {};
	const code = `export const ROLLBAR_ENV = '${environment}';\nexport const ROLLBAR_TOKEN = '${clientToken}';`;
	fs.writeFile('src/ts/generated/rollbarConfig.ts', lintCode(code), 'utf8', cb);
};

const assetsRev = cb => {
	const json = fs.readFileSync('build/rev-manifest.json', 'utf8');
	const data = _.mapValues(JSON.parse(json), value => value.replace(/^\S+-([a-f0-9]{10})\.\S+$/, '$1'));
	const code = `export const REV: { [key: string]: string; } = ${JSON.stringify(data, null, 2)};`;
	fs.writeFile('src/ts/generated/rev.ts', lintCode(code), 'utf8', cb);
};

const assetsCopy = () => gulp.src(['assets/**/*','!assets/maps/**/*'])
	.pipe(gulpif(!argv.fast, imagemin()))
	.pipe(rev())
	.pipe(gulp.dest('build/assets'))
	.pipe(rev.manifest())
	.pipe(gulp.dest('build'));

const copyMaps = () =>  gulp.src('assets/maps/**/*')
	.pipe(gulp.dest('build/assets/maps'));


function buildSass(name, src, dest) {
	const result = () => gulp.src([src], { base: 'src' })
		.pipe(sass({
			includePaths: ['src/styles/'],
		}).on('error', sass.logError))
		.pipe(autoprefixer('last 2 versions'))
		.pipe(gulpif(!development, cssnano({ discardComments: { removeAll: true } })))
		.pipe(gulpif(!development, rev()))
		.pipe(gulp.dest(dest));
	result.displayName = `sass (${name})`;
	return result;
}

const sassMain = buildSass('main', 'src/styles/style.scss', 'build/assets');
const sassInline = buildSass('inline', 'src/styles/style-inline.scss', 'build/assets');
const sassTools = buildSass('tools', 'src/styles/style-tools.scss', 'build/assets');
const sassAdmin = buildSass('admin', 'src/styles/style-admin.scss', 'build/assets-admin');
const sassTasks = gulp.series(sassMain, sassInline, sassTools, sassAdmin);

//const testScripts = ['src/scripts/tests/**/*.js'];
const ts = npmScript('ts');

// const tests = () => gulp.src(testScripts, { read: false })
// 	.pipe(mocha({
// 		exit: true,
// 		reporter: 'progress',
// 		timeout: 10000,
// 	}))
// 	.on('error', swallowError);

// const coverage = () => gulp.src(testScripts, { read: false })
// 	.pipe(mocha({
// 		exit: true,
// 		reporter: 'progress',
// 		timeout: 10000,
// 		istanbul: {
// 			print: 'none',
// 		},
// 	}));

// const remap = () => gulp.src('coverage/coverage.json')
// 	.pipe(remapIstanbul({ reports: { html: 'coverage-remapped' } }));

const size = () => gulp.src([
	'build/assets/*.js',
	'build/assets/scripts/*.js',
	'build/assets-admin/scripts/*.js',
	'build/assets/styles/*.css',
	'build/assets-admin/styles/*.css',
]).pipe(sizereport({ gzip: true, total: true }));


const music = () => gulp.src(path.join(config.assetsPath, 'assets/music/*.wav'), { read: false })
	.pipe(shell([
		'ffmpeg -y -i "<%= file.path %>" -acodec libmp3lame "<%= out(file.path, ".mp3") %>"',
		'ffmpeg -y -i "<%= file.path %>" -acodec libvorbis "<%= out(file.path, ".webm") %>"',
	], {
		templateData: {
			out: (file, ext) => path.join('assets', 'music', path.basename(file, '.wav') + ext),
		}
	}));

const sounds = cb => {
	const audioPath = path.join('assets-source', 'audio');
	const output = path.join('assets', 'audio');
	const temp = path.join(os.tmpdir(), 'ashes-town-audio-compiler');
	if (!fs.existsSync(temp)) {
		fs.mkdirSync(temp);
	} else {
		deleteSync(temp, { force: true });
		fs.mkdirSync(temp);
	}

	const audioDump = (pathString) => {
		const files = fs.readdirSync(pathString);
		for (let i = 0; i < files.length; i++) {
			const lookingPath = path.join(pathString, files[i]);
			const stats = fs.lstatSync(lookingPath);
			if (stats.isDirectory()) {
				audioDump(lookingPath);
			} else if (stats.isFile()) {
				const rawFileName = lookingPath.replace(/assets-source[\/\\]audio[\/\\]/, '');

				const { fileName, fileExtension } = splitName(rawFileName);
				const camelCasedName = fileName.split(/[\/\\]/g).map(s => _.camelCase(s)).join('_');
				const actualFileName = `${camelCasedName}.${fileExtension}`;
				const newFilePath = path.join(temp, actualFileName);
				fs.copyFileSync(lookingPath, newFilePath);
			} else {
				console.error(`Unknown file type "${lookingPath}""`);
			}
		 }
	};

	if (!fs.existsSync(output)) {
		fs.mkdirSync(output);
	}

	audioDump(audioPath);

	const opts = {output: path.join(output, 'audio-sprites'), format: 'howler'};
	const readFiles = fs.readdirSync(temp).map(a => path.join(temp, a));
	const genAudioSprite = () => {
		return new Promise((resolve, reject) => {
			audioSprite(readFiles, opts, (err, obj) => {
			  if (err) return reject(err);
			 	return resolve(obj);
			});
		});
	};

	genAudioSprite()
		.then(data => {
			deleteSync(temp, { force: true });
			return data;
		})
		.then(writeAudioFiles)
		.then(data => {
			console.log(`Built ${Object.keys(data.sprite).length} audio sprites`);
			console.log(`Referenced ${Object.keys(data.music).length} music files`);
			cb();
		})
		.catch(err => {
			console.error(err);
			cb();
		});
};

function writeAudioFiles(soundsJson) {
	const musicPath = path.join('assets', 'music');
	const files = fs.readdirSync(musicPath);
	const filesMap = files.map(f => splitName(f).fileName);
	const musics = filesMap.filter((i, j) => filesMap.indexOf(i) !== j);
	const genPath = path.join('src', 'ts', 'generated', 'audioFiles.ts');
	const soundKeys = Object.keys(soundsJson.sprite);
	const mapping = soundKeys.map(e => `		'${e}': SpriteAudio;`);
	const musicInterface = musics.map(e => `		'${_.camelCase(e)}': string;`);
	soundsJson.music = {};
	for (const music of musics) {
		soundsJson.music[_.camelCase(music)] = music;
	}
	delete soundsJson.urls;

	soundsJson.fileName = 'audio-sprites';

	const interfaceFile = [
 	`export type SpriteAudio = [number, number];`,
 	``,
 	`export interface AudioFile {`,
 	`	sprite: {`,
 	...mapping,
 	`	};`,
 	`	music: {`,
		...musicInterface,
		`	};`,
		`  fileName: string;`,
 	`}`,
 	].join('\n');

	 const emunify = (str) => str
		  .split('_')
		  .map((word, index) =>
			index === 0
			  ? word.charAt(0).toUpperCase() + word.slice(1)
			  : word.charAt(0).toUpperCase() + word.slice(1)
		  )
		  .join('');

	const enumMapping = soundKeys.map(e => `	${emunify(e)},`);
	const enumInterface = [
		`export enum AudioSprite {`,
		...enumMapping,
		`}`
	].join('\n');
	//console.log());

	 const audioFilesCode = `export const audioFiles: AudioFile = ${JSON.stringify(soundsJson, undefined, 2)};\n`;

	 const enumMappingMap = soundKeys.map(e => `audioMap.set(AudioSprite.${emunify(e)}, '${e}');`);
	 const audioMap = [
		`export const audioMap = new Map<AudioSprite, string>();`,
		...enumMappingMap
	 ].join('\n');
	 const code = lintCode(`${interfaceFile}\n${audioFilesCode}\n${enumInterface}\n${audioMap}\n`);
	fs.writeFileSync(genPath, code);
	return soundsJson;
}

const serverDev = cb => {
	if (!argv.noserver) {
		const serverPath = path.join('src', 'scripts', 'server', 'server.js');
		const options = { env: { NODE_OPTIONS: '--inspect' } };
		const commonArgs = [serverPath, '--inspect', '--color', '--beta', '--admin', ...(event ? ['--event'] : [])];
		const server = argv.adm ?
			liveServer([...commonArgs, '--adm'], options) :
			liveServer([...commonArgs, '--login', '--game', '--tools'], options);
		server.start();

		const restart = cb => {
			server.start();
			cb();
		};

		gulp.watch(['build/**/*.css']).on('change', path => server.notify({ path }));
		gulp.watch(['build/**/*.js']).on('change', path => server.notify({ path }));
		gulp.watch([
			'src/scripts/common/**/*.js',
			'src/scripts/generated/**/*.js',
			'src/scripts/graphics/**/*.js',
			'src/scripts/server/**/*.js',
			'views/index.pug',
		], { debounceDelay: 1000 }, restart);
	}

	cb();
};

let webpackScript = 'webpack-prod';
const webpackArgs = ['--'];

if (argv.debug) {
	webpackScript = 'webpack-debug';
}

if (argv.main) {
	webpackScript = 'webpack-main';
}

if (argv.tools) {
	webpackArgs.push('--env tools');
}

if (argv.beta) {
	webpackArgs.push('--env beta');
}

if (argv.timing) {
	webpackArgs.push('--env timing');
}

if (argv.event) {
	webpackArgs.push('--env event');
}

let rspackScript = 'rspack-prod';
const rspackArgs = ['--'];

if (argv.debug) {
	rspackScript = 'webpack-debug';
}

if (argv.main) {
	rspackScript = 'webpack-main';
}

if (argv.tools) {
	rspackArgs.push('--tools');
}

if (argv.beta) {
	rspackArgs.push('--env beta');
}

if (argv.beta) {
	rspackArgs.push('--env beta');
}

if (argv.timing) {
	webpackArgs.push('--env timing');
	//webpackArgs.push('timing');
}

const webpackProd = npmScript(webpackScript, webpackArgs);
const webpackAdmin = npmScript('webpack-admin');

const rspackProd = npmScript(rspackScript, rspackArgs);
const rspackAdmin = npmScript('rspack-admin');
const sw = npmScript('sw');

const assets = gulp.series(assetsCopy, assetsRev, copyMaps);
const common = gulp.series(/*manifest,*/ hash, rollbar, changelogTask, icons, shaders, assets, sassTasks, seededRandomVars);
//const covRemap = gulp.series(coverage, remap);

const watch = cb => {
	gulp.watch(['CHANGELOG.md'], changelogTask);
	gulp.watch(['changelogs/*'], changelogTask);
	gulp.watch(['src/ts/client/icons.ts'], icons);
	gulp.watch(['src/styles/**/*.scss'], sassTasks);
	gulp.watch(['src/ts/graphics/shaders/*.glsl'], shaders);

	if (argv.coverage || argv.tests) {
		//gulp.watch(['src/scripts/**/*.js'], { debounceDelay: 1000 }, argv.coverage ? covRemap : tests);
	}

	cb();
};

const watchTools = cb => {
	if (argv.sprites) {
		// gulp.watch(['src/scripts/tools/**/*.js'], { debounceDelay: 1000 }, buildSprites);
		gulp.watch(['src/ts/tools/trigger.txt'], buildSprites);
		gulp.watch(['assets/**/*'], { debounceDelay: 1000, readDelay: 1000 }, assets);
		// gulp.watch([path.join(config.assetsPath, 'assets/**/*')], { debounceDelay: 1000, readDelay: 1000 }, buildSprites);
	}

	cb();
};

// const watchTestsTask = cb => {
// 	//const task = argv.coverage ? covRemap : tests;
// 	gulp.watch(['src/scripts/**/*.js', 'src/tests/**/*.txt', 'src/tests/**/*.png'], { debounceDelay: 1000 }, task);
// 	cb();
// };

const setProd = cb => {
	development = false;
	cb();
};

const patchWebWorkerTask = cb => {
	const t = './build/sw.min.js';
	if (fs.existsSync(t)) {
		fs.renameSync(t, t.replace('.min', ''));
	}

	const a = './build/sw.min.js.map';
	if (fs.existsSync(a)) {
		fs.unlinkSync(a);
	}
	cb();
};

const empty = cb => cb();
const tsTools = gulp.series(npmScript('ts-tools'));
const spritesTask = argv.sprites ? buildSprites : empty;
const buildSpritesTask = gulp.series(tsTools, buildSprites);

const buildTask = gulp.series(clean, setProd, common, ts, webpackProd, sw, size);
const buildTaskNew = gulp.series(clean, setProd, common, ts, rspackProd, sw, size);
const adminTask = gulp.series(clearnAdmin, setProd, sassAdmin, ts, webpackAdmin);
const devTask = gulp.series(clean, spritesTask, common, gulp.parallel(serverDev, watch, watchTools));

export const audio = gulp.series(music, sounds);
export const admin = adminTask;
export const build = buildTask;
export const buildNew = buildTaskNew;
export const dev = devTask;
export const eventdev = () => {
	event = true;
	return dev();
};
export const icn = icons;
export const sprites = buildSpritesTask;
//export const test = watchTestsTask;
export const changelog = changelogTask;
export const patchWebWorker = patchWebWorkerTask;
export default devTask;
