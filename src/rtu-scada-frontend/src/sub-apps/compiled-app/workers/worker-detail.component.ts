import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import type { IGraphBlock } from '../../../../../electron/types/blocks/internal-blocks/graphs/graphs.type';
import type { IInteractionBlock } from '../../../../../electron/types/blocks/internal-blocks/interaction/interaction.type';
import { EWorkerBlockType } from '../../../../../electron/types/workers/worker-block-types.type';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { PaperButton } from '../../../paper-ui/base/button/button.directive';
import { CompiledEventFeedComponent } from '../shared/event-feed/event-feed.component';
import { findBlockInProject } from '../shared/find-block.util';
import {
  canReconnectType,
  isNetworkWorkerType,
  workerBlockTypeLabelKey,
  workerStatusClass,
  workerStatusLabelKey,
} from '../shared/worker-status.util';
import { CompiledWorkerParamsComponent } from './params/worker-params.component';
import { CompiledConnectionEditorComponent } from './network/connection-editor/connection-editor.component';
import { CompiledInteractionPanelComponent } from './internal/interaction/interaction-panel.component';
import { CompiledGraphsPanelComponent } from './internal/graphs/graphs-panel.component';
import { CompiledIndicatorsPanelComponent } from './internal/indicators/indicators-panel.component';
import { CompiledMediaPanelComponent } from './internal/media/media-panel.component';
import { CompiledConverterPanelComponent } from './internal/converter/converter-panel.component';
import { CompiledTcpClientPanelComponent } from './network/tcp-client/tcp-client-panel.component';
import { CompiledTcpServerPanelComponent } from './network/tcp-server/tcp-server-panel.component';
import { CompiledMqttClientPanelComponent } from './network/mqtt-client/mqtt-client-panel.component';
import { CompiledHttpClientPanelComponent } from './network/http-client/http-client-panel.component';
import { CompiledModbusTcpPanelComponent } from './network/modbus-tcp/modbus-tcp-panel.component';
import { CompiledModbusRtuPanelComponent } from './network/modbus-rtu/modbus-rtu-panel.component';
import { CompiledComPanelComponent } from './network/com/com-panel.component';
import { CompiledDatabasePanelComponent } from './network/database/database-panel.component';

type TTab = 'special' | 'data' | 'params';

@Component({
  selector: 'compiled-app-worker-detail',
  templateUrl: './worker-detail.component.html',
  styleUrls: ['./worker-detail.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PaperText,
    PaperButton,
    CompiledEventFeedComponent,
    CompiledWorkerParamsComponent,
    CompiledConnectionEditorComponent,
    CompiledInteractionPanelComponent,
    CompiledGraphsPanelComponent,
    CompiledIndicatorsPanelComponent,
    CompiledMediaPanelComponent,
    CompiledConverterPanelComponent,
    CompiledTcpClientPanelComponent,
    CompiledTcpServerPanelComponent,
    CompiledMqttClientPanelComponent,
    CompiledHttpClientPanelComponent,
    CompiledModbusTcpPanelComponent,
    CompiledModbusRtuPanelComponent,
    CompiledComPanelComponent,
    CompiledDatabasePanelComponent,
  ],
})
export class CompiledWorkerDetailComponent extends LanguageProvider {
  private readonly route = inject(ActivatedRoute);
  readonly state = inject(CompiledAppStateService);

  readonly EWorkerBlockType = EWorkerBlockType;

  readonly blockId = toSignal(
    this.route.paramMap.pipe(map((p) => Number(p.get('id')))),
    { initialValue: Number(this.route.snapshot.paramMap.get('id')) },
  );

  readonly tab = signal<TTab>('data');

  readonly worker = computed(
    () => this.state.workers().find((w) => w.blockId === this.blockId()) ?? null,
  );

  readonly resolved = computed(() =>
    findBlockInProject(this.state.project(), this.blockId()),
  );

  readonly hasSpecialTab = computed(() => {
    const type = this.worker()?.blockType ?? this.resolved()?.blockType;
    return (
      type === EWorkerBlockType.GRAPHS ||
      type === EWorkerBlockType.INDICATORS ||
      type === EWorkerBlockType.MEDIA ||
      type === EWorkerBlockType.INTERACTION ||
      type === EWorkerBlockType.CONVERTER
    );
  });

  readonly isNetwork = computed(() => {
    const type = this.worker()?.blockType ?? this.resolved()?.blockType;
    return type != null && isNetworkWorkerType(type);
  });

  readonly activeTab = computed<TTab>(() => {
    if (this.hasSpecialTab() && this.tab() === 'special') {
      return 'special';
    }
    return this.tab() === 'special' ? 'data' : this.tab();
  });

  readonly events = computed(() =>
    this.state.blockEvents().filter((e) => e.blockId === this.blockId()),
  );

  readonly indicatorValue = computed(() => {
    const last = this.events()[0];
    return (last?.data as { value?: string })?.value ?? last?.message ?? '—';
  });

  readonly indicatorPreviousValue = computed(() => {
    const previous = this.events()[1];
    if (!previous) {
      return null;
    }
    return (
      (previous.data as { value?: string })?.value ?? previous.message ?? null
    );
  });

  readonly mediaEvent = computed(() => {
    const last = this.events().find(
      (e) => !!(e.data as { dataUrl?: string })?.dataUrl,
    );
    return (
      (last?.data as {
        dataUrl?: string;
        mimeType?: string;
        fileName?: string;
      }) ?? null
    );
  });

  readonly interactionBlock = computed(
    () => this.resolved()?.block as IInteractionBlock | undefined,
  );

  readonly graphBlock = computed(
    () => this.resolved()?.block as IGraphBlock | undefined,
  );

  constructor() {
    super();
    queueMicrotask(() => {
      if (this.hasSpecialTab()) {
        this.tab.set('special');
      }
    });
  }

  statusLabel(): string {
    const status = this.worker()?.status;
    if (status == null) {
      return '';
    }
    const key = workerStatusLabelKey(status);
    return (this.labels() as Record<string, string>)[key] ?? '';
  }

  blockTypeLabel(): string {
    const type = this.worker()?.blockType;
    if (type == null) {
      return '';
    }
    const key = workerBlockTypeLabelKey(type);
    return (this.labels() as Record<string, string>)[key] ?? type;
  }

  statusClass(): string {
    const status = this.worker()?.status;
    return status == null ? '' : workerStatusClass(status);
  }

  setTab(tab: TTab): void {
    this.tab.set(tab);
  }

  reconnect(): void {
    const w = this.worker();
    if (!w || !canReconnectType(w.blockType)) {
      return;
    }
    void this.state.reconnectWorker(w.blockType, w.blockId);
  }

  showReconnect(): boolean {
    const w = this.worker();
    return !!w && canReconnectType(w.blockType);
  }

  specialTitle(): string {
    const type = this.worker()?.blockType;
    const labels = this.labels();
    if (type === EWorkerBlockType.GRAPHS) return labels.graphs;
    if (type === EWorkerBlockType.INDICATORS) return labels.indicators;
    if (type === EWorkerBlockType.MEDIA) return labels.media;
    if (type === EWorkerBlockType.INTERACTION) return labels.interaction;
    if (type === EWorkerBlockType.CONVERTER) return labels.converter;
    return '';
  }
}
