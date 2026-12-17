import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { PaperButton } from '../../base/button/button.directive';

type TResizeEdge = 'e' | 's' | 'se' | 'sw' | 'w' | 'ne' | 'nw' | 'n';

const MIN_WIDTH = 180;
const MIN_HEIGHT = 140;

@Component({
  selector: 'paper-resizable-frame',
  templateUrl: './resizable-frame.component.html',
  styleUrls: ['./resizable-frame.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperButton],
})
export class PaperResizableFrame implements AfterViewInit, OnDestroy {
  readonly defaultHeight = input(280);
  readonly resetLabel = input('Сбросить');

  private readonly hostRef = viewChild.required<ElementRef<HTMLElement>>('host');

  private readonly customWidth = signal<number | null>(null);
  private readonly customHeight = signal<number | null>(null);
  readonly resizing = signal(false);
  readonly activeEdge = signal<TResizeEdge | null>(null);

  readonly isCustom = computed(
    () => this.customWidth() != null || this.customHeight() != null,
  );

  readonly hostStyle = computed(() => {
    const w = this.customWidth();
    const h = this.customHeight();
    return {
      width: w != null ? `${w}px` : '100%',
      height: `${h ?? this.defaultHeight()}px`,
      maxWidth: '100%',
    };
  });

  private startX = 0;
  private startY = 0;
  private startW = 0;
  private startH = 0;
  private edge: TResizeEdge | null = null;
  private maxWidth = 0;
  private maxHeight = 0;
  private boundMove: ((e: PointerEvent) => void) | null = null;
  private boundUp: ((e: PointerEvent) => void) | null = null;

  ngAfterViewInit(): void {
    this.measureLimits();
  }

  ngOnDestroy(): void {
    this.detachPointer();
  }

  reset(): void {
    this.customWidth.set(null);
    this.customHeight.set(null);
    this.resizing.set(false);
    this.activeEdge.set(null);
  }

  onPointerDown(event: PointerEvent, edge: TResizeEdge): void {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const host = this.hostRef().nativeElement;
    this.measureLimits();
    const rect = host.getBoundingClientRect();
    this.edge = edge;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.startW = rect.width;
    this.startH = rect.height;
    this.resizing.set(true);
    this.activeEdge.set(edge);

    this.boundMove = (e) => this.onPointerMove(e);
    this.boundUp = (e) => this.onPointerUp(e);
    window.addEventListener('pointermove', this.boundMove);
    window.addEventListener('pointerup', this.boundUp);
    window.addEventListener('pointercancel', this.boundUp);
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.edge) {
      return;
    }
    const dx = event.clientX - this.startX;
    const dy = event.clientY - this.startY;
    let nextW = this.startW;
    let nextH = this.startH;

    if (this.edge.includes('e')) {
      nextW = this.startW + dx;
    }
    if (this.edge.includes('w')) {
      nextW = this.startW - dx;
    }
    if (this.edge.includes('s')) {
      nextH = this.startH + dy;
    }
    if (this.edge.includes('n')) {
      nextH = this.startH - dy;
    }

    nextW = clamp(nextW, MIN_WIDTH, this.maxWidth || nextW);
    nextH = clamp(nextH, MIN_HEIGHT, this.maxHeight || nextH);

    // Width cannot exceed available page/parent space (100% of parent).
    this.customWidth.set(Math.min(nextW, this.maxWidth));
    this.customHeight.set(nextH);
  }

  private onPointerUp(_event: PointerEvent): void {
    this.detachPointer();
    this.resizing.set(false);
    this.activeEdge.set(null);
    this.edge = null;
  }

  private detachPointer(): void {
    if (this.boundMove) {
      window.removeEventListener('pointermove', this.boundMove);
      this.boundMove = null;
    }
    if (this.boundUp) {
      window.removeEventListener('pointerup', this.boundUp);
      window.removeEventListener('pointercancel', this.boundUp);
      this.boundUp = null;
    }
  }

  private measureLimits(): void {
    const host = this.hostRef()?.nativeElement;
    if (!host) {
      return;
    }
    const parent = host.parentElement;
    // Available width: parent content box (frame already at most 100%).
    this.maxWidth = parent
      ? Math.max(MIN_WIDTH, parent.clientWidth)
      : Math.max(MIN_WIDTH, host.clientWidth);

    const rect = host.getBoundingClientRect();
    const viewportRoom = window.innerHeight - rect.top - 16;
    this.maxHeight = Math.max(MIN_HEIGHT, viewportRoom);
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
