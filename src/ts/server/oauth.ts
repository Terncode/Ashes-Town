/// <reference path="../../typings/my.d.ts" />

import { Request } from 'express';
import { isString } from 'lodash';
import { Strategy as GoogleStrategy } from '@passport-next/passport-google-oauth2';
import { Strategy as TwitterStrategy } from 'passport-twitter';
import { Strategy as FacebookStrategy } from '@passport-next/passport-facebook';
import { Strategy as GithubStrategy } from 'passport-github2';
import { Strategy as VKontakteStrategy } from 'passport-vkontakte';
import { Strategy as DiscordStrategy } from 'passport-discord';
import { Strategy as SteamStrategy } from 'passport-steam';
import { Profile } from '../common/interfaces/interfaces';
import { config } from './config';
import { IAccount } from '../common/interfaces/dbInterfaces';
import { ServerConfig } from '../common/interfaces/settingsInterfaces';

export type OAuthProfileName = string | { familyName: string; givenName: string; };

export interface OAuthProfile {
	id?: string;
	name?: OAuthProfileName;
	username?: string;
	discriminator?: string; // discord
	displayName?: string;
	email?: string; // discord
	emails?: { value: string; }[];
	provider: string;
	gender?: string;
	profileUrl?: string;
	_raw: string;
	_json: any;
}

export interface Strategy {
	new(
		options: any,
		callback: (
			req: Request,
			accessToken: string,
			refreshToken: string,
			profile: OAuthProfile,
			callback: (err: Error | null, user: IAccount | null) => void) => void): any;
}

export interface OAuthProviderInfo {
	id: string;
	name: string;
	color: string;
	strategy: Strategy;
	auth?: any;
	connectOnly?: boolean;
	additionalOptions?: any;
}

const providerList: OAuthProviderInfo[] = [
	{
		id: 'google',
		name: 'Google',
		color: '#DC4A3D',
		strategy: GoogleStrategy,
	},
	{
		id: 'twitter',
		name: 'Twitter',
		color: '#55ACEE',
		strategy: TwitterStrategy,
	},
	{
		id: 'facebook',
		name: 'Facebook',
		color: '#3765A3',
		strategy: FacebookStrategy,
	},
	{
		id: 'github',
		name: 'GitHub',
		color: '#800080',
		strategy: GithubStrategy,
	},
	{
		id: 'vkontakte',
		name: 'VKontakte',
		color: '#4C75A3',
		strategy: VKontakteStrategy,
		additionalOptions: {
			apiVersion: '5.107',
		}
	},
	{
		id: 'discord',
		name: 'Discord',
		color: '#7289DA',
		strategy: DiscordStrategy,
	},
	{
		id: 'steam',
		name: 'Steam',
		color: '#444444',
		strategy: SteamStrategy,
	},
];

providerList.forEach(p => {
	const oauth = config.oauth[p.id] ? {...config.oauth[p.id]} : undefined;
	if (oauth) {
		const connectOnly = oauth.connectOnly;
		delete oauth.connectOnly;
		p.auth = config.oauth[p.id];
		p.connectOnly = !!connectOnly;
	}
});
providerList.filter(p => p.auth && p.auth.connectOnly).forEach(p => p.connectOnly = true);

export const providers = providerList.filter(p => !!p.auth);

export function getProfileUrl(profile: OAuthProfile): string | undefined {
	if (profile.provider === 'twitter') {
		return `https://twitter.com/${profile.username}`;
	} else if (profile.provider === 'tumblr') {
		return `http://${profile.username}.tumblr.com/`;
	} else if (profile.provider === 'facebook') {
		return `http://www.facebook.com/${profile.id}`;
	} else if (profile.provider === 'discord') {
		return undefined;
	} else if (profile.provider === 'steam') {
		return `http://steamcommunity.com/id/${profile.displayName}`;
	} else {
		return profile.profileUrl || profile._json.url;
	}
}

export function getProfileEmails(profile: OAuthProfile): string[] {
	if (profile.provider === 'discord') {
		// TODO: diagnose why we aren't receiving the email from Discord
		// for now, we just won't attempt to record an email if we don't receive one
		return profile.email ? [profile.email] : [];
	} else if (profile.emails && profile.emails.length) {
		return profile.emails.map(e => e.value);
	} else {
		return [];
	}
}

export function getProfileUsername(profile: OAuthProfile): string | undefined {
	if (profile.provider === 'discord') return `${profile.username}`;
	return profile.username || profile.displayName || getProfileNameInternal(profile.name);
}

export function getProfileName(profile: OAuthProfile): string | undefined {
	if (profile.provider === 'discord') return `${profile.username}`;
	return profile.displayName || profile.username || getProfileNameInternal(profile.name);
}

function getProfileNameInternal(name: OAuthProfileName | undefined): string | undefined {
	if (!name || isString(name)) {
		return name;
	} else {
		return `${name.givenName} ${name.familyName}`.trim();
	}
}

export function getProfile(provider: string, profile: OAuthProfile): Profile {
	const emails = getProfileEmails(profile).map(e => e.toLowerCase());

	return {
		id: profile.id || profile.username || '',
		provider: profile.provider || provider,
		username: getProfileUsername(profile) || emails[0],
		name: getProfileName(profile) || emails[0],
		emails,
		url: getProfileUrl(profile),
		createdAt: profile._json && profile._json.created_at && new Date(profile._json.created_at),
		suspended: profile._json && profile._json.suspended,
	};
}
