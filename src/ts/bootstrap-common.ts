import 'focus-visible';
import 'core-js/es';
import 'core-js/stable/promise/finally';
import 'core-js/proposals/reflect-metadata';
import 'zone.js';
import 'zone.js/plugins/long-stack-trace-zone';
import 'canvas-toBlob';
import './client/polyfils';
import { enableProdMode } from '@angular/core';

if (document.body.getAttribute('data-debug') !== 'true' || localStorage.production) {
	enableProdMode();
}
