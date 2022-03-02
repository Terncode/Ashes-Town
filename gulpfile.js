require('source-map-support').install();

const fs = require('fs');
const path = require('path');
const gulp = require('gulp');
const _ = require('lodash');
const gulpif = require('gulp-if');
const rev = require('gulp-rev');
const sass = require('gulp-sass');
const shell = require('gulp-shell');
const cssnano = require('gulp-cssnano');
const imagemin = require('gulp-imagemin');
const autoprefixer = require('gulp-autoprefixer');
const liveServer = require('gulp-live-server');
const sizereport = require('gulp-sizereport');
const markdownTree = require('markdown-tree');
const del = require('del');
const mocha = require('gulp-spawn-mocha');
const remapIstanbul = require('remap-istanbul/lib/gulpRemapIstanbul');
const spawn = require('child_process').spawn;
const argv = require('yargs').argv;
const config = require('./config.json');
const stamp = Math.floor(Math.random() * 0xffffffff);
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
const HASH = _.range(0, 10).map(() => chars[Math.floor(Math.random() * chars.length)]).join('');

let development = true;

function swallowError(e) {
	console.log(e.message);
	this.emit('end');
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

const clean = () => del([
	'build/*',
	'temp/*',
	'!temp/.gitignore',
]);

const clearnAdmin = () => del([
	'build/assets-admin',
]);

const manifest = cb => {
	const json = {
		name: config.title,
		short_name: config.title,
		start_url: '/',
		scope: '/',
		theme_color: '#5be16b',
		background_color: '#5be16b',
		display: 'standalone',
		icons: [
			{
				src: '/android-chrome-192x192.png',
				sizes: '192x192',
				type: 'image/png'
			},
			{
				src: '/android-chrome-512x512.png',
				sizes: '512x512',
				type: 'image/png'
			}
		]
	};
	cb();
	//fs.writeFile('src/ts/generated/changelog.ts', JSON.stringify(json, null, 2), 'utf8', cb);
};

const sprites = () => Promise.resolve() // del(['tools/output/images/*'])
	.then(() => runAsync('node', ['src/scripts/tools/create-sprites.js']))
	.then(() => gulp.src('tools/output/images/*')
		.pipe(gulpif(!argv.fast, imagemin()))
		.pipe(gulp.dest('assets/images')));


const buildChangelog = (file, truncatedVersions) => {
	const changelogRead = readFile(file);
	const tree = markdownTree(changelogRead);
	const changelog = config.nochangelog ? [] : tree.children.map(c => {
		const split = c.text.split(' ').filter(e => e);
		return {
			version: split.find(v => (/[\w\.]*/.test(v)) || c.text).trim(),
			date: split.find(d => (/\w{1,2}-\w{1,2}-\w{2,4}/g.test(d)))?.trim(),
			changes: c.tokens
				.map(t => t.text)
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

	return { changelog, truncatedChangelog};
};


const changelog = async cb => {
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

	const getIconCode = src => JSON.stringify(require(`./${src}`).definition);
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

const assetsCopy = () => gulp.src('assets/**/*')
	.pipe(gulpif(!argv.fast, imagemin()))
	.pipe(rev())
	.pipe(gulp.dest('build/assets'))
	.pipe(rev.manifest())
	.pipe(gulp.dest('build'));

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

const testScripts = ['src/scripts/tests/**/*.js'];
const ts = npmScript('ts');

const tests = () => gulp.src(testScripts, { read: false })
	.pipe(mocha({
		exit: true,
		reporter: 'progress',
		timeout: 10000,
	}))
	.on('error', swallowError);

const coverage = () => gulp.src(testScripts, { read: false })
	.pipe(mocha({
		exit: true,
		reporter: 'progress',
		timeout: 10000,
		istanbul: {
			print: 'none',
		},
	}));

const remap = () => gulp.src('coverage/coverage.json')
	.pipe(remapIstanbul({ reports: { html: 'coverage-remapped' } }));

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

const serverDev = cb => {
	if (!argv.noserver) {
		const serverPath = path.join('src', 'scripts', 'server', 'server.js');
		const options = { env: { NODE_OPTIONS: '--inspect' } };
		const commonArgs = [serverPath, '--inspect', '--color', '--beta', '--admin'];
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

if (argv.parallel) {
	webpackScript = 'webpack-prod-parallel';
}

if (argv.debug) {
	webpackScript = 'webpack-debug';
}

if (argv.main) {
	webpackScript = 'webpack-main';
}

if (argv.beta) {
	webpackArgs.push('--env beta');
	//webpackArgs.push('beta');
}

if (argv.timing) {
	webpackArgs.push('--env timing');
	//webpackArgs.push('timing');
}

const webpackProd = npmScript(webpackScript, webpackArgs);
const webpackAdmin = npmScript('webpack-admin');
const sw = npmScript('sw');

const assets = gulp.series(assetsCopy, assetsRev);
const common = gulp.series(manifest, hash, rollbar, changelog, icons, shaders, assets, sassTasks, seededRandomVars);
const covRemap = gulp.series(coverage, remap);

const watch = cb => {
	gulp.watch(['CHANGELOG.md'], changelog);
	gulp.watch(['changelogs/*'], changelog);
	gulp.watch(['src/ts/client/icons.ts'], icons);
	gulp.watch(['src/styles/**/*.scss'], sassTasks);
	gulp.watch(['src/ts/graphics/shaders/*.glsl'], shaders);

	if (argv.coverage || argv.tests) {
		gulp.watch(['src/scripts/**/*.js'], { debounceDelay: 1000 }, argv.coverage ? covRemap : tests);
	}

	cb();
};

const watchTools = cb => {
	if (argv.sprites) {
		// gulp.watch(['src/scripts/tools/**/*.js'], { debounceDelay: 1000 }, sprites);
		gulp.watch(['src/ts/tools/trigger.txt'], sprites);
		gulp.watch(['assets/**/*'], { debounceDelay: 1000, readDelay: 1000 }, assets);
		// gulp.watch([path.join(config.assetsPath, 'assets/**/*')], { debounceDelay: 1000, readDelay: 1000 }, sprites);
	}

	cb();
};

const watchTests = cb => {
	const task = argv.coverage ? covRemap : tests;
	gulp.watch(['src/scripts/**/*.js', 'src/tests/**/*.txt', 'src/tests/**/*.png'], { debounceDelay: 1000 }, task);
	cb();
};

const setProd = cb => {
	development = false;
	cb();
};

const convertMapFromJsonFile = async cb => {
	const nameKey = 'name';
	let fileName= argv[nameKey];
	fileName = fileName && typeof fileName !== 'string' ? fileName.toString() : fileName;

	if (fileName) {
		if(!fileName.endsWith('.json')) {
			fileName += '.json';
		}
		const tryRead = (path) => {
			try {
				return fs.readFileSync(path, 'utf-8');
			} catch (_) {}
		};
		const guess = [
			`./${fileName}`,
			`./store/${fileName}`,
		];
		let content;
		while(!content && guess.length) {
			const nextPath = guess.shift(guess);
			content = tryRead(nextPath);
		}
		if (content) {
			const data = JSON.parse(content);
			const suffix = '.ts';
			let mapName = data.id ? data.id : 'mainMap';
			const mapPath = `./src/ts/server/maps`;
			const dir = fs.readdirSync(mapPath);
			const fixName = (name) => name.toLowerCase().endsWith('map') ? name : `${name}Map`;
			let id = fixName(mapName);
			let fileNameDump = `${id}${suffix}`;
			let i = 1;
			while(dir.includes(fileNameDump)) {
				const end = mapName.endsWith('Map');
				const name = mapName.substring(0, end ? mapName.length - 3 : mapName.length);
				id = `${fixName(`${name}-${i++}`)}`;
				fileNameDump = `${id}${suffix}`;
			}

			let constants;
			let compress;
			try {
				constants = require('./src/scripts/common/constants.js');
				compress = require('./src/scripts/common/compress.js');
			} catch (error) {
				console.error(error);
				console.error('You need to build the game before running this script!');
				cb();
				return;
			}
			const width =  Math.round(data.width / constants.REGION_SIZE);
			const height = Math.round(data.height / constants.REGION_SIZE);

			const genTiles = (tiles) => {
				const tilesData = [];
				const buffer = [];
				const { width, height } = data;

				for (let y = 0; y < height; y++) {
					for (let x = 0; x < width; x++) {
						const tile= tiles.find(e => e.x === x && e.y === y);
						tilesData.push(tile ? tile.type : 0);
					}
				}

				for (let i = 0; i < tilesData.length; i++) {
					const tile = tilesData[i];
					let count = 1;

					while (tilesData.length > (i + 1) && tilesData[i + 1] === tile && count < 255) {
						count++;
						i++;
					}

					buffer.push(count, tile);
				}

				return require('base64-js').fromByteArray(new Uint8Array(buffer));
			};

			const generateMapCode = () => {
				const lineBreak = 10;
				const entitiesRaw = fs.readFileSync('./src/scripts/common/entities.js', 'utf-8');

				let codeBuilder = '';
				const addLine = (line) => codeBuilder += `${line ? `	${line}` : ''}\n`;
				const unableToFind = [];

				let added = 0;
				let total = data.entities.length;
				let write = true;
				const fnNames = [
					'doodad',
					'registerMix',
					'collectable',
					'woodenFenceBeamH',
					'woodenFencePole',
					'decal',
					'cliff',
					'decalOffset',
				].join('|');

				for (let i = 0; i < data.entities.length; i++) {
					const entity = data.entities[i];
					const { type, x, y } = entity;

					const reg = new RegExp(`exports\\.([a-zA-Z0-9_]+) = (${fnNames})\\(n?\\(?'${_.escapeRegExp(type)}'\\)`);
					const match =  entitiesRaw.match(reg);

					if (match) {
						addLine(`add(entities.${match[1]}(${x}, ${y}));`);
						added++;
						write = true;
					} else {
						unableToFind.push(entity);
					}
					if (added % lineBreak === 0 && write) {
						addLine(`// Added: ${added} / ${total}`);
						write = false;
					}
				}

				if (unableToFind.length) {
					addLine('');
					addLine('// Unable to add entities. Using alterative methods');
					addLine('const tryAdd = (name: string, x: number, y: number) => {');
					addLine('	try {');
					addLine('		const type = entities.getEntityType(name);');
					addLine('		const entity = entities.createAnEntity(type, 0, x, y, {}, mockPaletteManager, world);');
					addLine('		add(entity);');
					addLine('	} catch (error) {');
					addLine('		DEVELOPMENT && console.error(\'Failed to add entity\', error);');
					addLine('	}');
					addLine('};');
					addLine('');
					for (let i = 0; i < unableToFind.length; i++) {
						const entity = unableToFind[i];
						const { type, x, y} = entity;
						addLine(`tryAdd('${type}', ${x}, ${y});`);

						if (i % lineBreak === 0) {
							addLine(`// Added: ${added + i} / ${total}`);
						}
					}
				}

				return {
					code: codeBuilder,
					missingEntity: !!unableToFind.length
				};
			};
			const mapData = generateMapCode();

			let mock = '';
			if (mapData.missingEntity) {
				mock = `\nimport { mockPaletteManager } from '../../common/ponyInfo';`;
			}
			const tilesData = genTiles(data.tiles);

			const fnName = _.camelCase(`create_${id.replace(/-/g,'_')}`);
			const template = [
				`// Auto generated file from "${fileName}"`,
				``,
				`import * as entities from '../../common/entities';`,
				`import { World } from '../world';`,
				`import { ServerEntity, ServerMap, MapUsage } from '../serverInterfaces';`,
				`import { createServerMap, deserializeMap} from '../serverMap';`,
				`import { MapType, TileType } from '../../common/interfaces';${mock}`,
				``,
				`const mapData = { width: ${data.width}, height: ${data.height}, tiles: '${tilesData}' };`,
				`//const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', '${id}.json'), 'utf8'));`,
				``,
				``,
				`export function ${fnName}(world: World): ServerMap {`,
				`	const map = createServerMap('${id.replace(/ |-/, '_')}', MapType.None, ${width}, ${height}, TileType.None, MapUsage.Public);`,
				`	const add = (entity: ServerEntity) => world.addEntity(entity, map);`,
				``,
				`	deserializeMap(map, mapData);`,
				``,
				mapData.code,
				``,
				`	return map;`,
				`}`,
				``,
			];

			const path = `./src/ts/server/maps/${fileNameDump}`;
			fs.writeFileSync(path, template.join('\n'));
			console.log(`File generated under: ${path}`);
		} else {
			console.log(`File not found! Check that you got your name right! Looked for "${fileName}"`);
		}
	} else {
		console.log(`File name was not provided! Provide file name like "gulp ${argv._[0]} --${nameKey} <YOUR NAME HERE>"`);
	}

	cb();
};
// const warnAboutTscBeingDumb = cb => {
// 	console.log("You're probably about to see some warnings from tsc about not being able to find certain files.");
// 	console.log("Don't worry about these. It's a known issue regarding circular build dependencies. The build should continue despite these errors.");
// 	cb();
// };

const empty = cb => cb();
const tsTools = gulp.series(/*warnAboutTscBeingDumb,*/ npmScript('ts-tools'));
const spritesTask = argv.sprites ? sprites : empty;
const buildSprites = gulp.series(tsTools, sprites);

const build = gulp.series(clean, setProd, common, ts, webpackProd, sw, size);
const admin = gulp.series(clearnAdmin, setProd, sassAdmin, ts, webpackAdmin);
const dev = gulp.series(clean, spritesTask, common, gulp.parallel(serverDev, watch, watchTools));

module.exports = {
	music,
	admin,
	build,
	dev,
	convertmapfromjson: convertMapFromJsonFile,
	sprites: buildSprites,
	default: dev,
	test: watchTests,
	changelog,
	t: gulp.series(npmScript('ts-tools')),
};
