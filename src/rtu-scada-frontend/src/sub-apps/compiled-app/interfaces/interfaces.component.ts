import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { EWorkerBlockType } from '../../../../../electron/types/workers/worker-block-types.type';
import { EWorkerStatus } from '../../../../../electron/types/workers/worker-statuses.type';
import type { IInteractionBlock } from '../../../../../electron/types/blocks/internal-blocks/interaction/interaction.type';
import type { IGraphBlock } from '../../../../../electron/types/blocks/internal-blocks/graphs/graphs.type';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import type { ICompiledFeedEvent } from '../../../libraries/compiled-app-state/compiled-app-event.type';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { PaperCard } from '../../../paper-ui/layout/card/card.directive';
import { PaperButton } from '../../../paper-ui/base/button/button.directive';
import { PaperInput } from '../../../paper-ui/base/input/input.directive';
import { PaperTextfield } from '../../../paper-ui/base/textfield/textfield.component';
import { PaperLabel } from '../../../paper-ui/base/label/label.directive';
import { PaperSelectList } from '../../../paper-ui/base/select-list/select-list.component';
import { findBlockInProject } from '../shared/find-block.util';
import {
  workerStatusClass,
  workerStatusLabelKey,
} from '../shared/worker-status.util';
import { CompiledGraphsPanelComponent } from '../workers/internal/graphs/graphs-panel.component';
import { CompiledIndicatorsPanelComponent } from '../workers/internal/indicators/indicators-panel.component';
import { CompiledMediaPanelComponent } from '../workers/internal/media/media-panel.component';
import { CompiledInteractionPanelComponent } from '../workers/internal/interaction/interaction-panel.component';

const FILTER_ALL = 'all';

const INTERFACE_TYPES: EWorkerBlockType[] = [
  EWorkerBlockType.GRAPHS,
  EWorkerBlockType.INDICATORS,
  EWorkerBlockType.MEDIA,
  EWorkerBlockType.INTERACTION,
];

@Component({
  selector: 'compiled-app-interfaces',
  templateUrl: './interfaces.component.html',
  styleUrls: ['./interfaces.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PaperText,
    PaperCard,
    PaperButton,
    PaperInput,
    PaperTextfield,
    PaperLabel,
    PaperSelectList,
    CompiledGraphsPanelComponent,
    CompiledIndicatorsPanelComponent,
    CompiledMediaPanelComponent,
    CompiledInteractionPanelComponent,
  ],
})
export class CompiledInterfacesComponent extends LanguageProvider {
  private readonly router = inject(Router);
  readonly state = inject(CompiledAppStateService);
  readonly EWorkerBlockType = EWorkerBlockType;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly typeControl = new FormControl<string>(FILTER_ALL, {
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

  readonly typeVariants = computed(() => [FILTER_ALL, ...INTERFACE_TYPES]);

  readonly interfaceWorkers = computed(() => {
    const q = this.search().trim().toLowerCase();
    const type = this.typeFilter();
    return this.state.workers().filter((w) => {
      if (!INTERFACE_TYPES.includes(w.blockType)) {
        return false;
      }
      if (type !== FILTER_ALL && w.blockType !== type) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        w.blockName.toLowerCase().includes(q) ||
        String(w.blockId).includes(q) ||
        w.blockType.toLowerCase().includes(q)
      );
    });
  });

  readonly indicatorWorkers = computed(() =>
    this.interfaceWorkers().filter(
      (w) => w.blockType === EWorkerBlockType.INDICATORS,
    ),
  );

  readonly graphWorkers = computed(() =>
    this.interfaceWorkers().filter(
      (w) => w.blockType === EWorkerBlockType.GRAPHS,
    ),
  );

  readonly interactionWorkers = computed(() =>
    this.interfaceWorkers().filter(
      (w) => w.blockType === EWorkerBlockType.INTERACTION,
    ),
  );

  readonly mediaWorkers = computed(() =>
    this.interfaceWorkers().filter(
      (w) => w.blockType === EWorkerBlockType.MEDIA,
    ),
  );

  constructor() {
    super();
    effect(() => {
      this.labels();
      this.typeControl.setValue(this.typeControl.value, { emitEvent: false });
    });
  }

  readonly resolveTypeLabel = (value: string | null): string => {
    if (value == null || value === FILTER_ALL) {
      return this.labels().compileAll;
    }
    const labels = this.labels();
    switch (value) {
      case EWorkerBlockType.GRAPHS:
        return labels.graphs;
      case EWorkerBlockType.INDICATORS:
        return labels.indicators;
      case EWorkerBlockType.MEDIA:
        return labels.media;
      case EWorkerBlockType.INTERACTION:
        return labels.interaction;
      default:
        return value;
    }
  };

  statusLabel(status: EWorkerStatus): string {
    const key = workerStatusLabelKey(status);
    return (this.labels() as Record<string, string>)[key] ?? '';
  }

  statusClass(status: EWorkerStatus): string {
    return workerStatusClass(status);
  }

  open(blockId: number): void {
    void this.router.navigate(['/compile', 'workers', blockId], {
      queryParamsHandling: 'preserve',
    });
  }

  interactionBlock(blockId: number): IInteractionBlock | null {
    const resolved = findBlockInProject(this.state.project(), blockId);
    return (resolved?.block as IInteractionBlock | undefined) ?? null;
  }

  graphBlock(blockId: number): IGraphBlock | null {
    const resolved = findBlockInProject(this.state.project(), blockId);
    return (resolved?.block as IGraphBlock | undefined) ?? null;
  }

  blockEvents(blockId: number): ICompiledFeedEvent[] {
    return this.state.blockEvents().filter((e) => e.blockId === blockId);
  }

  latestValue(blockId: number): string {
    const event = this.state.blockEvents().find((e) => e.blockId === blockId);
    if (!event) {
      return '—';
    }
    const data = event.data as { value?: string } | undefined;
    return data?.value ?? event.message ?? '—';
  }

  previousValue(blockId: number): string | null {
    const events = this.state.blockEvents().filter((e) => e.blockId === blockId);
    const previous = events[1];
    if (!previous) {
      return null;
    }
    const data = previous.data as { value?: string } | undefined;
    return data?.value ?? previous.message ?? null;
  }

  mediaPreview(blockId: number): {
    dataUrl?: string;
    mimeType?: string;
    fileName?: string;
  } | null {
    const event = this.state.blockEvents().find((e) => {
      if (e.blockId !== blockId) {
        return false;
      }
      return !!(e.data as { dataUrl?: string })?.dataUrl;
    });
    return (
      (event?.data as {
        dataUrl?: string;
        mimeType?: string;
        fileName?: string;
      }) ?? null
    );
  }
}
