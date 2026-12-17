import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../libraries/compiled-app-state/compiled-app-state.service';
import { ECompiledRunState } from '../../../libraries/compiled-app-state/compiled-app-run-state';
import { PaperText } from '../../../paper-ui/base/text/text.directive';
import { PaperButton } from '../../../paper-ui/base/button/button.directive';

@Component({
  selector: 'compiled-app-bar',
  templateUrl: './bar.component.html',
  styleUrls: ['./bar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, PaperButton],
})
export class CompiledAppBarComponent extends LanguageProvider {
  readonly state = inject(CompiledAppStateService);
  readonly ECompiledRunState = ECompiledRunState;

  start(): void {
    void this.state.startApp();
  }

  stop(): void {
    void this.state.stopApp();
  }

  exitDemo(): void {
    void this.state.exitDemo();
  }

  dismissError(): void {
    this.state.clearErrorBanner();
  }
}
