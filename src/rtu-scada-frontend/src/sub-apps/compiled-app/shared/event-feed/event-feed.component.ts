import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import type { ICompiledFeedEvent } from '../../../../libraries/compiled-app-state/compiled-app-event.type';
import { LanguageProvider } from '../../../../libraries/language/language.directive';
import { PaperText } from '../../../../paper-ui/base/text/text.directive';

@Component({
  selector: 'compiled-event-feed',
  templateUrl: './event-feed.component.html',
  styleUrls: ['./event-feed.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, DatePipe],
})
export class CompiledEventFeedComponent extends LanguageProvider {
  readonly events = input.required<ICompiledFeedEvent[]>();
  readonly emptyLabel = input('—');
}
