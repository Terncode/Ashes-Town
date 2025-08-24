const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');

module.exports = merge(common, {
	mode: 'development',
	entry: {
		'bootloader': './ts/bootloader',
		'bootstrap': './ts/bootstrap',
		'bootstrap-admin': './ts/bootstrap-admin',
		'bootstrap-tools': './ts/bootstrap-tools',
	},
	devtool:  'inline-source-map',
	builtins: {
		define: {
			DEVELOPMENT: true,
			TOOLS: true,
			SERVER: false,
			BETA: true,
			EVENT: false,
			TIMING: true,
			TESTS: false,
			EXPERIMENTAL: true,
			MAPDEV: true
		},
	},
	devServer: {
		host: '0.0.0.0',
		port: 8091,
		hot: true,
		historyApiFallback: true,
		compress: false,
		client: {
			progress: true,
			overlay: {
				errors: true,
				warnings: false
			}
		},
		static: {
			publicPath: '/assets/scripts/',
		},
		allowedHosts: 'all',
		headers: {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'GET',
			'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization'
		  }
	},
	stats: 'errors-only',
	watchOptions: {
		ignored: /node_modules/,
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
		removeAvailableModules: false,
		removeEmptyChunks: false, // replacement of NamedModulesPlugin(),
		moduleIds: 'named',
		splitChunks: {
			cacheGroups: {
				commons: {
					test: /[\\/]node_modules[\\/]/,
					name: 'vendor',
					chunks: 'all',
				},
			},
		},
	},
});
