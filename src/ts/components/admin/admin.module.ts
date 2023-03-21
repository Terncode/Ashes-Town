import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { TooltipModule } from 'ngx-bootstrap/tooltip';
import { PopoverModule } from 'ngx-bootstrap/popover';
import { PaginationModule } from 'ngx-bootstrap/pagination';
import { ButtonsModule } from 'ngx-bootstrap/buttons';
import { ModalModule } from 'ngx-bootstrap/modal';
import { Ng2OdometerModule } from 'ng2-odometer';

import { SharedModule } from '../shared/shared.module';

import { KeysPipe } from './pipes/keysPipe';
import { OrderByPipe } from './pipes/orderByPipe';
import { TranslitPipe } from './pipes/translitPipe';

import { EventsTable } from './shared/events-table/events-table';
import { AccountInfo } from './shared/account-info/account-info';
import { AccountInfoRemote } from './shared/account-info-remote/account-info-remote';
import { AccountStatus } from './shared/account-status/account-status';
import { AccountTooltip } from './shared/account-tooltip/account-tooltip';
import { OriginInfo } from './shared/origin-info/origin-info';
import { OriginInfoRemote } from './shared/origin-info-remote/origin-info-remote';
import { OriginListRemote } from './shared/origin-list-remote/origin-list-remote';
import { PonyInfo } from './shared/pony-info/pony-info';
import { PonyInfoRemote } from './shared/pony-info-remote/pony-info-remote';
import { PonyListRemote } from './shared/pony-list-remote/pony-list-remote';
import { AuthInfo } from './shared/auth-info/auth-info';
import { AuthInfoRemote } from './shared/auth-info-remote/auth-info-remote';
import { AuthInfoEdit } from './shared/auth-info-edit/auth-info-edit';
import { AuthList } from './shared/auth-list/auth-list';
import { AuthListRemote } from './shared/auth-list-remote/auth-list-remote';
import { OnOffSwitch } from './shared/on-off-switch/on-off-switch';
import { AdminChatLog } from './shared/admin-chat-log/admin-chat-log';
import { BanIcon } from './shared/ban-icon/ban-icon';
import { EmailList } from './shared/email-list/email-list';
import { FromNow } from './shared/from-now';
import { TimeField } from './shared/time-field/time-field';
import { UAInfo } from './shared/ua-info/ua-info';

import { AdminState } from './admin-state/admin-state';
import { AdminEvents } from './admin-events/admin-events';
import { AdminModsSuspicious } from './admin-mods-suspicious/admin-mods-suspicious';
import { AdminOther } from './admin-other/admin-other';
import { AdminAccounts } from './admin-accounts/admin-accounts';
import { AdminAccountDetails } from './admin-account-details/admin-account-details';
import { AdminPonies } from './admin-ponies/admin-ponies';
import { AdminReports } from './admin-reports/admin-reports';
import { AdminReportsPerf } from './admin-reports/admin-reports-perf/admin-reports-perf';
import { AdminOrigins } from './admin-origins/admin-origins';
import { AdminOriginDetails } from './admin-origin-details/admin-origin-details';
import { AdminSignIn } from './admin-sign-in/admin-sign-in';
import { AdminApp } from './admin';

import { ErrorReporter } from '../services/errorReporter';
import { AdminModsTap } from './admin-mods-tab/admin-mods-tab';
import { AdminModsReports } from './admin-mods-reports/admin-mods-reports';
import { AdminModsOthers } from './admin-mods-others/admin-mods-others';
import { EventClearModal } from './shared/event-clear/event-clear-modal';
import { AdminReportsPerfGraphs } from './admin-reports/admin-reports-perf/admin-reports-perf-graphs';
import { AdminReportsPerfGraph } from './admin-reports/admin-reports-perf/admin-reports-perf-graph';
import { QuickAccount } from './quick-account/quick-account';
import { AdminModsAuditLog } from './admin-mods-audit-log/admin-mods-audit-log';
import { AdminUserSettings } from './admin-user-settings/admin-user-settings';
import { AdminModsChatLog } from './admin-mods-chatlog/admin-mods-chatlog';
import { AlertModalComponent } from '../../client/popups/alert';
import { PromptModalComponent } from '../../client/popups/prompt';
import { ConfirmModalComponent } from '../../client/popups/confirm';
import { SmartNumberInput } from '../shared/smart-number-input/smart-number-input';
import { AdminAccountsList } from './admin-account-list/admin-account-list';
import { AdminCharacterEditor } from './admin-character-editor/admin-character-editor';
import { PonyListRemoteItem } from './shared/pony-list-remote-item/pony-list-remote-item';
import { AdminStats } from './admin-reports/admin-reports-perf/admin-stats';

const routesCommon: Routes = [
	{ path: 'accounts', component: AdminAccounts },
	{ path: 'accounts/:id', component: AdminAccountDetails },
	{ path: 'ponies', component: AdminPonies },
	{ path: 'origins', component: AdminOrigins },
	{ path: 'origins/:ip/:country', component: AdminOriginDetails },
	{ path: 'characters/:id', component: AdminCharacterEditor }
];

export const routes: Routes = [
	{ path: '', redirectTo: 'admin', pathMatch: 'full' },
	{ path: 'admin', children: [
		{ path: '', redirectTo: 'state', pathMatch: 'full' },
		{ path: 'state', component: AdminState },
		{ path: 'sign-in', component: AdminSignIn },
		{ path: 'events', component: AdminEvents },
		{ path: 'other', component: AdminOther },
		{ path: 'user-settings', component: AdminUserSettings },
		{
			path: 'reports',
			component: AdminReports,
			children: [
				{ path: '', redirectTo: 'perf', pathMatch: 'full' },
				{ path: 'perf', component: AdminReportsPerf },
			],
		},
		...routesCommon
	]},
	{ path: 'mods', children: [
		{ path: '', redirectTo: 'chat-log', pathMatch: 'full' },
		{ path: 'chat-log', component: AdminModsChatLog },
		{ path: 'suspicious', component: AdminModsSuspicious },
		{ path: 'sus',  component: AdminModsSuspicious },
		{ path: 'reports', component: AdminModsReports },
		{ path: 'others', component: AdminModsOthers },
		{ path: 'audit-log', component: AdminModsAuditLog },
		...routesCommon
	]},
	{ path: 'other', component: AdminOther },
];

@NgModule({
	imports: [
		BrowserModule,
		RouterModule,
		FormsModule,
		HttpClientModule,
		PopoverModule.forRoot(),
		PaginationModule.forRoot(),
		ButtonsModule.forRoot(),
		ModalModule,
		TooltipModule,
		SharedModule,
		RouterModule.forRoot(routes),
		FontAwesomeModule,
		Ng2OdometerModule.forRoot(),
	],
	declarations: [
		KeysPipe,
		OrderByPipe,
		TranslitPipe,
		EventsTable,
		AccountInfo,
		AccountInfoRemote,
		AccountStatus,
		AccountTooltip,
		OriginInfo,
		OriginInfoRemote,
		OriginListRemote,
		PonyInfo,
		PonyInfoRemote,
		PonyListRemote,
		AuthInfo,
		AuthInfoRemote,
		AuthInfoEdit,
		AuthList,
		AuthListRemote,
		OnOffSwitch,
		AdminChatLog,
		BanIcon,
		EmailList,
		FromNow,
		TimeField,
		UAInfo,
		EventClearModal,
		QuickAccount,
		AdminState,
		AdminEvents,
		AdminModsSuspicious,
		AdminModsReports,
		AdminModsOthers,
		AdminModsAuditLog,
		AdminModsTap,
		AdminOther,
		AdminAccounts,
		AdminAccountDetails,
		AdminPonies,
		AdminReports,
		AdminReportsPerf,
		AdminReportsPerfGraph,
		AdminReportsPerfGraphs,
		AdminOrigins,
		AdminOriginDetails,
		AdminSignIn,
		AdminApp,
		AdminUserSettings,
		AdminModsChatLog,
		AdminAccountsList,
		AdminCharacterEditor,
		PonyListRemoteItem,
		AlertModalComponent,
		PromptModalComponent,
		ConfirmModalComponent,
		SmartNumberInput,
		AdminStats
	],
	providers: [
		ErrorReporter,
	],
	bootstrap: [AdminApp],
	entryComponents: [
		AlertModalComponent,
		PromptModalComponent,
		ConfirmModalComponent,
	]
})
export class AdminAppModule {
}
