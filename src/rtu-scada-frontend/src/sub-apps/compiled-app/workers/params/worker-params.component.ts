import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  Type,
  computed,
  inject,
  input,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { EMPTY } from 'rxjs';
import {
  DIALOG_CONTEXT,
  DialogContext,
} from '../../../../libraries/dialog/dialog-context';
import type {
  ICreateBlockDialogData,
  TEditableBlock,
} from '../../../contrustor-app/project/create-block-forms/shared/create-block-dialog.model';
import { TcpServerComponent } from '../../../contrustor-app/project/create-block-forms/tcp-server/tcp-server.component';
import { TcpClientComponent } from '../../../contrustor-app/project/create-block-forms/tcp-client/tcp-client.component';
import { MqttClientComponent } from '../../../contrustor-app/project/create-block-forms/mqtt-client/mqtt-client.component';
import { HttpClientComponent } from '../../../contrustor-app/project/create-block-forms/http-client/http-client.component';
import { ModbusRtuComponent } from '../../../contrustor-app/project/create-block-forms/modbus-rtu/modbus-rtu.component';
import { ModbusTcpComponent } from '../../../contrustor-app/project/create-block-forms/modbus-tcp/modbus-tcp.component';
import { ComComponent } from '../../../contrustor-app/project/create-block-forms/com/com.component';
import { DatabaseComponent } from '../../../contrustor-app/project/create-block-forms/database/database.component';
import { ConverterComponent } from '../../../contrustor-app/project/create-block-forms/converter/converter.component';
import { GraphsComponent } from '../../../contrustor-app/project/create-block-forms/graphs/graphs.component';
import { IndicatorsComponent } from '../../../contrustor-app/project/create-block-forms/indicators/indicators.component';
import { MediaComponent } from '../../../contrustor-app/project/create-block-forms/media/media.component';
import { InteractionComponent } from '../../../contrustor-app/project/create-block-forms/interaction/interaction.component';
import { EWorkerBlockType } from '../../../../../../electron/types/workers/worker-block-types.type';
import { LanguageProvider } from '../../../../libraries/language/language.directive';
import { PaperText } from '../../../../paper-ui/base/text/text.directive';

@Component({
  selector: 'compiled-worker-params',
  templateUrl: './worker-params.component.html',
  styleUrls: ['./worker-params.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet, PaperText],
})
export class CompiledWorkerParamsComponent extends LanguageProvider {
  private readonly parentInjector = inject(Injector);

  readonly block = input.required<TEditableBlock>();
  readonly blockType = input.required<EWorkerBlockType>();
  readonly inputBlocks = input<number[]>([]);
  readonly outputBlocks = input<number[]>([]);

  readonly formType = computed(() => resolveFormType(this.blockType()));

  readonly formInjector = computed(() => {
    const block = this.block();
    const data: ICreateBlockDialogData<TEditableBlock> = {
      blockId: block.blockId,
      isEdit: true,
      initialBlock: block,
      initialBlocks: [block],
      inputBlocks: this.inputBlocks(),
      outputBlocks: this.outputBlocks(),
    };

    const context: DialogContext<unknown, ICreateBlockDialogData<TEditableBlock>> =
      {
        data,
        mainAction$: EMPTY,
        otherAction$: EMPTY,
        completeWith: () => undefined,
        setMainActionEnabled: () => undefined,
        $implicit: { complete: () => undefined },
      };

    return Injector.create({
      providers: [{ provide: DIALOG_CONTEXT, useValue: context }],
      parent: this.parentInjector,
    });
  });
}

function resolveFormType(blockType: EWorkerBlockType): Type<unknown> | null {
  switch (blockType) {
    case EWorkerBlockType.TCP_SERVER:
      return TcpServerComponent;
    case EWorkerBlockType.TCP_CLIENT:
      return TcpClientComponent;
    case EWorkerBlockType.MQTT_CLIENT:
      return MqttClientComponent;
    case EWorkerBlockType.HTTP_CLIENT:
      return HttpClientComponent;
    case EWorkerBlockType.MODBUS_RTU:
      return ModbusRtuComponent;
    case EWorkerBlockType.MODBUS_TCP:
      return ModbusTcpComponent;
    case EWorkerBlockType.COM:
      return ComComponent;
    case EWorkerBlockType.DATABASE:
      return DatabaseComponent;
    case EWorkerBlockType.CONVERTER:
      return ConverterComponent;
    case EWorkerBlockType.GRAPHS:
      return GraphsComponent;
    case EWorkerBlockType.INDICATORS:
      return IndicatorsComponent;
    case EWorkerBlockType.MEDIA:
      return MediaComponent;
    case EWorkerBlockType.INTERACTION:
      return InteractionComponent;
    default:
      return null;
  }
}
