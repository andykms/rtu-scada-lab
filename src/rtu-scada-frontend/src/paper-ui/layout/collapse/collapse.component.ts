import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';
import { PaperIcon } from '../../icons/icon.component';
import { PAPER_ICONS } from '../../icons/icons';
import { PaperText } from '../../base/text/text.directive';

@Component({
  selector: 'paper-collapse',
  templateUrl: './collapse.component.html',
  styleUrls: ['./collapse.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperIcon, PaperText],
})
export class PaperCollapse {
  readonly title = input('');
  readonly expanded = model(false);

  readonly paperIcons = PAPER_ICONS;

  toggle(): void {
    this.expanded.update((value) => !value);
  }
}
