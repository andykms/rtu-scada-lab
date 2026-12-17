import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { PaperResizableFrame } from '../resizable-frame/resizable-frame.component';
import { PaperZoomToolbar } from '../zoom-toolbar/zoom-toolbar.component';
import {
  nextZoomIn,
  nextZoomOut,
  panView,
  viewFromZoom,
  type IZoomView,
  ZOOM_MIN,
} from '../zoom.util';

const PAN_THRESHOLD_PX = 5;

@Component({
  selector: 'paper-coordinate-plane',
  templateUrl: './coordinate-plane.component.html',
  styleUrls: ['./coordinate-plane.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [PaperResizableFrame, PaperZoomToolbar],
})
export class PaperCoordinatePlane implements AfterViewInit, OnDestroy {
  readonly xMin = input(0);
  readonly xMax = input(100);
  readonly yMin = input(0);
  readonly yMax = input(100);
  readonly pointX = input<number | null>(null);
  readonly pointY = input<number | null>(null);
  readonly disabled = input(false);
  readonly resetLabel = input('Сбросить');
  readonly resetZoomLabel = input('Сбросить масштаб');

  readonly positionChange = output<{ x: number; y: number }>();

  private readonly canvasRef =
    viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private resizeObserver: ResizeObserver | null = null;

  readonly zoom = signal(ZOOM_MIN);
  private readonly panOffset = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  readonly panning = signal(false);

  private pointerStart: {
    x: number;
    y: number;
    pan: { x: number; y: number };
    moved: boolean;
  } | null = null;

  readonly isZoomed = computed(
    () =>
      this.zoom() > ZOOM_MIN + 1e-6 ||
      Math.abs(this.panOffset().x) > 1e-6 ||
      Math.abs(this.panOffset().y) > 1e-6,
  );

  readonly base = computed<IZoomView>(() => ({
    xMin: this.xMin(),
    xMax: this.xMax(),
    yMin: this.yMin(),
    yMax: this.yMax(),
  }));

  readonly view = computed(() => {
    const centered = viewFromZoom(this.base(), this.zoom());
    const pan = this.panOffset();
    return panView(centered, pan.x, pan.y, this.base());
  });

  constructor() {
    effect(() => {
      this.xMin();
      this.xMax();
      this.yMin();
      this.yMax();
      this.pointX();
      this.pointY();
      this.zoom();
      this.panOffset();
      this.draw();
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }
    this.resizeObserver = new ResizeObserver(() => this.draw());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('pointerleave', this.onUp);
    this.draw();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    const canvas = this.canvasRef()?.nativeElement;
    canvas?.removeEventListener('pointerdown', this.onDown);
    canvas?.removeEventListener('pointermove', this.onMove);
    canvas?.removeEventListener('pointerup', this.onUp);
    canvas?.removeEventListener('pointercancel', this.onUp);
    canvas?.removeEventListener('pointerleave', this.onUp);
  }

  zoomIn(): void {
    this.zoom.set(nextZoomIn(this.zoom()));
    this.clampPan();
  }

  zoomOut(): void {
    this.zoom.set(nextZoomOut(this.zoom()));
    this.clampPan();
  }

  resetZoom(): void {
    this.zoom.set(ZOOM_MIN);
    this.panOffset.set({ x: 0, y: 0 });
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else if (event.deltaY > 0) {
      this.zoomOut();
    }
  }

  private clampPan(): void {
    const centered = viewFromZoom(this.base(), this.zoom());
    const next = panView(
      centered,
      this.panOffset().x,
      this.panOffset().y,
      this.base(),
    );
    this.panOffset.set({
      x: next.xMin - centered.xMin,
      y: next.yMin - centered.yMin,
    });
  }

  private readonly onDown = (event: PointerEvent): void => {
    if (this.disabled() || event.button !== 0) {
      return;
    }
    const canvas = this.canvasRef()?.nativeElement;
    canvas?.setPointerCapture(event.pointerId);
    this.pointerStart = {
      x: event.clientX,
      y: event.clientY,
      pan: { ...this.panOffset() },
      moved: false,
    };
  };

  private readonly onMove = (event: PointerEvent): void => {
    if (!this.pointerStart || this.disabled()) {
      return;
    }
    const dxPx = event.clientX - this.pointerStart.x;
    const dyPx = event.clientY - this.pointerStart.y;
    if (
      !this.pointerStart.moved &&
      Math.hypot(dxPx, dyPx) < PAN_THRESHOLD_PX
    ) {
      return;
    }
    this.pointerStart.moved = true;
    this.panning.set(true);

    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const pad = 28;
    const w = Math.max(1, rect.width - pad * 2);
    const h = Math.max(1, rect.height - pad * 2);
    const view = this.view();
    const xSpan = view.xMax - view.xMin;
    const ySpan = view.yMax - view.yMin;
    // Drag left → content follows → higher X (same as chart).
    const dxData = -(dxPx / w) * xSpan;
    const dyData = (dyPx / h) * ySpan;
    const centered = viewFromZoom(this.base(), this.zoom());
    const next = panView(
      {
        xMin: centered.xMin + this.pointerStart.pan.x,
        xMax: centered.xMax + this.pointerStart.pan.x,
        yMin: centered.yMin + this.pointerStart.pan.y,
        yMax: centered.yMax + this.pointerStart.pan.y,
      },
      dxData,
      dyData,
      this.base(),
    );
    this.panOffset.set({
      x: next.xMin - centered.xMin,
      y: next.yMin - centered.yMin,
    });
  };

  private readonly onUp = (event: PointerEvent): void => {
    const start = this.pointerStart;
    this.pointerStart = null;
    this.panning.set(false);
    const canvas = this.canvasRef()?.nativeElement;
    try {
      canvas?.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
    if (!start || start.moved || this.disabled()) {
      return;
    }
    // Click without drag → place point.
    this.emitFromEvent(event);
  };

  private emitFromEvent(event: PointerEvent): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const pad = 28;
    const w = Math.max(1, rect.width - pad * 2);
    const h = Math.max(1, rect.height - pad * 2);
    const px = Math.min(Math.max(event.clientX - rect.left - pad, 0), w);
    const py = Math.min(Math.max(event.clientY - rect.top - pad, 0), h);
    const view = this.view();
    const x = view.xMin + (px / w) * (view.xMax - view.xMin);
    const y = view.yMax - (py / h) * (view.yMax - view.yMin);
    this.positionChange.emit({
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
    });
  }

  private draw(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 360;
    const cssH = canvas.clientHeight || 280;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const styles = getComputedStyle(canvas);
    const textColor =
      styles.getPropertyValue('--text-color').trim() || '#1f2933';
    const gridColor =
      styles.getPropertyValue('--box-shadow-color').trim() ||
      'rgba(0,0,0,0.15)';
    const primary =
      styles.getPropertyValue('--primary-color').trim() || '#2f6fed';

    const pad = 28;
    const left = pad;
    const top = pad;
    const width = cssW - pad * 2;
    const height = cssH - pad * 2;
    const view = this.view();

    ctx.strokeStyle = gridColor;
    ctx.strokeRect(left, top, width, height);

    for (let i = 1; i < 10; i++) {
      const x = left + (width * i) / 10;
      const y = top + (height * i) / 10;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + height);
      ctx.moveTo(left, y);
      ctx.lineTo(left + width, y);
      ctx.stroke();
    }

    ctx.fillStyle = textColor;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(formatBound(view.xMin), left, top + height + 16);
    ctx.fillText(formatBound(view.xMax), left + width - 28, top + height + 16);
    ctx.fillText(formatBound(view.yMax), 4, top + 4);
    ctx.fillText(formatBound(view.yMin), 4, top + height);

    const px = this.pointX();
    const py = this.pointY();
    if (px != null && py != null) {
      const xSpan = view.xMax - view.xMin || 1;
      const ySpan = view.yMax - view.yMin || 1;
      const cx = left + ((px - view.xMin) / xSpan) * width;
      const cy = top + ((view.yMax - py) / ySpan) * height;
      if (cx >= left && cx <= left + width && cy >= top && cy <= top + height) {
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = textColor;
        ctx.fillText(`${px}; ${py}`, cx + 10, cy - 8);
      }
    }
  }
}

function formatBound(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 100 || abs === 0) {
    return String(Math.round(value));
  }
  return value.toFixed(1).replace(/\.0$/, '');
}
