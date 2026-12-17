import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { map, startWith } from 'rxjs';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import type { ICompiledControlAlert } from '../../../libraries/compiled-app-state/compiled-control-alert.type';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { PaperInput } from '../../../paper-ui/base/input/input.directive';
import { PaperTextfield } from '../../../paper-ui/base/textfield/textfield.component';
import { PaperLabel } from '../../../paper-ui/base/label/label.directive';
import { PaperSelectList } from '../../../paper-ui/base/select-list/select-list.component';
import { CompiledControlWarningComponent } from './warning/warning.component';
import { CompiledControlCrashComponent } from './crash/crash.component';
import { formatControlDataValue } from './control-alert-format';

const FILTER_ALL = 'all';
const FILTER_EMERGENCY = 'emergency';
const FILTER_WARNING = 'warning';

@Component({
  selector: 'compiled-app-control',
  templateUrl: './control.component.html',
  styleUrls: ['./control.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PaperText,
    PaperInput,
    PaperTextfield,
    PaperLabel,
    PaperSelectList,
    CompiledControlWarningComponent,
    CompiledControlCrashComponent,
  ],
})
export class CompiledControlComponent
  extends LanguageProvider
  implements AfterViewInit
{
  readonly state = inject(CompiledAppStateService);
  private readonly route = inject(ActivatedRoute);

  private readonly alertCards =
    viewChildren<ElementRef<HTMLElement>>('alertCard');

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly typeControl = new FormControl<string>(FILTER_ALL, {
    nonNullable: true,
  });
  readonly timeFromControl = new FormControl('', { nonNullable: true });
  readonly timeToControl = new FormControl('', { nonNullable: true });

  private readonly search = toSignal(
    this.searchControl.valueChanges.pipe(startWith(this.searchControl.value)),
    { initialValue: '' },
  );
  private readonly typeFilter = toSignal(
    this.typeControl.valueChanges.pipe(startWith(this.typeControl.value)),
    { initialValue: FILTER_ALL },
  );
  private readonly timeFrom = toSignal(
    this.timeFromControl.valueChanges.pipe(
      startWith(this.timeFromControl.value),
    ),
    { initialValue: '' },
  );
  private readonly timeTo = toSignal(
    this.timeToControl.valueChanges.pipe(startWith(this.timeToControl.value)),
    { initialValue: '' },
  );

  readonly typeVariants = computed(() => [
    FILTER_ALL,
    FILTER_EMERGENCY,
    FILTER_WARNING,
  ]);

  readonly focusAlertId = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('alertId'))),
    { initialValue: this.route.snapshot.queryParamMap.get('alertId') },
  );

  readonly filteredAlerts = computed(() => {
    const q = this.search().trim().toLowerCase();
    const type = this.typeFilter();
    const fromMs = parseDateTimeLocal(this.timeFrom());
    const toMs = parseDateTimeLocal(this.timeTo());

    return this.state.controlAlerts().filter((alert) => {
      if (type === FILTER_EMERGENCY && alert.kind !== 'emergency') {
        return false;
      }
      if (type === FILTER_WARNING && alert.kind !== 'warning') {
        return false;
      }
      if (fromMs != null && alert.timestamp < fromMs) {
        return false;
      }
      if (toMs != null && alert.timestamp > toMs) {
        return false;
      }
      if (!q) {
        return true;
      }
      return matchesSearch(alert, q);
    });
  });

  constructor() {
    super();
    effect(() => {
      this.labels();
      this.typeControl.setValue(this.typeControl.value, { emitEvent: false });
    });
  }

  readonly resolveTypeLabel = (value: string | null): string => {
    const labels = this.labels();
    switch (value) {
      case FILTER_EMERGENCY:
        return labels.compileCrashes;
      case FILTER_WARNING:
        return labels.compileWarnings;
      case FILTER_ALL:
      default:
        return labels.compileAll;
    }
  };

  ngAfterViewInit(): void {
    this.scrollToFocused();
  }

  private scrollToFocused(): void {
    const id = this.focusAlertId();
    if (!id) {
      return;
    }
    void Promise.resolve().then(() => {
      const el = this.alertCards().find(
        (ref) => ref.nativeElement.getAttribute('data-alert-id') === id,
      );
      el?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
}

function matchesSearch(alert: ICompiledControlAlert, q: string): boolean {
  const name = alert.workerName.toLowerCase();
  if (name.includes(q)) {
    return true;
  }
  const value = formatControlDataValue(alert.dataValue).toLowerCase();
  return value.includes(q);
}

/** Parses `datetime-local` value as local time → epoch ms. */
function parseDateTimeLocal(raw: string): number | null {
  const value = raw.trim();
  if (!value) {
    return null;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}
