import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { fill } from 'lodash';
import { PonyInfo } from '../../../common/interfaces/interfaces';
import { CM_SIZE } from '../../../common/constants';
import { faTrash, faEraser, faPaintbrush, faEyeDropper } from '../../../client/icons';
import { definedLocalization } from '../../../client/gameUtils';
import * as lang from '../../../client/localization/langApp';

export interface ButtMarkEditorState {
	brushType: string;
	brush: string;
}

@Component({
	selector: 'butt-mark-editor',
	templateUrl: 'butt-mark-editor.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ButtMarkEditor {
	readonly lang = lang;
	readonly trashIcon = faTrash;
	readonly eraserIcon = faEraser;
	readonly eyeDropperIcon = faEyeDropper;
	readonly paintBrushIcon = faPaintbrush;
	readonly cmSize = CM_SIZE;
	@Input() info!: PonyInfo;
	@Input() state = {
		brushType: 'brush',
		brush: 'orange',
	};
	clearCM() {
		fill(this.info.cm!, '');
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
