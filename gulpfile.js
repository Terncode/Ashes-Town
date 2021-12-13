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

function splitName(string) {
	const dotIndex = string.lastIndexOf('.');
	const fileName = dotIndex === -1 ? string : string.slice(0, dotIndex)
	const fileExtension = dotIndex === -1 ? undefined : string.slice(dotIndex + 1, string.length);
	return { fileName, fileExtension };
}

function swallowError(e) {
	console.log(e.message);
	this.emit('end');
}

const runAsync = (command, args) => new Promise((resolve, reject) => {
	const proc = spawn(command, args)
		.on('error', reject)
		.on('exit', resolve);

	proc.stdout.pipe(process.stdout);
	proc.stderr.pipe(process.stderr);
});

const readFile = src => fs.readFileSync(src, { encoding: 'utf-8' });

const lintCode = code => (code.trim() + '\n')
	.replace(/\r\n/g, '\n')
	.replace(/  /g, '\t')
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

	fs.writeFile('src/ts/generated/changelog.ts', JSON.stringify(json, null, 2), 'utf8', cb);
};

const sprites = () => Promise.resolve() // del(['tools/output/images/*'])
	.then(() => runAsync('node', ['src/scripts/tools/create-sprites.js']))
	.then(() => gulp.src('tools/output/images/*')
		.pipe(gulpif(!argv.fast, imagemin()))
		.pipe(gulp.dest('assets/images')));

const changelog = cb => {
	const changelog = readFile('CHANGELOG.md');
	const tree = markdownTree(changelog);
	const object = config.nochangelog ? [] : tree.children.map(c => ({
		version: c.text,
		changes: c.tokens
			.map(t => t.text)
			.filter(x => x)
			.map(x => x.replace(/^\[test\]/, '<span class="badge badge-secondary">test</span>')),
	}));
	const type = `{ version: string; changes: string[]; }[]`;
	const code = `/* tslint:disable */\n\nexport const CHANGELOG: ${type} = ${JSON.stringify(object, null, 2)};\n`;
	fs.writeFile('src/ts/generated/changelog.ts', code, 'utf8', cb);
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
	const code = `/* tslint:disable */\n\n${icons.map(({ name, code }) => `export const ${name} = ${code};`).join('\n')}`;
	fs.writeFile('src/ts/generated/fa-icons.ts', lintCode(code), 'utf8', cb);
};

const seededRandomVars = cb => {
	const code = [
		`export const DEFINED_RANDOM_SEED = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED2 = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED3 = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED4 = ${_.random(100, 999)};`,
		`export const DEFINED_RANDOM_SEED5 = ${_.random(100, 999)};`,
	].join('\n')

	fs.writeFile('src/ts/generated/seededRandom.ts', lintCode(code), 'utf8', cb);
}

const shaders = cb => {
	function getShaderCode(filePath) {
		return fs.readFileSync(filePath, 'utf8')
			.replace(/^\s*\n/gm, '').trim();
	}

	const dir = path.join('src', 'ts', 'graphics', 'shaders');
	const code = '/* tslint:disable */\n\n' + fs.readdirSync(dir)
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
	const code = `export const REV: { [key: string]: string; } = ${JSON.stringify(data, null, 4)};`;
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

const sounds = async (cb) => {
	const fs = require('fs');
	const audioSprite = require('audiosprite');
	const audioPath = path.join('assets-source', 'sounds'); 
	const output = path.join('assets', 'sounds');
	const temp = path.join('assets', 'sounds-temp');
	if (!fs.existsSync(temp)) {
		fs.mkdirSync(temp);
	} else {
		await del(temp);
		fs.mkdirSync(temp);
	}

	const audioDump = (pathString) => {
		const files = fs.readdirSync(pathString);
		for (let i = 0; i < files.length; i++) {
			const lookingPath = path.join(pathString, files[i]);
			const stats = fs.lstatSync(lookingPath);
			if (stats.isDirectory()) {
				audioDump(lookingPath)
			} else if (stats.isFile()) {
				const rawFileName = lookingPath.replace(/assets-source[\/\\]sounds[\/\\]/, '');
				
				const { fileName, fileExtension } = splitName(rawFileName);
				const camelCasedName = fileName.split(/[\/\\]/g).map(s => _.camelCase(s)).join('_');
				const actualFileName = `${camelCasedName}.${fileExtension}`;
				const newFilePath = path.join(temp, actualFileName);
				fs.copyFileSync(lookingPath, newFilePath);
			} else {
				console.error(`Unknown file type "${lookingPath}""`)
			}
		 }
	}
	
	if (!fs.existsSync(output)) {
		fs.mkdirSync(output);
	}

	audioDump(audioPath);

	const opts = {output: path.join(output, 'audio-sprites'), format: 'howler'};
	const readFiles = fs.readdirSync(temp).map(a => path.join(temp, a));
	console.log(`Building ${readFiles.length} audio sprites`);
	const genAudioSprite = () => {
		return new Promise((resolve, reject) => {
			audioSprite(readFiles, opts, (err, obj) => {
			  if (err) return reject(err);
			 	return resolve(obj)
			});
		});
	}

	genAudioSprite()
		.then(data => {
			del(temp);
			return data;
		})
		.then(writeAudioFiles)
		.then(data => {
			console.log(`Built ${Object.keys(data.sprite).length} audio sprites`);
			console.log(`Referenced ${Object.keys(data.music).length} music files`);
			cb()
		})
		.catch(err => {
			console.error(err);
			cb();
		})
}

function writeAudioFiles(soundsJson) {
	const fs = require('fs');
	const musicPath = path.join('assets', 'music'); 
	const files = fs.readdirSync(musicPath);
	const filesMap = files.map(f => splitName(f).fileName);
	const musics = filesMap.filter((i, j) => filesMap.indexOf(i) != j)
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

	const interface = [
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

	 const audioFilesCode = `export const audioFiles: AudioFile = ${JSON.stringify(soundsJson, undefined, 2)};\n`
	 const deleteSomeMappingForServer = [
		'if (SERVER) {',
		`	//@ts-ignore`,
		'	delete audioFiles.sounds;',
		`	//@ts-ignore`,
		'	delete audioFiles.music;',
		'}',
		''
	 ].join('\n');

	 const audioMap = [
		`export const audioMap = new Map<string, number>();`,
		`const keys = Object.keys(audioFiles.sprite);`,
		`for (let i = 0; i < keys.length + 1; i++) {`,
		`	audioMap.set(keys[i], i);`,
		`}`,
	 ].join('\n');
	 const code = lintCode(`${interface}\n${audioFilesCode}\n${audioMap}\n${deleteSomeMappingForServer}\n`);
	fs.writeFileSync(genPath, code);
	return soundsJson;
}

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
	webpackArgs.push('--env');
	webpackArgs.push('beta');
}

if (argv.timing) {
	webpackArgs.push('--env');
	webpackArgs.push('timing');
}

const webpackProd = npmScript(webpackScript, webpackArgs);
const webpackAdmin = npmScript('webpack-admin');
const sw = npmScript('sw');

const assets = gulp.series(assetsCopy, assetsRev);
const common = gulp.series(manifest, hash, rollbar, changelog, icons, shaders, assets, sassTasks, seededRandomVars);
const covRemap = gulp.series(coverage, remap);

const watch = cb => {
	gulp.watch(['CHANGELOG.md'], changelog);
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

// const warnAboutTscBeingDumb = cb => {
// 	console.log("You're probably about to see some warnings from tsc about not being able to find certain files.");
// 	console.log("Don't worry about these. It's a known issue regarding circular build dependencies. The build should continue despite these errors.");
// 	cb();
// };

const empty = cb => cb();
const tsTools = gulp.series(/*warnAboutTscBeingDumb,*/ npmScript('ts-tools'));
const spritesTask = argv.sprites ? sprites : empty;
const buildSprites = gulp.series(tsTools, sprites);

const audio = gulp.series(music, sounds);
const build = gulp.series(clean, /*audio,*/ setProd, common, ts, webpackProd, sw, size);
const admin = gulp.series(clearnAdmin, setProd, sassAdmin, ts, webpackAdmin);
const dev = gulp.series(clean, spritesTask, common, gulp.parallel(serverDev, watch, watchTools));

module.exports = {
	audio,
	admin,
	build,
	dev,
	sprites: buildSprites,
	default: dev,
	test: watchTests,
	changelog,
	t: gulp.series(npmScript('ts-tools')),
};