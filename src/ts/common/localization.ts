export interface Language {
	iso: string;
	lang: string;
}

export interface LocalizedText {
	text: string;
	textRu?: string;
}

export const spanishSpeaking = ['AR', 'ES', 'MX', 'CO', 'PE', 'VE', 'CL', 'EC', 'GT', 'CU',
	'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PR', 'PA', 'UY', 'GQ'];

export const portugueseSpeaking = ['BR', 'PT', 'AO', 'MZ', 'GW', 'TL', 'CV', 'ST'];

export const russianSpeaking = ['RU', 'UA', 'BY', 'KZ', 'KG', 'MD', 'UZ', 'TJ', 'TM'];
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

export function getLocalizedString(source: LocalizedText, clientLang?: ClientLang) {
	let lang = 'EN';
	if (clientLang) {
		if (clientLang.language) {
			lang = clientLang.language.iso;
		} else {
			lang = clientLang.country.toUpperCase();
		}
	} else if (!SERVER && window && window.navigator && typeof window.navigator.language === 'string') {
		lang = (window.navigator.language.split('-')[0] || 'EN').toUpperCase();
	}

	if (source.textRu && isRussianSpeaking(lang)) {
		return source.textRu;
	}

	return source.text;
}
