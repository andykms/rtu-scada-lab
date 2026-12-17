import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import { ECompiledRunState } from '../../../libraries/compiled-app-state/compiled-app-run-state';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { PaperButton } from '../../../paper-ui/base/button/button.directive';
import { PaperLoader } from '../../../paper-ui/base/loader/loader.component';
import { PaperCard } from '../../../paper-ui/layout/card/card.directive';
import { EScenarioActionType } from '../../../../../electron/types/scanarios/scenario-action-type.type';
import type { IScenarioEvent } from '../../../../../electron/types/events/electron/scenario-event.type';
import type { IScenarioRunResult } from '../../../../../electron/types/scanarios/scenario-run-result.type';
import type { IScenario } from '../../../../../electron/types/scanarios/scenario.type';

export type TScenarioPassRateTone =
  | 'full'
  | 'high'
  | 'mid'
  | 'low';

@Component({
  selector: 'compiled-app-scenarios',
  templateUrl: './scenarios.component.html',
  styleUrls: ['./scenarios.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, PaperButton, PaperCard, PaperLoader],
})
export class CompiledScenariosComponent extends LanguageProvider {
  readonly state = inject(CompiledAppStateService);
  readonly ECompiledRunState = ECompiledRunState;

  start(scenarioId: number): void {
    void this.state.startScenario(scenarioId);
  }

  canStart(userCanInitiate: boolean): boolean {
    return userCanInitiate && this.state.runState() === ECompiledRunState.RUNNING;
  }

  isRunning(scenarioId: number): boolean {
    return this.state.runningScenarioIds().includes(scenarioId);
  }

  live(scenarioId: number): IScenarioEvent | null {
    return this.state.scenarioLive()[scenarioId] ?? null;
  }

  result(scenarioId: number): IScenarioRunResult | null {
    return this.state.scenarioRuns()[scenarioId] ?? null;
  }

  passRatePercent(run: IScenarioRunResult): number {
    const total = run.steps.length;
    if (total === 0) {
      return 0;
    }
    const passed = run.steps.filter((step) => step.passed).length;
    return Math.round((passed / total) * 100);
  }

  passRateTone(run: IScenarioRunResult): TScenarioPassRateTone {
    const percent = this.passRatePercent(run);
    if (percent >= 100) {
      return 'full';
    }
    if (percent >= 75) {
      return 'high';
    }
    if (percent >= 50) {
      return 'mid';
    }
    return 'low';
  }

  actionLabel(type: EScenarioActionType | null | undefined): string {
    const labels = this.labels();
    switch (type) {
      case EScenarioActionType.SEND_DATA_TO_BLOCK:
        return labels.scenarioActionSend;
      case EScenarioActionType.SIMULATE_DATA_FROM_BLOCK:
        return labels.scenarioActionSimulate;
      case EScenarioActionType.MOCK_BLOCK:
        return labels.scenarioActionMock;
      case EScenarioActionType.EXPECT:
        return labels.scenarioActionExpect;
      case EScenarioActionType.WAIT:
        return labels.scenarioActionWait;
      case EScenarioActionType.DISABLE_BLOCKS:
        return labels.scenarioActionDisable;
      case EScenarioActionType.ENABLE_BLOCKS:
        return labels.scenarioActionEnable;
      default:
        return '—';
    }
  }

  statusLabel(scenario: IScenario): string {
    if (this.isRunning(scenario.scenarioId)) {
      return this.labels().compileScenarioRunning;
    }
    const run = this.result(scenario.scenarioId);
    if (!run) {
      return this.labels().compileScenarioIdle;
    }
    return run.passed
      ? this.labels().compileScenarioPassed
      : this.labels().compileScenarioFailed;
  }
}
