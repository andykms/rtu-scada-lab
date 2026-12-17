import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';

export interface ICompiledMediaPreview {
  dataUrl?: string;
  mimeType?: string;
  fileName?: string;
}

@Component({
  selector: 'compiled-media-panel',
  templateUrl: './media-panel.component.html',
  styleUrls: ['./media-panel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText],
})
export class CompiledMediaPanelComponent extends LanguageProvider {
  readonly media = input<ICompiledMediaPreview | null>(null);
}
