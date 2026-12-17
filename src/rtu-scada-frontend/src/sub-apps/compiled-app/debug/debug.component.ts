import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { CompiledEventFeedComponent } from '../shared/event-feed/event-feed.component';

@Component({
  selector: 'compiled-app-debug',
  templateUrl: './debug.component.html',
  styleUrls: ['./debug.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, CompiledEventFeedComponent],
})
export class CompiledDebugComponent extends LanguageProvider {
  readonly state = inject(CompiledAppStateService);
}
