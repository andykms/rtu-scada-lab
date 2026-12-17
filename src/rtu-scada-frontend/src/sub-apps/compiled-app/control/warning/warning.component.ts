import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { LanguageProvider } from '../../../../libraries/language/language.directive';
import type { ICompiledControlAlert } from '../../../../libraries/compiled-app-state/compiled-control-alert.type';
import { PaperText } from '../../../../paper-ui/base/text/text.directive';
import {
  dataTypeLabel,
  describeFilters,
  describeRules,
  formatControlDataValue,
} from '../control-alert-format';

@Component({
  selector: 'compiled-control-warning',
  templateUrl: './warning.component.html',
  styleUrls: ['./warning.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, DatePipe],
})
export class CompiledControlWarningComponent extends LanguageProvider {
  readonly alert = input.required<ICompiledControlAlert>();
  readonly compact = input(false);

  readonly dataPreview = computed(() =>
    formatControlDataValue(this.alert().dataValue),
  );

  readonly typeLabel = computed(() =>
    dataTypeLabel(this.alert().dataType, this.labels() as Record<string, string>),
  );

  readonly filterLines = computed(() =>
    describeFilters(this.alert().filters, this.labels() as Record<string, string>),
  );

  readonly ruleLines = computed(() =>
    describeRules(this.alert().rules, this.labels() as Record<string, string>),
  );
}
