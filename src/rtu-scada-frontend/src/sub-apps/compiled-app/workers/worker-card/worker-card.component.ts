import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EWorkerBlockType } from '../../../../../../electron/types/workers/worker-block-types.type';
import { EWorkerStatus } from '../../../../../../electron/types/workers/worker-statuses.type';
import type { IWorkerStatusInfo } from '../../../../types/electron/electron-api.type';
import { LanguageProvider } from '../../../../libraries/language/language.directive';
import { PaperText } from '../../../../paper-ui/base/text/text.directive';
import { PaperCard } from '../../../../paper-ui/layout/card/card.directive';
import { PaperIcon } from '../../../../paper-ui/icons/icon.component';
import {
  workerBlockTypeIcon,
  workerBlockTypeLabelKey,
  workerStatusClass,
  workerStatusLabelKey,
} from '../../shared/worker-status.util';

@Component({
  selector: 'compiled-worker-card',
  templateUrl: './worker-card.component.html',
  styleUrls: ['./worker-card.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, PaperCard, PaperIcon],
})
export class CompiledWorkerCardComponent extends LanguageProvider {
  readonly worker = input.required<IWorkerStatusInfo>();
  readonly open = output<number>();

  blockTypeLabel(type: EWorkerBlockType): string {
    const key = workerBlockTypeLabelKey(type);
    return (this.labels() as Record<string, string>)[key] ?? type;
  }

  blockTypeIcon(type: EWorkerBlockType): string {
    return workerBlockTypeIcon(type);
  }

  statusLabel(status: EWorkerStatus): string {
    const key = workerStatusLabelKey(status);
    return (this.labels() as Record<string, string>)[key] ?? String(status);
  }

  statusClass(status: EWorkerStatus): string {
    return workerStatusClass(status);
  }

  onOpen(): void {
    this.open.emit(this.worker().blockId);
  }
}
