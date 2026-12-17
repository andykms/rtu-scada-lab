import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';
import { PaperIcon } from '../../../../../paper-ui/icons/icon.component';
import {
  PAPER_ICONS,
  type PaperIconType,
  type PaperIconWeight,
} from '../../../../../paper-ui/icons/icons';
import type { PaperSizes } from '../../../../../paper-ui/base/features';

export type IndicatorTrend = {
  icon: PAPER_ICONS;
  type: PaperIconType;
  size: PaperSizes;
  weight: PaperIconWeight;
};

function parseIndicatorNumber(raw: string | null | undefined): number | null {
  if (raw == null) {
    return null;
  }
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned || cleaned === '—') {
    return null;
  }
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) {
    return null;
  }
  const value = Number(match[0]);
  return Number.isFinite(value) ? value : null;
}

function changePercent(current: number, previous: number): number {
  if (previous === 0) {
    return current === 0 ? 0 : Number.POSITIVE_INFINITY;
  }
  return (Math.abs(current - previous) / Math.abs(previous)) * 100;
}

function trendFromPercent(percent: number): Pick<IndicatorTrend, 'size' | 'weight'> {
  if (percent < 25) {
    return { size: 's', weight: 'regular' };
  }
  if (percent < 50) {
    return { size: 'm', weight: 'regular' };
  }
  if (percent < 75) {
    return { size: 'l', weight: 'regular' };
  }
  return { size: 'l', weight: 'bold' };
}

@Component({
  selector: 'compiled-indicators-panel',
  templateUrl: './indicators-panel.component.html',
  styleUrls: ['./indicators-panel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, PaperIcon],
})
export class CompiledIndicatorsPanelComponent {
  readonly value = input<string>('—');
  readonly previousValue = input<string | null>(null);

  readonly paperIcons = PAPER_ICONS;

  readonly trend = computed<IndicatorTrend | null>(() => {
    const current = parseIndicatorNumber(this.value());
    const previous = parseIndicatorNumber(this.previousValue());
    if (current == null || previous == null || current === previous) {
      return null;
    }
    const percent = changePercent(current, previous);
    const { size, weight } = trendFromPercent(percent);
    if (current > previous) {
      return {
        icon: PAPER_ICONS.ARROW_UP,
        type: 'ok',
        size,
        weight,
      };
    }
    return {
      icon: PAPER_ICONS.ARROW_DOWN,
      type: 'danger',
      size,
      weight,
    };
  });
}
