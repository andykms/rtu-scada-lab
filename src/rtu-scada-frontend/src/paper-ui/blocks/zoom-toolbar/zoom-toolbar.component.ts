import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PaperButton } from '../../base/button/button.directive';

@Component({
  selector: 'paper-zoom-toolbar',
  templateUrl: './zoom-toolbar.component.html',
  styleUrls: ['./zoom-toolbar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperButton],
})
export class PaperZoomToolbar {
  readonly resetLabel = input('Сбросить масштаб');
  readonly isZoomed = input(false);

  readonly zoomIn = output<void>();
  readonly zoomOut = output<void>();
  readonly resetZoom = output<void>();
}
