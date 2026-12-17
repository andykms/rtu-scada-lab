import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageProvider } from '../language/language.directive';
import { NotificationService } from './notification.service';
import { PaperText } from '../../paper-ui/base/text/text.directive';
import { PaperButton } from '../../paper-ui/base/button/button.directive';

@Component({
  selector: 'app-notification-host',
  templateUrl: './notification-host.component.html',
  styleUrls: ['./notification-host.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaperText, PaperButton],
})
export class NotificationHostComponent extends LanguageProvider {
  readonly notifications = inject(NotificationService);

  dismiss(id: string): void {
    this.notifications.dismiss(id);
  }

  onAction(id: string): void {
    this.notifications.runAction(id);
  }
}
