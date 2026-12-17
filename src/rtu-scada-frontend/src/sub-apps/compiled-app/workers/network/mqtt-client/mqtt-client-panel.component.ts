import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EWorkerBlockType } from '../../../../../../../electron/types/workers/worker-block-types.type';
import type { TEditableBlock } from '../../../../contrustor-app/project/create-block-forms/shared/create-block-dialog.model';
import type { ICompiledFeedEvent } from '../../../../../libraries/compiled-app-state/compiled-app-event.type';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import { CompiledNetworkWorkerPanelComponent } from '../network-worker-panel.component';

@Component({
  selector: 'compiled-mqtt-client-panel',
  template: `
    <compiled-network-worker-panel
      [block]="block()"
      [blockType]="blockType"
      [events]="events()"
      [title]="title()"
    ></compiled-network-worker-panel>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CompiledNetworkWorkerPanelComponent],
})
export class CompiledMqttClientPanelComponent extends LanguageProvider {
  readonly block = input.required<TEditableBlock>();
  readonly events = input<ICompiledFeedEvent[]>([]);
  readonly blockType = EWorkerBlockType.MQTT_CLIENT;
  readonly title = computed(() => (this.labels() as Record<string, string>)['mqttClient'] ?? '');
}
