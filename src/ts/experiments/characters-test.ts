(global as any).BETA = true;
(global as any).DEVELOPMENT = true;
(global as any).SERVER = true;
(global as any).TESTS = false;

import * as fs from 'fs';
import * as readline from 'readline';
import { compressPonyString, decompressPonyString } from '../common/compressPony';

const file = './characters.txt';

const readStream = fs.createReadStream(file, { encoding: 'utf8' });
const rl = readline.createInterface({
	input: readStream,
	crlfDelay: Infinity
});

let ok = 0;
let failed = 0;

rl.on('line', info => {
	try {
		const ponyInfo = decompressPonyString(info);
		const compressedInfo = compressPonyString(ponyInfo);
		decompressPonyString(compressedInfo); // Should not fail never
		ok++;
	} catch (error) {
		//console.log((error as any).message);
		failed++;
	}

	const total = ok + failed;
	if (!((total) % 1000)) {
		console.log(`Checked ${total} characters. OK: ${ok}, failed: ${failed} Failure rate ${(failed / total * 100).toFixed(3)}%`);
	}
});
