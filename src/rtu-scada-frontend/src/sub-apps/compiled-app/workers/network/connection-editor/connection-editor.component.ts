import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { TEditableBlock } from '../../../../contrustor-app/project/create-block-forms/shared/create-block-dialog.model';
import type { ITcpClientBlock } from '../../../../../../../electron/types/blocks/network-blocks/tcp-client/tcp-client.type';
import type { IMqttClientBlock } from '../../../../../../../electron/types/blocks/network-blocks/mqtt-client/mqtt-client.type';
import type { ITcpServerBlock } from '../../../../../../../electron/types/blocks/network-blocks/tcp-server/tcp-server.type';
import type { IModbusTcpBlock } from '../../../../../../../electron/types/blocks/network-blocks/modbus/modbus-tcp.type';
import { EWorkerBlockType } from '../../../../../../../electron/types/workers/worker-block-types.type';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../../../libraries/compiled-app-state/compiled-app-state.service';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';
import { PaperButton } from '../../../../../paper-ui/base/button/button.directive';
import { PaperTextfield } from '../../../../../paper-ui/base/textfield/textfield.component';
import { PaperInput } from '../../../../../paper-ui/base/input/input.directive';
import { PaperLabel } from '../../../../../paper-ui/base/label/label.directive';
import { canReconnectType } from '../../../shared/worker-status.util';

@Component({
  selector: 'compiled-connection-editor',
  templateUrl: './connection-editor.component.html',
  styleUrls: ['./connection-editor.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PaperText,
    PaperButton,
    PaperTextfield,
    PaperInput,
    PaperLabel,
  ],
})
export class CompiledConnectionEditorComponent extends LanguageProvider {
  private readonly state = inject(CompiledAppStateService);
  private readonly fb = new FormBuilder();

  readonly block = input.required<TEditableBlock>();
  readonly blockType = input.required<EWorkerBlockType>();

  readonly busy = signal(false);
  readonly showHost = computed(() => this.blockType() !== EWorkerBlockType.TCP_SERVER);

  readonly canEdit = computed(() => {
    const type = this.blockType();
    if (!canReconnectType(type)) {
      return false;
    }
    const block = this.block() as {
      onDisconnect?: { isCanUserReconnect?: boolean };
    };
    if (
      type === EWorkerBlockType.TCP_CLIENT ||
      type === EWorkerBlockType.MQTT_CLIENT ||
      type === EWorkerBlockType.COM
    ) {
      return !!block.onDisconnect?.isCanUserReconnect;
    }
    return true;
  });

  readonly form = this.fb.nonNullable.group({
    host: ['127.0.0.1', Validators.required],
    port: [8080, [Validators.required, Validators.min(1), Validators.max(65535)]],
  });

  constructor() {
    super();
    effect(() => {
      this.patchFromBlock(this.block(), this.blockType());
    });
  }

  private patchFromBlock(block: TEditableBlock, type: EWorkerBlockType): void {
    if (type === EWorkerBlockType.TCP_CLIENT) {
      const b = block as ITcpClientBlock;
      this.form.patchValue({ host: b.tcpClientHost, port: b.tcpClientPort });
    } else if (type === EWorkerBlockType.MQTT_CLIENT) {
      const b = block as IMqttClientBlock;
      this.form.patchValue({ host: b.mqttHost, port: b.mqttPort });
    } else if (type === EWorkerBlockType.TCP_SERVER) {
      const b = block as ITcpServerBlock;
      this.form.patchValue({ host: '0.0.0.0', port: b.tcpServerPort });
    } else if (type === EWorkerBlockType.MODBUS_TCP) {
      const b = block as IModbusTcpBlock;
      this.form.patchValue({ host: b.tcpHost, port: b.tcpPort });
    }
  }

  async apply(): Promise<void> {
    if (!this.canEdit() || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    const { host, port } = this.form.getRawValue();
    const type = this.blockType();
    const id = this.block().blockId;
    try {
      if (type === EWorkerBlockType.TCP_CLIENT) {
        await this.state.updateTcpClientNetworkSettings(id, { host, port });
      } else if (type === EWorkerBlockType.MQTT_CLIENT) {
        await this.state.updateMqttClientNetworkSettings(id, { host, port });
      } else if (type === EWorkerBlockType.TCP_SERVER) {
        await this.state.updateTcpServerNetworkSettings(id, { port });
      } else if (type === EWorkerBlockType.MODBUS_TCP) {
        await this.state.updateModbusTcpNetworkSettings(id, { host, port });
      }
    } finally {
      this.busy.set(false);
    }
  }

  async reconnect(): Promise<void> {
    this.busy.set(true);
    try {
      await this.state.reconnectWorker(this.blockType(), this.block().blockId);
    } finally {
      this.busy.set(false);
    }
  }
}
