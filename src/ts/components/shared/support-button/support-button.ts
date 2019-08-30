import { Component } from '@angular/core';
import { Model } from '../../services/model';

@Component({
  selector: 'support-button',
  templateUrl: 'support-button.pug',
  styleUrls: ['support-button.scss'],
})
export class SupportButton {
  constructor(private model: Model) {
  }
  get supporter() {
    return this.model.supporter;
  }
}
