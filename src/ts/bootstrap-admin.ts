import './bootstrap-common';
import { platformBrowser } from '@angular/platform-browser';
import { AdminAppModule } from './components/admin/admin.module';

platformBrowser().bootstrapModule(AdminAppModule, { preserveWhitespaces: true });
