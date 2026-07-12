import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

export const argv: { [key: string]: any } = yargs(hideBin(process.argv)).parseSync();
