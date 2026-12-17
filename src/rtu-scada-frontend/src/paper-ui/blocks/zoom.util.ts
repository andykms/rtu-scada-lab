export const ZOOM_MIN = 1;
export const ZOOM_MAX = 32;
export const ZOOM_STEP = 1.25;

/** Max visible samples on X when axis mode is index. */
export const CHART_INDEX_WINDOW = 40;
/** Max visible time span (ms) when axis mode is time. */
export const CHART_TIME_WINDOW_MS = 60_000;

export interface IZoomView {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom) || zoom < ZOOM_MIN) {
    return ZOOM_MIN;
  }
  if (zoom > ZOOM_MAX) {
    return ZOOM_MAX;
  }
  return zoom;
}

export function nextZoomIn(zoom: number): number {
  return clampZoom(zoom * ZOOM_STEP);
}

export function nextZoomOut(zoom: number): number {
  return clampZoom(zoom / ZOOM_STEP);
}

/** Zoom relative to the center of the base domain. zoom=1 → full domain. */
export function viewFromZoom(base: IZoomView, zoom: number): IZoomView {
  const z = clampZoom(zoom);
  const xMid = (base.xMin + base.xMax) / 2;
  const yMid = (base.yMin + base.yMax) / 2;
  const xHalf = ((base.xMax - base.xMin) / 2) / z;
  const yHalf = ((base.yMax - base.yMin) / 2) / z;
  return {
    xMin: xMid - xHalf,
    xMax: xMid + xHalf,
    yMin: yMid - yHalf,
    yMax: yMid + yHalf,
  };
}

/** Shift view by data-space deltas and clamp inside base. */
export function panView(
  view: IZoomView,
  dx: number,
  dy: number,
  base: IZoomView,
): IZoomView {
  const xSpan = view.xMax - view.xMin;
  const ySpan = view.yMax - view.yMin;
  let xMin = view.xMin + dx;
  let yMin = view.yMin + dy;
  const maxXMin = base.xMax - xSpan;
  const maxYMin = base.yMax - ySpan;
  xMin = clamp(xMin, base.xMin, Math.max(base.xMin, maxXMin));
  yMin = clamp(yMin, base.yMin, Math.max(base.yMin, maxYMin));
  return {
    xMin,
    xMax: xMin + xSpan,
    yMin,
    yMax: yMin + ySpan,
  };
}

/** Visible X window for a scrolling line chart (before pan). */
export function chartWindowSpan(
  dataXMin: number,
  dataXMax: number,
  mode: 'index' | 'time',
  zoom: number,
): number {
  const full = Math.max(dataXMax - dataXMin, mode === 'time' ? 1 : 1);
  const cap =
    mode === 'time' ? CHART_TIME_WINDOW_MS : CHART_INDEX_WINDOW;
  const window = Math.min(full, cap) / clampZoom(zoom);
  return Math.max(window, Number.EPSILON);
}

/** Stick window to the right (latest) edge of data. */
export function followEndView(
  data: IZoomView,
  xSpan: number,
  yZoomView: Pick<IZoomView, 'yMin' | 'yMax'>,
): IZoomView {
  const xMax = data.xMax;
  const xMin = xMax - xSpan;
  return {
    xMin: Math.max(data.xMin, xMin),
    xMax: Math.max(data.xMin + xSpan, xMax),
    yMin: yZoomView.yMin,
    yMax: yZoomView.yMax,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
