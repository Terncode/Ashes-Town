import './bootstrap-common';
import { platformBrowser } from '@angular/platform-browser';
import { ToolsAppModule } from './components/tools/tools.module';

platformBrowser().bootstrapModule(ToolsAppModule, { preserveWhitespaces: true });
