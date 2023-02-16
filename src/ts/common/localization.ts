import { LocaleIndex } from './interfaces';

export interface Language {
	iso: string;
	lang: string;
}

export interface LocalizedText {
	default: string;
	ru?: string;
	pt?: string;
	sp?: string;
	[key: string]: string | undefined;
}

export const spanishSpeaking = ['AR', 'ES', 'MX', 'CO', 'PE', 'VE', 'CL', 'EC', 'GT', 'CU',
	'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PR', 'PA', 'UY', 'GQ'].map(e => e.toLowerCase());

export const portugueseSpeaking = ['BR', 'PT', 'AO', 'MZ', 'GW', 'TL', 'CV', 'ST'].map(e => e.toLowerCase());
export const russianSpeaking = ['RU', 'UA', 'BY', 'KZ', 'KG', 'MD', 'UZ', 'TJ', 'TM'].map(e => e.toLowerCase());
//'ru', 'uk', 'be', 'kk', 'mo', 'ky', 'uz', 'tg']?

export function isSpanishSpeaking(lang: string) {
	for (let i = 0; i < spanishSpeaking.length; ++i) {
		if (spanishSpeaking[i] === lang) {
			return true;
		}
	}
	return false;
}

export function isPortugueseSpeaking(lang: string) {
	for (let i = 0; i < portugueseSpeaking.length; ++i) {
		if (portugueseSpeaking[i] === lang) {
			return true;
		}
	}
	return false;
}

export function isRussianSpeaking(lang: string) {
	for (let i = 0; i < russianSpeaking.length; ++i) {
		if (russianSpeaking[i] === lang) {
			return true;
		}
	}
	return false;
}

export interface ClientLang {
	language?: Language;
	country: string;
}

interface Lang {
	short: string;
	full: string;
}

export function useLocale(indexOrString: LocaleIndex | string, definedLocalization: DefinedLocalization) {
	return typeof indexOrString === 'number' ? definedLocalization.get(indexOrString) : indexOrString;
}

export function isClientLang(obj: any): obj is ClientLang {
	return 'country' in obj;
}

const defined: LocalizedText[] = [];
export class DefinedLocalization {
	private lang?: Lang;

	constructor(lang?: ClientLang | Language | string) {
		this.setupLanguage(lang);
	}
	setupLanguage(lang?: ClientLang | Language | string) {
		if (typeof lang === 'object') {
			if (isClientLang(lang)) {
				this.lang = this.getClientLang(lang);
			} else {
				this.lang = {
					full: lang.lang.toLowerCase(),
					short: lang.iso.toLowerCase(),
				};
			}
		} else if (typeof lang === 'string') {
			this.setLang(lang);
		} else {
			this.setLang(undefined);
		}
	}
	define(locale: LocalizedText) {
		return DefinedLocalization.define(locale);
	}
	static define(locale: LocalizedText) {
		const entries = Object.entries(locale);

		const definedPartial: Partial<LocalizedText> = {};
		for (const [key, text] of entries) {
			if (text) {
				definedPartial[key.toLowerCase()] = text;
			}
		}
		if (DEVELOPMENT) {
			if (!definedPartial.default) {
				throw new Error('Trying to add missing localization!');
			}
		}
		const found = defined.find(e => {
			if (e.default === definedPartial.default) {
				const definedPartialV = Object.keys(definedPartial);
				for (const key of definedPartialV) {
					if (e[key] !== definedPartial[key]) {
						return false;
					}
				}
				return true;
			}
			return false;
		});
		if (found) {
			//DEVELOPMENT && console.warn(`Localization "${definedPartial.default}" already exist!`, definedPartial);
			return defined.indexOf(found);
		}

		if (DEVELOPMENT) {
			definedPartial.dev = `<${definedPartial.default}>`;
		}
		const index = defined.push(definedPartial as LocalizedText);
		return index - 1;
	}
	get defined() {
		return defined;
	}
	get(index: number) {
		const object = defined[index];
		if (!object) {
			if (DEVELOPMENT) {
				console.error(`Missing localization index ${index}`);
				return '<MISSING LOCALIZATION>';
			}
			return '';
		}

		const key = this.lang;

		if (!key)
			return object.default;

		return object[key.full] || object[key.short] || object.default;
	}
	static getDefault(index: number) {
		const object = defined[index];
		return object ? object.default : '';
	}
	static getDefinitions(index: number): string[] {
		const object = defined[index];
		if (!object) {
			if (DEVELOPMENT) {
				console.error(`Missing localization index ${index}`);
			}
			return [''];
		}
		return Object.values(object) as string[];
	}
	getDefinitions(index: number) {
		return DefinedLocalization.getDefinitions(index);
	}

	setLang(fullLang?: string | null) { // eg en-US
		if (!fullLang) {
			if (!SERVER && typeof window !== 'undefined' && window.navigator && window.navigator.language) {
				this.lang = this.getLangObject(window.navigator.language);
			} else {
				this.lang = undefined;
			}
			return;
		}
		fullLang = fullLang.toLowerCase();
		this.lang = this.getLangObject(fullLang);
	}
	private getClientLang(clientLang: ClientLang): Lang {
		if (SERVER) {
			if (clientLang.language && clientLang.language.lang) {
				return this.getLangObject(clientLang.language.lang);
			} else {
				return this.getLangObject(clientLang.country);
			}
		}
		return {
			full: 'en',
			short: 'en',
		};
	}
	private getLangObject(fullLang?: string) {
		fullLang = fullLang ? fullLang.toLowerCase() : 'en';
		const lang: Lang = {
			full: fullLang,
			short: fullLang.split('-')[0]
		};
		if (isRussianSpeaking(lang.short)) {
			lang.full = 'ru';
			lang.short = 'ru';
		} else if (isPortugueseSpeaking(lang.short)) {
			lang.full = 'pt';
			lang.short = 'pt';
		} else if (isSpanishSpeaking(lang.short)) {
			lang.full = 'sp';
			lang.short = 'sp';
		}
		return lang;
	}
	get currentLang() {
		return this.lang;
	}
	getLangKeys() {
		if (this.lang) {
			return [this.lang!.full, this.lang!.short, 'default'];
		}
		return 'default';
	}
}
