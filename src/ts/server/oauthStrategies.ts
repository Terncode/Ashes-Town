import OAuth2Strategy, { InternalOAuthError, StrategyOptionsWithRequest, VerifyFunctionWithRequest } from 'passport-oauth2';
import { Strategy as OAuth1Strategy, InternalOAuthError as InternalOAuth1Error } from 'passport-oauth1';

type Options = Omit<StrategyOptionsWithRequest, 'authorizationURL' | 'tokenURL'>;

function parseJson(body: string | Buffer | undefined, error: string) {
	try {
		return JSON.parse(String(body));
	} catch {
		throw new Error(error);
	}
}

export class DiscordStrategy extends OAuth2Strategy {
	constructor(options: Options, verify: VerifyFunctionWithRequest) {
		super({
			authorizationURL: 'https://discord.com/api/oauth2/authorize',
			tokenURL: 'https://discord.com/api/oauth2/token',
			scopeSeparator: ' ',
			...options,
		}, verify);
		this.name = 'discord';
		this._oauth2.useAuthorizationHeaderforGET(true);
	}
	userProfile(accessToken: string, done: (err?: unknown, profile?: any) => void) {
		this._oauth2.get('https://discord.com/api/users/@me', accessToken, (err, body) => {
			if (err) {
				return done(new InternalOAuthError('Failed to fetch the user profile.', err));
			}

			try {
				const profile = parseJson(body, 'Failed to parse the user profile.');
				profile.provider = 'discord';
				profile.accessToken = accessToken;
				profile.fetchedAt = new Date();
				done(null, profile);
			} catch (e) {
				done(e);
			}
		});
	}
}

export class TwitterStrategy extends OAuth1Strategy {
	private includeEmail: boolean;
	constructor(options: any, verify: (...args: any[]) => void) {
		super({
			requestTokenURL: 'https://api.twitter.com/oauth/request_token',
			accessTokenURL: 'https://api.twitter.com/oauth/access_token',
			userAuthorizationURL: 'https://api.twitter.com/oauth/authenticate',
			sessionKey: 'oauth:twitter',
			...options,
		}, verify);
		this.name = 'twitter';
		this.includeEmail = !!options.includeEmail;
	}
	authenticate(req: any, options?: any) {
		if (req.query && req.query.denied) {
			return this.fail();
		}

		super.authenticate(req, options);
	}
	userProfile(token: string, tokenSecret: string, _params: any, done: (err?: unknown, profile?: any) => void) {
		const url = `https://api.twitter.com/1.1/account/verify_credentials.json${this.includeEmail ? '?include_email=true' : ''}`;

		this._oauth.get(url, token, tokenSecret, (err: any, body: string, res: any) => {
			if (err) {
				const json = err.data ? (() => { try { return JSON.parse(err.data); } catch { return undefined; } })() : undefined;
				const error = json && json.errors && json.errors[0];
				return done(error ? new Error(error.message) : new InternalOAuth1Error('Failed to fetch user profile', err));
			}

			try {
				const json = parseJson(body, 'Failed to parse user profile');
				done(null, {
					provider: 'twitter',
					id: json.id_str || String(json.id),
					username: json.screen_name,
					displayName: json.name,
					emails: json.email ? [{ value: json.email }] : undefined,
					photos: [{ value: json.profile_image_url_https }],
					_raw: body,
					_json: json,
					_accessLevel: res && res.headers['x-access-level'],
				});
			} catch (e) {
				done(e);
			}
		});
	}
	parseErrorResponse(body: string) {
		try {
			const json = JSON.parse(body);

			if (Array.isArray(json.errors) && json.errors.length > 0) {
				return new Error(json.errors[0].message);
			}
		} catch {
			return new Error(body);
		}

		return undefined;
	}
}
