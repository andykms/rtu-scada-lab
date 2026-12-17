import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { EGraphType } from '../../../../../../../electron/types/blocks/internal-blocks/graphs/graph-type';
import type { IGraphBlock } from '../../../../../../../electron/types/blocks/internal-blocks/graphs/graphs.type';
import type { ICompiledFeedEvent } from '../../../../../libraries/compiled-app-state/compiled-app-event.type';
import { CompiledAppStateService } from '../../../../../libraries/compiled-app-state/compiled-app-state.service';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import { findBlockInProject } from '../../../shared/find-block.util';
import {
  PaperChart,
  type IPaperChartSeries,
  type TPaperChartXAxisMode,
} from '../../../../../paper-ui/blocks/chart/chart.component';
import { PaperInput } from '../../../../../paper-ui/base/input/input.directive';
import { PaperTextfield } from '../../../../../paper-ui/base/textfield/textfield.component';
import { PaperLabel } from '../../../../../paper-ui/base/label/label.directive';
import { PaperSelectList } from '../../../../../paper-ui/base/select-list/select-list.component';
import { PaperCollapse } from '../../../../../paper-ui/layout/collapse/collapse.component';
import { PaperCard } from '../../../../../paper-ui/layout/card/card.directive';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';

const X_AXIS_TIME = 'time';
const X_AXIS_INDEX = 'index';

interface IGraphPointPayload {
  value?: string;
  sourceBlockId?: number;
  timestamp?: string | number | Date;
  blockName?: string;
}

@Component({
  selector: 'compiled-graphs-panel',
  templateUrl: './graphs-panel.component.html',
  styleUrls: ['./graphs-panel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PaperChart,
    PaperInput,
    PaperTextfield,
    PaperLabel,
    PaperSelectList,
    PaperCollapse,
    PaperCard,
    PaperText,
  ],
})
export class CompiledGraphsPanelComponent extends LanguageProvider {
  private readonly state = inject(CompiledAppStateService);

  readonly title = input('');
  readonly graphBlock = input<IGraphBlock | null>(null);
  readonly events = input<ICompiledFeedEvent[]>([]);
  /** Fallback when block config is not passed. */
  readonly graphType = input<EGraphType>(EGraphType.LINE);

  readonly xAxisControl = new FormControl<string>(X_AXIS_INDEX, {
    nonNullable: true,
  });

  private readonly xAxisMode = toSignal(
    this.xAxisControl.valueChanges.pipe(startWith(this.xAxisControl.value)),
    { initialValue: X_AXIS_INDEX as TPaperChartXAxisMode },
  );

  readonly resolvedType = computed(
    () => this.graphBlock()?.graphType ?? this.graphType(),
  );

  readonly isLine = computed(() => this.resolvedType() === EGraphType.LINE);

  readonly xAxisVariants = computed(() => [X_AXIS_TIME, X_AXIS_INDEX]);

  readonly chartSeries = computed((): IPaperChartSeries[] => {
    const block = this.graphBlock();
    const events = [...this.events()]
      .filter((e) => (e.data as IGraphPointPayload | undefined)?.value != null)
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-80);

    const sources = block?.lineConfig?.sources ?? [];
    if (this.isLine() && sources.length > 0) {
      return sources.map((source) => {
        const points = events.filter((e) => {
          const data = e.data as IGraphPointPayload;
          return data.sourceBlockId === source.sourceBlockId;
        });
        return {
          label: this.sourceBlockName(source.sourceBlockId),
          unit: source.unit,
          values: points.map((e) => parseGraphNumber((e.data as IGraphPointPayload).value)),
          timestamps: points.map((e) => pointTimestamp(e)),
        };
      });
    }

    // Bar / histogram / single unnamed series
    if (block?.barConfig?.columns?.length) {
      return block.barConfig.columns.map((column) => {
        const points = events.filter((e) => {
          const data = e.data as IGraphPointPayload;
          return data.sourceBlockId === column.sourceBlockId;
        });
        return {
          label: column.columnName || String(column.sourceBlockId),
          values: points.map((e) =>
            parseGraphNumber((e.data as IGraphPointPayload).value),
          ),
          timestamps: points.map((e) => pointTimestamp(e)),
        };
      });
    }

    return [
      {
        label: this.title() || 'value',
        values: events.map((e) =>
          parseGraphNumber((e.data as IGraphPointPayload).value),
        ),
        timestamps: events.map((e) => pointTimestamp(e)),
        unit: sources[0]?.unit ?? null,
      },
    ];
  });

  readonly yUnit = computed(() => {
    const units = this.chartSeries()
      .map((s) => s.unit?.trim())
      .filter((u): u is string => !!u);
    return [...new Set(units)].join(' / ') || null;
  });

  readonly xAxisTitle = computed(() => {
    if (!this.isLine()) {
      return '';
    }
    return this.xAxisMode() === X_AXIS_TIME
      ? this.labels().compileGraphXAxisTime
      : this.labels().compileGraphXAxisIndex;
  });

  readonly yAxisTitle = computed(() => {
    const unit = this.yUnit();
    if (!unit) {
      return this.labels().graphUnit;
    }
    return `${this.labels().graphUnit}, ${unit}`;
  });

  readonly chartStats = computed((): IGraphStatCard[] => {
    const values = this.chartSeries()
      .flatMap((series) => series.values)
      .filter((value) => Number.isFinite(value));
    const stats = computeGraphStats(values);
    const labels = this.labels();

    return [
      { key: 'count', label: labels.compileGraphStatCount, value: formatStat(stats.count, 0) },
      { key: 'mean', label: labels.compileGraphStatMean, value: formatStat(stats.mean) },
      { key: 'std', label: labels.compileGraphStatStd, value: formatStat(stats.std) },
      { key: 'min', label: labels.compileGraphStatMin, value: formatStat(stats.min) },
      { key: 'p25', label: labels.compileGraphStatP25, value: formatStat(stats.p25) },
      { key: 'median', label: labels.compileGraphStatMedian, value: formatStat(stats.median) },
      { key: 'p75', label: labels.compileGraphStatP75, value: formatStat(stats.p75) },
      { key: 'max', label: labels.compileGraphStatMax, value: formatStat(stats.max) },
    ];
  });

  constructor() {
    super();
    effect(() => {
      this.labels();
      this.xAxisControl.setValue(this.xAxisControl.value, { emitEvent: false });
    });
  }

  readonly resolveXAxisLabel = (value: string | null): string => {
    if (value === X_AXIS_TIME) {
      return this.labels().compileGraphXAxisTime;
    }
    return this.labels().compileGraphXAxisIndex;
  };

  readonly chartXAxisMode = computed(
    () => (this.xAxisMode() === X_AXIS_TIME ? 'time' : 'index') as TPaperChartXAxisMode,
  );

  private sourceBlockName(sourceBlockId: number): string {
    const resolved = findBlockInProject(this.state.project(), sourceBlockId);
    return resolved?.block.blockName?.trim() || `ID: ${sourceBlockId}`;
  }
}

interface IGraphStatCard {
  key: string;
  label: string;
  value: string;
}

interface IGraphStats {
  count: number;
  mean: number | null;
  std: number | null;
  min: number | null;
  p25: number | null;
  median: number | null;
  p75: number | null;
  max: number | null;
}

function computeGraphStats(values: number[]): IGraphStats {
  const count = values.length;
  if (count === 0) {
    return {
      count: 0,
      mean: null,
      std: null,
      min: null,
      p25: null,
      median: null,
      p75: null,
      max: null,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((sum, value) => sum + value, 0) / count;
  const std =
    count > 1
      ? Math.sqrt(
          values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (count - 1),
        )
      : 0;

  return {
    count,
    mean,
    std,
    min: sorted[0],
    p25: percentile(sorted, 0.25),
    median: percentile(sorted, 0.5),
    p75: percentile(sorted, 0.75),
    max: sorted[count - 1],
  };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 1) {
    return sorted[0];
  }
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) {
    return sorted[lower];
  }
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

function formatStat(value: number | null, fractionDigits = 3): string {
  if (value == null || !Number.isFinite(value)) {
    return '—';
  }
  if (fractionDigits === 0) {
    return String(Math.round(value));
  }
  const fixed = value.toFixed(fractionDigits);
  return fixed.replace(/\.?0+$/, '');
}

function parseGraphNumber(raw: string | undefined): number {
  if (raw == null || raw === '') {
    return Number.NaN;
  }
  const n = Number.parseFloat(String(raw).replace(',', '.'));
  return Number.isFinite(n) ? n : Number.NaN;
}

function pointTimestamp(event: ICompiledFeedEvent): number {
  const data = event.data as IGraphPointPayload | undefined;
  const raw = data?.timestamp ?? event.timestamp;
  if (raw instanceof Date) {
    return raw.getTime();
  }
  if (typeof raw === 'number') {
    return raw;
  }
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? event.timestamp : parsed;
  }
  return event.timestamp;
}
