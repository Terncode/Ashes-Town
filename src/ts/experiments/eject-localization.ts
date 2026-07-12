import { extractLocalization, LocaleDefine, processDirLocale } from './localization-utils';
import fs from 'fs';
const { version } = require('../../../package.json');
import { argv } from '../server/argv';

const ejectLocaleVersion = '1.0.0';

function main() {
	const extractLanguage = argv._[0] as string;
	const config = {
		hideFullFilePath: true,
	};
	const localeDef: LocaleDefine[] = [];
	processDirLocale('./src/ts', (lines, filePath) => {
		const defines = extractLocalization(lines, filePath);
		if (defines.length) {
			for (const locale of defines) {
				localeDef.push(locale);
			}
		}
	});
	const stringBuilder: string[] = [];
	const date = new Date();
	stringBuilder.push(`# Ejected localization ${ejectLocaleVersion}`);
	stringBuilder.push(`# Only modify CAPITAL values!`);
	stringBuilder.push('');
	stringBuilder.push(`created: ${date.toDateString()}`);
	stringBuilder.push(`ejector-version: ${ejectLocaleVersion}`);
	stringBuilder.push(`game-version: ${version}`);

	stringBuilder.push('');
	stringBuilder.push(`LANG-FULL-NAME: ${extractLanguage ? 'LanguageName' : 'English'}`);
	stringBuilder.push(`LANG-SHORT-NAME: ${extractLanguage || 'en-us'}`);
	stringBuilder.push('');

	for (let i = 0; i < localeDef.length; i++) {
		const locale = localeDef[i];

		if (locale.define.default) {
			const loc = extractLanguage ? locale.define[extractLanguage] || locale.define.default : locale.define.default;
			const fixedOriginal = locale.define.default.split('\n');
			const fixed = loc.split('\n');
			const filePath = config.hideFullFilePath ? locale.location.split('/').pop() : locale.location;
			stringBuilder.push(`location: ${filePath} ${locale.varName ? `[${locale.varName}]` : ''}`);
			stringBuilder.push(fixedOriginal.map(e => `original: ${e}`).join('\n'));
			stringBuilder.push(fixed.map(e => `TRANSLATION: ${e}`).join('\n'));
			stringBuilder.push(``);
		}
	}
	const fileName = `localization-${extractLanguage ? `${extractLanguage}-` : ''}${date.getTime()}.txt`;
	fs.writeFileSync(`./${fileName}`, stringBuilder.join('\n'));
	console.log(`File ejected to ${fileName}`);
}

main();
