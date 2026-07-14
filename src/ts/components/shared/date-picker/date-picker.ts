import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { times, formatISODate, parseISODate, createValidBirthDate } from '../../../common/utils';
import { getLocale } from '../../../client/clientUtils';
import * as lang from './../../../client/localization/langCommon';
import { definedLocalization } from '../../../client/gameUtils';
import { lMonthsName } from '../../../client/localization/langApp';
import { SettingsService } from '../../services/settingsService';


@Component({
	selector: 'date-picker',
	templateUrl: 'date-picker.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class DatePicker {
	readonly lang = lang;
	readonly days = times(31, i => i + 1);
	readonly years: number[] = [];
	readonly months: string[];
	day = 0;
	month = 0;
	year = 0;
	@Output() dateChange = new EventEmitter<string | undefined>();
	constructor(settings: SettingsService) {
		this.months = getMonthNames(settings.account.language || '');
		const minYear = 1914;
		const maxYear = (new Date()).getFullYear() - 6;

		for (let year = maxYear; year >= minYear; year--) {
			this.years.push(year);
		}
	}
	@Input() get date() {
		const date = createValidBirthDate(this.day, this.month, this.year);
		return date && formatISODate(date);
	}
	set date(value) {
		if (value) {
			const { day, month, year } = parseISODate(value);
			this.day = day;
			this.month = month;
			this.year = year;
		}
	}
	change() {
		this.dateChange.emit(this.date);
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}

function getMonthNames(lang?: string) {
	try {
		if (!lang) {
			const format = new Intl.DateTimeFormat(getLocale(), { month: 'long' });
			return times(12, i => {
				const date = new Date(514800000);
				date.setMonth(i);
				return format.format(date);
			});
		}
		return lMonthsName.map(l => definedLocalization.get(l));
	} catch {
		return lMonthsName.map(l => definedLocalization.get(l));
	}
}
