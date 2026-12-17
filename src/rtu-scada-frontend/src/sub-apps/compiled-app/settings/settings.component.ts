import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SettingsComponent as ConstructorSettingsComponent } from '../../contrustor-app/settings/settings.component';
import { LanguageProvider } from '../../../libraries/language/language.directive';
import { PaperText } from '../../../paper-ui/base/text/text.directive';

@Component({
  selector: 'compiled-app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ConstructorSettingsComponent, PaperText],
})
export class CompiledSettingsComponent extends LanguageProvider {}
