import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { BaseComponent } from '../../base.directive';
import type { PaperSizes } from '../features';

export type PaperLoaderColor = 'primary' | 'secondary' | 'ok';

@Component({
  selector: 'paper-loader',
  templateUrl: './loader.component.html',
  styleUrls: ['./loader.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  host: {
    class: 'paper-loader',
    '[class.paper-loader_s]': 'resolvedSize() === "s"',
    '[class.paper-loader_m]': 'resolvedSize() === "m"',
    '[class.paper-loader_l]': 'resolvedSize() === "l"',
    '[class.paper-loader_primary]': 'type() === "primary"',
    '[class.paper-loader_secondary]': 'type() === "secondary"',
    '[class.paper-loader_ok]': 'type() === "ok"',
    '[attr.aria-busy]': 'true',
    role: 'status',
  },
})
export class PaperLoader extends BaseComponent {
  readonly type = input<PaperLoaderColor>('primary');

  /** Visual sizes: s (also xs), m, l (also xl). */
  readonly resolvedSize = computed<'s' | 'm' | 'l'>(() => {
    const size: PaperSizes = this.size();
    if (size === 'xs' || size === 's') {
      return 's';
    }
    if (size === 'xl' || size === 'l') {
      return 'l';
    }
    return 'm';
  });
}
