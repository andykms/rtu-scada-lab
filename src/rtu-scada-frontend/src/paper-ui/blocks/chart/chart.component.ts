import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  Chart,
  type ChartConfiguration,
  type ChartDataset,
  type ChartType,
  registerables,
} from 'chart.js';
import { EGraphType } from '../../../../../electron/types/blocks/internal-blocks/graphs/graph-type';
import { PaperResizableFrame } from '../resizable-frame/resizable-frame.component';
import { PaperZoomToolbar } from '../zoom-toolbar/zoom-toolbar.component';
import {
  chartWindowSpan,
  clamp,
  followEndView,
  nextZoomIn,
  nextZoomOut,
  panView,
  type IZoomView,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
} from '../zoom.util';

Chart.register(...registerables);

export type TPaperChartXAxisMode = 'time' | 'index';

export interface IPaperChartSeries {
  label: string;
  values: number[];
  timestamps?: number[];
  unit?: string | null;
  color?: string;
}

@Component({
  selector: 'paper-chart',
  templateUrl: './chart.component.html',
  styleUrls: ['./chart.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [PaperResizableFrame, PaperZoomToolbar],
})
export class PaperChart implements AfterViewInit, OnDestroy {
  readonly graphType = input<EGraphType>(EGraphType.LINE);
  readonly series = input<IPaperChartSeries[]>([]);
  readonly title = input('');
  readonly yUnit = input<string | null>(null);
  readonly xAxisMode = input<TPaperChartXAxisMode>('index');
  readonly xAxisTitle = input('');
  readonly yAxisTitle = input('');
  readonly resetLabel = input('Сбросить');
  readonly resetZoomLabel = input('Сбросить масштаб');

  private readonly canvasRef =
    viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart | null = null;
  private resizeObserver: ResizeObserver | null = null;

  readonly zoom = signal(ZOOM_MIN);
  private readonly view = signal<IZoomView | null>(null);
  private readonly dataBounds = signal<IZoomView | null>(null);
  /** Stick X window to the newest samples. */
  private readonly followLive = signal(true);
  /** Auto-fit Y to points inside the current X window. */
  private readonly followY = signal(true);
  readonly panning = signal(false);

  private panStart: { x: number; y: number; view: IZoomView } | null = null;
  private lastSeriesSignature = '';

  readonly showZoom = computed(() => this.graphType() === EGraphType.LINE);
  readonly isZoomed = computed(
    () =>
      this.zoom() > ZOOM_MIN + 1e-6 ||
      !this.followLive() ||
      !this.followY(),
  );

  readonly showXScroll = computed(() => {
    const bounds = this.dataBounds();
    const v = this.view();
    if (!this.showZoom() || !bounds || !v) {
      return false;
    }
    return bounds.xMax - bounds.xMin > v.xMax - v.xMin + 1e-6;
  });

  readonly xScrollMax = computed(() => {
    const bounds = this.dataBounds();
    const v = this.view();
    if (!bounds || !v) {
      return 0;
    }
    return Math.max(0, bounds.xMax - bounds.xMin - (v.xMax - v.xMin));
  });

  readonly xScrollValue = computed(() => {
    const bounds = this.dataBounds();
    const v = this.view();
    if (!bounds || !v) {
      return 0;
    }
    return clamp(v.xMin - bounds.xMin, 0, this.xScrollMax());
  });

  readonly xScrollStep = computed(() => {
    const max = this.xScrollMax();
    return max > 0 ? max / 200 : 1;
  });

  constructor() {
    effect(() => {
      this.graphType();
      this.series();
      this.xAxisMode();
      this.zoom();
      this.syncViewFromData();
    });

    effect(() => {
      this.graphType();
      this.series();
      this.title();
      this.yUnit();
      this.xAxisMode();
      this.xAxisTitle();
      this.yAxisTitle();
      this.render();
    });

    effect(() => {
      const v = this.view();
      this.applyViewToChart(v);
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (canvas?.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.chart?.resize());
      this.resizeObserver.observe(canvas.parentElement);
    }
    this.syncViewFromData();
    this.render();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.chart?.destroy();
    this.chart = null;
  }

  zoomIn(): void {
    if (!this.showZoom()) {
      return;
    }
    this.zoom.set(nextZoomIn(this.zoom()));
    this.scaleManualY(true);
  }

  zoomOut(): void {
    if (!this.showZoom()) {
      return;
    }
    this.zoom.set(nextZoomOut(this.zoom()));
    this.scaleManualY(false);
  }

  /** When Y auto-fit is off, zoom buttons also scale the Y window around its center. */
  private scaleManualY(zoomIn: boolean): void {
    if (this.followY()) {
      return;
    }
    const cur = this.view();
    const bounds = this.dataBounds();
    if (!cur || !bounds) {
      return;
    }
    const mid = (cur.yMin + cur.yMax) / 2;
    const factor = zoomIn ? 1 / ZOOM_STEP : ZOOM_STEP;
    let half = ((cur.yMax - cur.yMin) / 2) * factor;
    const minHalf = ((bounds.yMax - bounds.yMin) / 2) / ZOOM_MAX;
    const maxHalf = (bounds.yMax - bounds.yMin) / 2;
    half = clamp(half, minHalf, maxHalf);
    let yMin = mid - half;
    let yMax = mid + half;
    if (yMin < bounds.yMin) {
      yMin = bounds.yMin;
      yMax = yMin + half * 2;
    }
    if (yMax > bounds.yMax) {
      yMax = bounds.yMax;
      yMin = Math.max(bounds.yMin, yMax - half * 2);
    }
    this.view.set({ ...cur, yMin, yMax });
  }

  resetZoom(): void {
    this.zoom.set(ZOOM_MIN);
    this.followLive.set(true);
    this.followY.set(true);
    this.lastSeriesSignature = '';
    this.view.set(null);
    this.syncViewFromData(true);
  }

  onWheel(event: WheelEvent): void {
    if (!this.showZoom()) {
      return;
    }
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else if (event.deltaY > 0) {
      this.zoomOut();
    }
  }

  onPointerDown(event: PointerEvent): void {
    if (!this.showZoom() || event.button !== 0 || !this.view()) {
      return;
    }
    const canvas = this.canvasRef()?.nativeElement;
    canvas?.setPointerCapture(event.pointerId);
    this.panning.set(true);
    this.panStart = {
      x: event.clientX,
      y: event.clientY,
      view: { ...this.view()! },
    };
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.panning() || !this.panStart) {
      return;
    }
    const bounds = this.dataBounds();
    if (!bounds || !this.chart) {
      return;
    }
    const area = this.chart.chartArea;
    const w = Math.max(1, area.right - area.left);
    const h = Math.max(1, area.bottom - area.top);
    const start = this.panStart.view;
    const xSpan = start.xMax - start.xMin;
    const ySpan = start.yMax - start.yMin;
    // Drag left → reveal newer X (content follows the cursor).
    const dxPx = event.clientX - this.panStart.x;
    const dyPx = event.clientY - this.panStart.y;
    const dxData = -(dxPx / w) * xSpan;
    const dyData = (dyPx / h) * ySpan;

    // Vertical drag disables Y auto-fit so the user can inspect peaks.
    if (Math.abs(dyPx) > 4) {
      this.followY.set(false);
    }

    let next = panView(start, dxData, dyData, bounds);
    this.followLive.set(isFollowEnd(next, bounds));

    if (this.followY()) {
      const fitted = fitYForXWindow(
        this.series(),
        this.xAxisMode() === 'time',
        next.xMin,
        next.xMax,
        bounds,
        this.zoom(),
      );
      next = { ...next, yMin: fitted.yMin, yMax: fitted.yMax };
    }

    this.view.set(next);
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.panning()) {
      return;
    }
    const canvas = this.canvasRef()?.nativeElement;
    try {
      canvas?.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
    this.panning.set(false);
    this.panStart = null;
  }

  onXScroll(event: Event): void {
    const bounds = this.dataBounds();
    const v = this.view();
    if (!bounds || !v) {
      return;
    }
    const value = Number((event.target as HTMLInputElement).value);
    const span = v.xMax - v.xMin;
    const xMin = bounds.xMin + value;
    const next: IZoomView = {
      xMin,
      xMax: xMin + span,
      yMin: v.yMin,
      yMax: v.yMax,
    };
    this.followLive.set(isFollowEnd(next, bounds));
    this.view.set(next);
  }

  private syncViewFromData(force = false): void {
    if (!this.showZoom()) {
      this.dataBounds.set(null);
      this.view.set(null);
      return;
    }
    const series = this.series();
    const useTime = this.xAxisMode() === 'time';
    const bounds = computeDataBounds(series, useTime);
    this.dataBounds.set(bounds);
    if (!bounds) {
      this.view.set(null);
      return;
    }

    const signature = seriesSignature(series, useTime);
    const dataChanged = signature !== this.lastSeriesSignature;
    this.lastSeriesSignature = signature;

    const xSpan = chartWindowSpan(
      bounds.xMin,
      bounds.xMax,
      useTime ? 'time' : 'index',
      this.zoom(),
    );
    const cur = this.view();

    let xMin: number;
    let xMax: number;
    if (force || !cur || this.followLive()) {
      const followed = followEndView(bounds, xSpan, {
        yMin: bounds.yMin,
        yMax: bounds.yMax,
      });
      xMin = followed.xMin;
      xMax = followed.xMax;
    } else {
      const xMid = (cur.xMin + cur.xMax) / 2;
      xMin = xMid - xSpan / 2;
      xMax = xMid + xSpan / 2;
      if (xMin < bounds.xMin) {
        xMin = bounds.xMin;
        xMax = xMin + xSpan;
      }
      if (xMax > bounds.xMax) {
        xMax = bounds.xMax;
        xMin = Math.max(bounds.xMin, xMax - xSpan);
      }
    }

    let yMin: number;
    let yMax: number;
    if (force || this.followY()) {
      const fitted = fitYForXWindow(
        series,
        useTime,
        xMin,
        xMax,
        bounds,
        this.zoom(),
      );
      yMin = fitted.yMin;
      yMax = fitted.yMax;
    } else {
      // Manual Y: keep the user's window; only clamp into data bounds.
      const keepSpan = cur!.yMax - cur!.yMin;
      yMin = cur!.yMin;
      yMax = cur!.yMax;
      if (yMin < bounds.yMin) {
        yMin = bounds.yMin;
        yMax = yMin + keepSpan;
      }
      if (yMax > bounds.yMax) {
        yMax = bounds.yMax;
        yMin = Math.max(bounds.yMin, yMax - keepSpan);
      }
    }

    const next: IZoomView = { xMin, xMax, yMin, yMax };
    if (force || dataChanged || !sameView(cur, next)) {
      this.view.set(next);
    }
  }

  private render(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }
    const config = this.buildConfig();
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
    this.chart = new Chart(canvas, config);
    this.applyViewToChart(untracked(() => this.view()));
  }

  private applyViewToChart(zoomView: IZoomView | null): void {
    if (!this.chart || this.graphType() !== EGraphType.LINE || !zoomView) {
      return;
    }
    const scales = this.chart.options.scales;
    if (!scales) {
      return;
    }
    const x = scales['x'];
    const y = scales['y'];
    if (x) {
      x.min = zoomView.xMin;
      x.max = zoomView.xMax;
    }
    if (y) {
      y.min = zoomView.yMin;
      y.max = zoomView.yMax;
    }
    this.chart.update('none');
  }

  private buildConfig(): ChartConfiguration {
    const canvas = this.canvasRef()!.nativeElement;
    const styles = getComputedStyle(canvas);
    const textColor =
      styles.getPropertyValue('--text-color').trim() || '#1f2933';
    const gridColor =
      styles.getPropertyValue('--box-shadow-color').trim() ||
      'rgba(0,0,0,0.15)';
    const primary =
      styles.getPropertyValue('--primary-color').trim() || '#2f6fed';
    const palette = [
      primary,
      '#e67e22',
      '#27ae60',
      '#8e44ad',
      '#16a085',
      '#c0392b',
    ];

    const series = this.series();
    const type = this.chartJsType();
    const isLine = this.graphType() === EGraphType.LINE;
    const useTime = isLine && this.xAxisMode() === 'time';
    const yTitle =
      this.yAxisTitle() ||
      this.yUnit() ||
      uniqueUnits(series).join(' / ') ||
      '';

    const datasets: ChartDataset[] = series.map((s, si) => {
      const color = s.color ?? palette[si % palette.length];
      const data = useTime
        ? s.values.map((y, i) => ({
            x: s.timestamps?.[i] ?? i + 1,
            y,
          }))
        : isLine
          ? s.values.map((y, i) => ({ x: i + 1, y }))
          : s.values;

      return {
        label: s.unit ? `${s.label} (${s.unit})` : s.label,
        data: data as number[] | { x: number; y: number }[],
        borderColor: color,
        backgroundColor:
          type === 'pie' || type === 'doughnut' || type === 'bar'
            ? colorWithAlpha(color, 0.65)
            : colorWithAlpha(color, 0.15),
        pointBackgroundColor: color,
        pointRadius: isLine ? 3 : 0,
        borderWidth: 2,
        tension: 0.15,
        fill: false,
        spanGaps: true,
      };
    });

    const categoryLabels =
      !isLine && series[0]
        ? series[0].values.map((_, i) => String(i + 1))
        : undefined;

    const zoomView = isLine ? untracked(() => this.view()) : null;

    return {
      type,
      data: {
        labels: categoryLabels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          title: {
            display: !!this.title(),
            text: this.title(),
            color: textColor,
            font: { size: 14, weight: 'normal' },
          },
          legend: {
            display: series.length > 0,
            labels: { color: textColor },
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const x = items[0]?.parsed?.x;
                if (x == null || !Number.isFinite(x)) {
                  return '';
                }
                return useTime ? formatTimeLabel(x) : String(x);
              },
              label: (ctx) => {
                const raw = ctx.parsed;
                const y =
                  typeof raw === 'object' && raw != null && 'y' in raw
                    ? (raw as { y: number }).y
                    : ctx.parsed;
                const unit =
                  series[ctx.datasetIndex]?.unit || this.yUnit() || '';
                const value =
                  typeof y === 'number' ? y.toLocaleString() : String(y);
                return `${ctx.dataset.label}: ${value}${unit ? ` ${unit}` : ''}`;
              },
            },
          },
        },
        scales:
          type === 'pie' || type === 'doughnut'
            ? undefined
            : {
                x: {
                  type: isLine ? 'linear' : 'category',
                  min: zoomView?.xMin,
                  max: zoomView?.xMax,
                  title: {
                    display: !!this.xAxisTitle(),
                    text: this.xAxisTitle(),
                    color: textColor,
                  },
                  ticks: {
                    color: textColor,
                    maxRotation: 0,
                    callback: (value) => {
                      if (!useTime) {
                        return value;
                      }
                      const n = Number(value);
                      if (!Number.isFinite(n)) {
                        return value;
                      }
                      return formatTimeLabel(n);
                    },
                  },
                  grid: { color: gridColor },
                },
                y: {
                  min: zoomView?.yMin,
                  max: zoomView?.yMax,
                  title: {
                    display: !!yTitle,
                    text: yTitle,
                    color: textColor,
                  },
                  ticks: { color: textColor },
                  grid: { color: gridColor },
                },
              },
      },
    };
  }

  private chartJsType(): ChartType {
    switch (this.graphType()) {
      case EGraphType.BAR:
      case EGraphType.GROUPED_BAR:
      case EGraphType.HISTOGRAM:
        return 'bar';
      case EGraphType.LINE:
      default:
        return 'line';
    }
  }
}

/** Y range for points that fall inside [xMin, xMax], shrunk by zoom. */
function fitYForXWindow(
  series: IPaperChartSeries[],
  useTime: boolean,
  xMin: number,
  xMax: number,
  bounds: IZoomView,
  zoom: number,
): { yMin: number; yMax: number } {
  const ys: number[] = [];
  for (const s of series) {
    s.values.forEach((y, i) => {
      if (!Number.isFinite(y)) {
        return;
      }
      const x = useTime ? (s.timestamps?.[i] ?? i + 1) : i + 1;
      if (x >= xMin && x <= xMax) {
        ys.push(y);
      }
    });
  }
  let yMin = ys.length ? Math.min(...ys) : bounds.yMin;
  let yMax = ys.length ? Math.max(...ys) : bounds.yMax;
  if (yMin === yMax) {
    yMin -= 1;
    yMax += 1;
  }
  const pad = (yMax - yMin) * 0.12;
  yMin -= pad;
  yMax += pad;
  // Apply zoom around the fitted band center (allows Y pan when zoom>1).
  const mid = (yMin + yMax) / 2;
  const half = ((yMax - yMin) / 2) / zoom;
  yMin = mid - half;
  yMax = mid + half;
  // Clamp into overall data bounds but keep span when possible.
  if (yMin < bounds.yMin) {
    yMin = bounds.yMin;
    yMax = Math.min(bounds.yMax, yMin + half * 2);
  }
  if (yMax > bounds.yMax) {
    yMax = bounds.yMax;
    yMin = Math.max(bounds.yMin, yMax - half * 2);
  }
  return { yMin, yMax };
}

function computeDataBounds(
  series: IPaperChartSeries[],
  useTime: boolean,
): IZoomView | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const s of series) {
    s.values.forEach((y, i) => {
      if (!Number.isFinite(y)) {
        return;
      }
      ys.push(y);
      xs.push(useTime ? (s.timestamps?.[i] ?? i + 1) : i + 1);
    });
  }
  if (xs.length === 0 || ys.length === 0) {
    return null;
  }
  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  if (xMin === xMax) {
    xMin -= 1;
    xMax += 1;
  }
  if (yMin === yMax) {
    yMin -= 1;
    yMax += 1;
  }
  const xPad = (xMax - xMin) * 0.02;
  const yPad = (yMax - yMin) * 0.08;
  return {
    xMin: xMin - xPad,
    xMax: xMax + xPad,
    yMin: yMin - yPad,
    yMax: yMax + yPad,
  };
}

function seriesSignature(
  series: IPaperChartSeries[],
  useTime: boolean,
): string {
  return series
    .map((s) => {
      const n = s.values.length;
      const last = n ? s.values[n - 1] : '';
      const t = useTime && n ? s.timestamps?.[n - 1] : n;
      return `${n}:${last}:${t}`;
    })
    .join('|');
}

function isFollowEnd(view: IZoomView, bounds: IZoomView): boolean {
  const eps = (bounds.xMax - bounds.xMin) * 0.002 + 1e-6;
  return view.xMax >= bounds.xMax - eps;
}

function sameView(a: IZoomView | null, b: IZoomView): boolean {
  if (!a) {
    return false;
  }
  return (
    Math.abs(a.xMin - b.xMin) < 1e-9 &&
    Math.abs(a.xMax - b.xMax) < 1e-9 &&
    Math.abs(a.yMin - b.yMin) < 1e-9 &&
    Math.abs(a.yMax - b.yMax) < 1e-9
  );
}

function uniqueUnits(series: IPaperChartSeries[]): string[] {
  const set = new Set<string>();
  for (const s of series) {
    if (s.unit?.trim()) {
      set.add(s.unit.trim());
    }
  }
  return [...set];
}

function colorWithAlpha(color: string, alpha: number): string {
  if (color.startsWith('#') && (color.length === 7 || color.length === 4)) {
    const hex =
      color.length === 4
        ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`
        : color;
    const r = Number.parseInt(hex.slice(1, 3), 16);
    const g = Number.parseInt(hex.slice(3, 5), 16);
    const b = Number.parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
}

function formatTimeLabel(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) {
    return String(ms);
  }
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
