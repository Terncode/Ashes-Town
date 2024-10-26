import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
	providedIn: 'root'
})
export class VisibilityChange implements OnDestroy {
	onHidden = new Subject<boolean>();
	onFocusLost = new Subject<boolean>();
	private visibilityHandler: () => void;
	private focusHandler: () => void;
	private blurHandler: () => void;

	constructor(private ngZone: NgZone) {
	  this.visibilityHandler = () => {
			this.ngZone.run(() => this.onHidden.next(!document.hidden));
	  };
	  this.focusHandler = () => {
			this.ngZone.run(() => this.onFocusLost.next(false));
	  };
	  this.blurHandler = () => {
			this.ngZone.run(() => this.onFocusLost.next(true));
	  };

	  document.addEventListener('visibilitychange', this.visibilityHandler);
	  window.addEventListener('focus', this.focusHandler);
	  window.addEventListener('blur', this.blurHandler);
	}

	ngOnDestroy() {
	  document.removeEventListener('visibilitychange', this.visibilityHandler);
	  window.removeEventListener('focus', this.focusHandler);
	  window.removeEventListener('blur', this.blurHandler);
	}
}
