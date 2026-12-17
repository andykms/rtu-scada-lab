import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';
import { CompiledEventFeedComponent } from '../../../shared/event-feed/event-feed.component';
import type { ICompiledFeedEvent } from '../../../../../libraries/compiled-app-state/compiled-app-event.type';

/** Runtime view for converter workers — event stream of converted payloads. */
@Component({
  selector: 'compiled-converter-panel',
  templateUrl: './converter-panel.component.html',
  styleUrls: ['./converter-panel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, CompiledEventFeedComponent],
})
export class CompiledConverterPanelComponent extends LanguageProvider {
  readonly events = input<ICompiledFeedEvent[]>([]);
}
