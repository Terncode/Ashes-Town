(global as any).BETA = true;
(global as any).DEVELOPMENT = true;
(global as any).SERVER = true;
(global as any).TESTS = false;

import mongoose from 'mongoose';
import { Character, iterate } from '../server/db';
import { config } from '../server/config';
import * as fs from 'fs';

const file = './characters.txt';

if (fs.existsSync(file)) {
	fs.unlinkSync(file);
}

mongoose.connect(config.db);

let count = 0;
let chrCount = 0;
function log() {
	console.log(`Extracted ${count} characters ${(chrCount / (1024 * 1024)).toFixed()}MB`);
}

iterate(Character.find({}, 'info') as any, (doc : {info: string}) => {
	count++;
	chrCount += doc.info.length + 1;
	fs.appendFileSync(file, `${doc.info}\n`);
	if (!(count % 1000)) {
		log();
	}
}).then(() => {
	log();
	process.exit(1);
});
