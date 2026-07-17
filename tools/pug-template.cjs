const fs = require('fs');
const pug = require('pug');
const pugPluginNg = require('pug-plugin-ng');

function compilePugTemplate(file) {
	return pug.compile(fs.readFileSync(file, 'utf8'), {
		filename: file,
		doctype: 'html',
		compileDebug: false,
		plugins: [pugPluginNg],
	})({});
}

module.exports = { compilePugTemplate };
