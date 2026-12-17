import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { EWorkerBlockType } from '../../../../../../electron/types/workers/worker-block-types.type';
import { EWorkerStatus } from '../../../../../../electron/types/workers/worker-statuses.type';
import type { IWorkerStatusInfo } from '../../../../types/electron/electron-api.type';
import { LanguageProvider } from '../../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../../libraries/compiled-app-state/compiled-app-state.service';
import { PaperText } from '../../../../paper-ui/base/text/text.directive';
import { PaperInput } from '../../../../paper-ui/base/input/input.directive';
import { PaperTextfield } from '../../../../paper-ui/base/textfield/textfield.component';
import { PaperLabel } from '../../../../paper-ui/base/label/label.directive';
import { PaperSelectList } from '../../../../paper-ui/base/select-list/select-list.component';
import { workerBlockTypeLabelKey, workerStatusLabelKey } from '../../shared/worker-status.util';
import { CompiledWorkerCardComponent } from '../worker-card/worker-card.component';

const FILTER_ALL = 'all';

@Component({
  selector: 'compiled-app-workers-list',
  templateUrl: './workers-list.component.html',
  styleUrls: ['./workers-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PaperText,
    PaperInput,
    PaperTextfield,
    PaperLabel,
    PaperSelectList,
    CompiledWorkerCardComponent,
  ],
})
export class CompiledWorkersListComponent extends LanguageProvider {
  private readonly router = inject(Router);
  readonly state = inject(CompiledAppStateService);

  /** When true (home embed), hide page title and optionally trim filters. */
  readonly embedded = input(false);
  readonly workers = input<IWorkerStatusInfo[] | null>(null);
  readonly showFilters = input(true);

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly typeControl = new FormControl<string>(FILTER_ALL, {
    nonNullable: true,
  });
  readonly statusControl = new FormControl<string>(FILTER_ALL, {
    nonNullable: true,
  });

  private readonly search = toSignal(
    this.searchControl.valueChanges.pipe(startWith(this.searchControl.value)),
    { initialValue: '' },
  );
  private readonly typeFilter = toSignal(
    this.typeControl.valueChanges.pipe(startWith(this.typeControl.value)),
    { initialValue: FILTER_ALL },
  );
  private readonly statusFilter = toSignal(
    this.statusControl.valueChanges.pipe(startWith(this.statusControl.value)),
    { initialValue: FILTER_ALL },
  );

  readonly typeVariants = computed(() => [
    FILTER_ALL,
    ...Object.values(EWorkerBlockType),
  ]);

  readonly statusVariants = computed(() => [
    FILTER_ALL,
    String(EWorkerStatus.STOPPED),
    String(EWorkerStatus.READY),
    String(EWorkerStatus.PROCESSES),
    String(EWorkerStatus.CRASH),
    String(EWorkerStatus.INITIALIZES),
  ]);

  readonly sourceWorkers = computed(
    () => this.workers() ?? this.state.workers(),
  );

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const type = this.typeFilter();
    const status = this.statusFilter();
    return this.sourceWorkers().filter((w) => {
      if (type !== FILTER_ALL && w.blockType !== type) {
        return false;
      }
      if (status !== FILTER_ALL && String(w.status) !== status) {
        return false;
      }
      if (!q) {
        return true;
      }
      const typeLabel = this.blockTypeLabel(w.blockType).toLowerCase();
      return (
        w.blockName.toLowerCase().includes(q) ||
        String(w.blockId).includes(q) ||
        w.blockType.toLowerCase().includes(q) ||
        typeLabel.includes(q)
      );
    });
  });

  constructor() {
    super();
    effect(() => {
      this.labels();
      this.typeControl.setValue(this.typeControl.value, { emitEvent: false });
      this.statusControl.setValue(this.statusControl.value, { emitEvent: false });
    });
  }

  readonly resolveTypeLabel = (value: string | null): string => {
    if (value == null || value === FILTER_ALL) {
      return this.labels().compileAll;
    }
    return this.blockTypeLabel(value as EWorkerBlockType);
  };

  blockTypeLabel(type: EWorkerBlockType): string {
    const key = workerBlockTypeLabelKey(type);
    return (this.labels() as Record<string, string>)[key] ?? type;
  }

  readonly resolveStatusLabel = (value: string | null): string => {
    if (value == null || value === FILTER_ALL) {
      return this.labels().compileAll;
    }
    const status = Number(value) as EWorkerStatus;
    const key = workerStatusLabelKey(status);
    return (this.labels() as Record<string, string>)[key] ?? String(status);
  };

  openWorker(blockId: number): void {
    void this.router.navigate(['/compile', 'workers', blockId], {
      queryParamsHandling: 'preserve',
    });
  }
}
