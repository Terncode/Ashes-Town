import { Dict, ServerFeatureFlags } from './interfaces';

export interface ServerConfig {
	id: string;
	port: number;
	path: string;
	local: string;
	name: string;
	desc: string;
	flag: string;
	season?: string;
	holiday?: string;
	host?: string;
	alert?: string;
	require?: string;
	flags: ServerFeatureFlags;
	hidden?: boolean;
}

export interface ServerLiveSettings {
	updating: boolean;
	shutdown: boolean;
}

// NOTE: also update createLoginServerStatus()
export const LOGIN_SERVER_SETTINGS: { id: keyof GeneralSettings; label: string; }[] = [
	{ id: 'canCreateAccounts', label: 'Can create accounts' },
	{ id: 'blockWebView', label: 'Block web view' },
	{ id: 'reportPotentialDuplicates', label: 'Report potential duplicates' },
	{ id: 'autoMergeDuplicates', label: 'Auto-merge duplicates' },
	{ id: 'reportSuspiciousApps', label: 'Report suspicious apps' },
	{ id: 'verboseLogging', label: 'Verbose logging' },
];

export interface GameServerSettings {
	isServerOffline?: boolean;
	filterSwears?: boolean;
	autoBanSwearing?: boolean;
	autoBanSpamming?: boolean;
	doubleTimeouts?: boolean;
	reportSpam?: boolean;
	reportSwears?: boolean;
	reportTeleporting?: boolean;
	logLagging?: boolean;
	logTeleporting?: boolean;
	logFixingPosition?: boolean;
	hideSwearing?: boolean;
	kickSwearing?: boolean;
	kickSwearingToSpawn?: boolean;
	blockJoining?: boolean;
	kickTeleporting?: boolean;
	fixTeleporting?: boolean;
	kickLagging?: boolean;
	reportSitting?: boolean;
	verboseLogging?: boolean;
}

export interface Settings extends GeneralSettings {
	servers: Dict<GameServerSettings>;
}

// NOTE: also update createLoginServerStatus() (internal-login.ts)
export interface GeneralSettings {
	isPageOffline?: boolean;

	canCreateAccounts?: boolean;
	blockWebView?: boolean;
	reportPotentialDuplicates?: boolean;
	autoMergeDuplicates?: boolean;
	reportSuspiciousApps?: boolean;

	suspiciousMessagesRegex?: string;
	suspiciousNames?: string;
	suspiciousPonies?: string;
	suspiciousMessages?: string;
	suspiciousMessagesWordsInSentence?: string;
	suspiciousSafeMessages?: string;
	suspiciousSafeWholeMessages?: string;
	suspiciousSafeInstantMessages?: string;
	suspiciousSafeInstantWholeMessages?: string;
	suspiciousAuths?: string;

	verboseLogging?: boolean;
}


export const SERVER_SETTINGS: { id: keyof GameServerSettings; label: string; }[] = [
	{ id: 'filterSwears', label: 'Swear filter' },
	{ id: 'autoBanSwearing', label: 'Auto-Timeout for swearing' },
	{ id: 'autoBanSpamming', label: 'Auto-Timeout for spam' },
	{ id: 'doubleTimeouts', label: 'Double timeouts duration' },
	{ id: 'reportSpam', label: 'Report spam' },
	{ id: 'reportSwears', label: 'Report swearing' },
	{ id: 'reportTeleporting', label: 'Report teleporting' },
	{ id: 'logLagging', label: 'Log lagging' },
	{ id: 'logTeleporting', label: 'Log teleporting' },
	{ id: 'logFixingPosition', label: 'Log fixing position' },
	{ id: 'hideSwearing', label: 'Hide swearing' },
	{ id: 'kickSwearing', label: 'Kick for swearing' },
	{ id: 'kickSwearingToSpawn', label: 'Reset swearing to spawn' },
	{ id: 'blockJoining', label: 'Block joining' },
	{ id: 'kickTeleporting', label: 'Kick teleporting players' },
	{ id: 'fixTeleporting', label: 'Fix teleporting players' },
	{ id: 'kickLagging', label: 'Kick lagging players' },
	{ id: 'reportSitting', label: 'Report sitting' },
	{ id: 'verboseLogging', label: 'Verbose logging' },
];
