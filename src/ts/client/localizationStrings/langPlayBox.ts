import { definedLocalization } from '../gameUtils';

// Localization for file
// .src\ts\components\shared\play-box\play-box.ts

export const lAudioFiledToLoad = definedLocalization.define({
	default: 'Audio files have failed to load. You won\'t be able to hear all the sounds.',
	// ru: '',
});

export const lAudioIsStillBeingLoading = definedLocalization.define({
	default: 'Your game is still loading audio files! You can play but you won\'t be able to hear sounds until they are loaded.',
	// ru: '',
});

export const lNotSupportingAnyAudioType = definedLocalization.define({
	default: 'Your browser does not fully support audio! Please update or use different browser to get full audio support!',
	// ru: '',
});
