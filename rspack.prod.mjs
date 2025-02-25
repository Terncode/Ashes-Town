import path from 'path';
import webpack from 'webpack';
import { merge } from 'webpack-merge';
import { BundleAnalyzerPlugin } from 'webpack-bundle-analyzer';
import minifyPlugin from '@rspack/plugin-minify';
import common from './webpack.common.js';
import fs from 'fs';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const r = p => JSON.parse(fs.readFileSync(p, 'utf8'));

const config = r('./config.json');

const analytics = config.analytics ? `
	(function(i, s, o, g, r, a, m) {i['GoogleAnalyticsObject']=r; i[r]=i[r]||function() {
	(i[r].q=i[r].q||[]).push(arguments) }, i[r].l=1*new Date(); a=s.createElement(o),
	m=s.getElementsByTagName(o)[0]; a.async=1; a.src=g; m.parentNode.insertBefore(a, m)
	}) (window, document, 'script', '//www.google-analytics.com/analytics.js', 'ga');
	ga('create', '${config.analytics.trackingID}', 'auto');
	ga('send', 'pageview');
` : ``;

const compilerOptions = r('./tsconfig-aot.json').compilerOptions;
//const compilerOptionsES = r('./tsconfig-aot-es.json').compilerOptions;

const scripts = [
	['bootloader', 'ts/bootloader', 'assets', compilerOptions, 'tsconfig-bootloader.json', 5, false],
	['bootstrap', 'app/app.module#AppModule', 'assets', compilerOptions, 'tsconfig-aot.json', 5, false],
	// ['bootstrap-es', 'app/app.module#AppModule', 'assets', compilerOptionsES, 'tsconfig-aot-es.json', 7, false],
	['bootstrap-admin', 'admin/admin.module#AdminAppModule', 'assets-admin', compilerOptions, 'tsconfig-aot-admin.json', 5, true],
];

const toolsScrips =	['bootstrap-tools', 'tools/tools.module#ToolsAppModule', 'assets', compilerOptions, 'tsconfig-aot-tools.json', 5, true];

function getScripts(args) {
	const { analyze, main, admin, tools, beta } = args;
	if (tools || beta) {
		return [...scripts, toolsScrips];
	}

	if (analyze || main) {
		return [scripts[0]];
	} else if (admin) {
		return [scripts[2]];
	} else {
		return scripts;
	}
}

export default (args = {}) =>
	getScripts(args)
		.map(([script, _entry, outDir, _compilerOptions, tsconfig, _ecma, TOOLS]) => merge(common, {
			mode: 'production',
			entry: {
				[script]: `./ts/${script}`,
			},
			output: Object.assign({}, common.output, {
				filename: '[name]-[chunkhash:10].js',
				path: path.resolve(__dirname, 'build', outDir, 'scripts'),
			}),
			resolve: {
				tsConfigPath: path.resolve(__dirname, tsconfig),
			},
			devtool: script === 'bootstrap' ? 'source-map' : false,
			builtins: {
				banner: (script === 'bootstrap' && !args.analyze) ?  {
					banner: analytics,
					raw: true,
				} : undefined,
				define: {
					DEVELOPMENT: false, TOOLS, SERVER: false, BETA: !!args.beta,
					EXPERIMENTAL: !!args.experimental, TIMING: !!args.timing, TESTS: false,
					ngJitMode: false, // NOTE: Enable this if you need more detailed JIT compiler error
					ngI18nClosureMode: false, // disables localization closure
					ngDevMode: false, // Disable angular dev
					MAPDEV: !!args.mapdev,
					EVENT: !!args.event,
				},
			},
			module: {
				rules: [
					{
						test: /\.ts$/,
						use: [
							'angular2-template-loader',
						],
					},

				],
			},
			optimization: {
				minimize: true,
				minimizer: [
				  new minifyPlugin({
						minifier: 'terser',
						sourceMap: true,
						ecma: 5,
						mangle: {
							properties: {
								regex: /^__(?!default$)/,
							},
						},
						output: { comments: false },
				  }),
				],
			  },
			plugins: [
				args.analyze ? new BundleAnalyzerPlugin({ analyzerMode: 'static' }) : undefined,
				new webpack.IgnorePlugin({ resourceRegExp: /^\.\/locale$/, contextRegExp: /moment$/ }),
			].filter(x => x),
		}));
