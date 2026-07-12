/// <reference path="../../typings/my.d.ts" />

require('source-map-support').install();

import 'core-js/stable/promise/finally';
import 'reflect-metadata';
import Bluebird from 'bluebird';
import fs from 'fs';
import { argv } from './argv';

(global as any).DEVELOPMENT = process.env.NODE_ENV !== 'production';
(global as any).BETA = !!argv.beta;
(global as any).TOOLS = !!argv.tools;
(global as any).EXPERIMENTAL = !!argv.experimental;
(global as any).MAPDEV = !!argv.mapdev;
(global as any).EVENT = !!argv.event;
(global as any).DB_PROFILER = !!argv.dbprofiler;
(global as any).SERVER = true;
(global as any).TIMING = false;
Object.defineProperty(performance, 'now', { value: Date.now });

Bluebird.promisifyAll(fs);
