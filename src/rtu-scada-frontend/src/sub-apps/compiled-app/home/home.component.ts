import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import type { ICompiledControlAlert } from '../../../libraries/compiled-app-state/compiled-control-alert.type';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { PaperCard } from '../../../paper-ui/layout/card/card.directive';
import { PaperButton } from '../../../paper-ui/base/button/button.directive';
import { CompiledWorkersListComponent } from '../workers/workers-list/workers-list.component';

@Component({
  selector: 'compiled-app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    PaperText,
    PaperCard,
    PaperButton,
    CompiledWorkersListComponent,
  ],
})
export class CompiledHomeComponent extends LanguageProvider {
  private readonly router = inject(Router);
  readonly state = inject(CompiledAppStateService);

  readonly emergencySummary = computed(() =>
    this.summarize(this.state.emergencyAlerts()),
  );

  readonly warningSummary = computed(() =>
    this.summarize(this.state.warningAlerts()),
  );

  goToControl(): void {
    void this.router.navigate(['/compile', 'control'], {
      queryParamsHandling: 'preserve',
    });
  }

  private summarize(alerts: ICompiledControlAlert[]): {
    count: number;
    lastAt: number | null;
  } {
    return {
      count: alerts.length,
      lastAt: alerts[0]?.timestamp ?? null,
    };
  }
}
