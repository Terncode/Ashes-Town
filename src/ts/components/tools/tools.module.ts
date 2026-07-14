import { ANIMATION_MODULE_TYPE, NgModule, provideZoneChangeDetection } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { BrowserModule } from '@angular/platform-browser';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { PopoverModule } from 'ngx-bootstrap/popover';
import { TypeaheadModule } from 'ngx-bootstrap/typeahead';
import { ButtonsModule } from 'ngx-bootstrap/buttons';

import { SharedModule } from '../shared/shared.module';

import { ErrorReporter } from '../services/errorReporter';

import { ToolsRange } from './shared/tools-range/tools-range';
import { ToolsFrame } from './shared/tools-frame/tools-frame';
import { ToolsOffset } from './shared/tools-offset/tools-offset';
import { ToolsXY } from './shared/tools-xy/tools-xy';

import { ToolsExpressions } from './tools-expressions/tools-expressions';
import { ToolsAnimation } from './tools-animation/tools-animation';
import { ToolsChat } from './tools-chat/tools-chat';
import { ToolsVariants } from './tools-variants/tools-variants';
import { ToolsWebgl } from './tools-webgl/tools-webgl';
import { ToolsPalette } from './tools-palette/tools-palette';
import { ToolsPerf } from './tools-perf/tools-perf';
import { ToolsRegions } from './tools-regions/tools-regions';
import { ToolsEntity } from './tools-entity/tools-entity';
import { ToolsSheet } from './tools-sheet/tools-sheet';
import { ToolsStates } from './tools-states/tools-states';
import { ToolsUI } from './tools-ui/tools-ui';
import { ToolsCollisions } from './tools-collisions/tools-collisions';
import { ToolsMap } from './tools-map/tools-map';
import { ToolsIndex } from './tools-index/tools-index';
import { ToolsApp } from './tools';
import { ToolsInventory } from './tools-inventory/tools-inventory';
import { TmNgOdometerModule } from 'odometer-ngx';
import { ToolsWeapons } from './tools-weapons/tools-weapons';
import { ToolsAudio } from './tools-audio/tools-audio';

export const routes: Routes = [
	{ path: '', component: ToolsIndex },
	{ path: 'sheet', component: ToolsSheet },
	{ path: 'states', component: ToolsStates },
	{ path: 'variants', component: ToolsVariants },
	{ path: 'webgl', component: ToolsWebgl },
	{ path: 'animation/:id', component: ToolsAnimation },
	{ path: 'animation', component: ToolsAnimation },
	{ path: 'chat', component: ToolsChat },
	{ path: 'expressions', component: ToolsExpressions },
	{ path: 'inventory', component: ToolsInventory },
	{ path: 'weapons', component: ToolsWeapons },
	{ path: 'entity', component: ToolsEntity },
	{ path: 'palette', component: ToolsPalette },
	{ path: 'perf', component: ToolsPerf },
	{ path: 'regions', component: ToolsRegions },
	{ path: 'ui', component: ToolsUI },
	{ path: 'collisions', component: ToolsCollisions },
	{ path: 'map', component: ToolsMap },
	{ path: 'audio', component: ToolsAudio },
];

@NgModule({
	imports: [
		BrowserModule,
		RouterModule,
		FormsModule,
		HttpClientModule,
		SharedModule,
		PopoverModule,
		TypeaheadModule,
		ButtonsModule,
		RouterModule.forRoot(routes),
		FontAwesomeModule,
		TmNgOdometerModule,
	],
	declarations: [
		ToolsRange,
		ToolsFrame,
		ToolsOffset,
		ToolsXY,
		ToolsExpressions,
		ToolsInventory,
		ToolsAnimation,
		ToolsChat,
		ToolsVariants,
		ToolsWebgl,
		ToolsPalette,
		ToolsPerf,
		ToolsRegions,
		ToolsEntity,
		ToolsSheet,
		ToolsStates,
		ToolsCollisions,
		ToolsMap,
		ToolsUI,
		ToolsIndex,
		ToolsApp,
		ToolsWeapons,
		ToolsAudio,
	],
	providers: [
		provideZoneChangeDetection(),
		{ provide: ANIMATION_MODULE_TYPE, useValue: 'NoopAnimations' },
		ErrorReporter,
	],
	bootstrap: [ToolsApp],
})
export class ToolsAppModule {
}
