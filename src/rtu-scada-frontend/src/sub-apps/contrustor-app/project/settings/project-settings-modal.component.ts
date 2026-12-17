import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LanguageProvider } from '../../../../libraries/language/language.directive';
import { PaperModalComponent } from '../../../../paper-ui/layout/modal/modal.component';
import { SettingsComponent } from '../../settings/settings.component';

@Component({
  selector: 'constructor-app-project-settings-modal',
  templateUrl: './project-settings-modal.component.html',
  styleUrls: ['./project-settings-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperModalComponent, SettingsComponent],
})
export class ProjectSettingsModalComponent extends LanguageProvider {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  close(): void {
    void this.router.navigate(['..'], { relativeTo: this.route });
  }
}
