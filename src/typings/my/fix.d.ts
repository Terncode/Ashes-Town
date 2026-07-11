interface HTMLCanvasElement {
	getContext(contextId: 'webgl2', contextAttributes?: WebGLContextAttributes): WebGLRenderingContext | null;
}

interface WebGLRenderingContext {
	readonly MAX_ELEMENT_INDEX: number;
}

interface Window {
	readonly Notification: any;
}

interface NodeModule {
	hot?: { accept(): void; };
}

interface Promise<T> {
	finally(handler: () => any): Promise<T>;
}

declare const requestIdleCallback: (callback: () => void) => number;
declare const cancelIdleCallback: (idle: number) => void;

declare const Zone: any;
declare const DEVELOPMENT: boolean;
declare const TOOLS: boolean;
declare const SERVER: boolean;
declare const BETA: boolean;
declare const TIMING: boolean;
declare const EXPERIMENTAL: boolean;
declare const MAPDEV: boolean;
declare const EVENT: boolean;
declare const DB_PROFILER: boolean;

declare module '*.json';
declare module 'connect-mongo';
declare module 'zone.js/plugins/long-stack-trace-zone';

declare module '@passport-next/passport-google-oauth2' { export const Strategy: any; }
declare module '@passport-next/passport-facebook' { export const Strategy: any; }
declare module 'passport-github2' { export const Strategy: any; }
declare module 'passport-vkontakte' { export const Strategy: any; }
declare module 'passport-steam' { export const Strategy: any; }

declare module 'passport-oauth1' {
	export class Strategy {
		constructor(options: any, verify: (...args: any[]) => void);
		name: string;
		protected _oauth: any;
		authenticate(req: any, options?: any): void;
		fail(...args: any[]): void;
	}
	export class InternalOAuthError extends Error {
		constructor(message: string, err: any);
	}
}

declare module 'timsort' {
	export function sort<T>(array: T[], compare: (a: T, b: T) => number): void;
}
