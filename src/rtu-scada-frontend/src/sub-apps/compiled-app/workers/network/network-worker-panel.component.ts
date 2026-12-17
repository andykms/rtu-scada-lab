import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EWorkerBlockType } from '../../../../../../electron/types/workers/worker-block-types.type';
import type { TEditableBlock } from '../../../contrustor-app/project/create-block-forms/shared/create-block-dialog.model';
import type { ICompiledFeedEvent } from '../../../../libraries/compiled-app-state/compiled-app-event.type';
import { LanguageProvider } from '../../../../libraries/language/language.directive';
import { PaperText } from '../../../../paper-ui/base/text/text.directive';
import { CompiledEventFeedComponent } from '../../shared/event-feed/event-feed.component';
import { CompiledConnectionEditorComponent } from './connection-editor/connection-editor.component';

/** Shared runtime shell for network workers: connection controls + live feed. */
@Component({
  selector: 'compiled-network-worker-panel',
  templateUrl: './network-worker-panel.component.html',
  styleUrls: ['./network-worker-panel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PaperText,
    CompiledConnectionEditorComponent,
    CompiledEventFeedComponent,
  ],
})
export class CompiledNetworkWorkerPanelComponent extends LanguageProvider {
  readonly block = input.required<TEditableBlock>();
  readonly blockType = input.required<EWorkerBlockType>();
  readonly events = input<ICompiledFeedEvent[]>([]);
  readonly title = input('');
}
