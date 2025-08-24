import { Component } from '@angular/core';
import { definedLocalization } from '../../../client/gameUtils';
import * as lang from '../../../client/localization/langApp';
import { faGlobe } from '../../../generated/fa-icons';

@Component({
	selector: 'article-button',
	templateUrl: 'article-button.pug',
	styleUrls: ['article-button.scss'],
})
export class ArticleButton {
	readonly lang = lang;
	readonly globe = faGlobe;
	constructor() {}

	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
