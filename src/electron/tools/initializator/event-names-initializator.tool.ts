import { EventName } from "../../classes/events/frontend/event-name.class";
import { IBaseBlock } from "../../types/blocks/base-block.type";
import { IEventName } from "../../types/events/frontend/event-name.type";
import {
  EConverterEventType,
  IConverterEventName,
} from "../../types/events/frontend/internal/converter-event.type";
import {
  EGraphsEventType,
  IGraphsEventName,
} from "../../types/events/frontend/internal/graphs-event.type";
import {
  EIndicatorsEventType,
  IIndicatorsEventName,
} from "../../types/events/frontend/internal/indicators-event.type";
import {
  EInteractionEventType,
  IInteractionEventName,
} from "../../types/events/frontend/internal/interaction-event.type";
import {
  EMediaEventType,
  IMediaEventName,
} from "../../types/events/frontend/internal/media-event.type";
import {
  EComEventType,
  IComEventName,
} from "../../types/events/frontend/network/com-event.type";
import {
  EDatabaseEventType,
  IDatabaseEventName,
} from "../../types/events/frontend/network/database-event.type";
import {
  EHttpClientEventType,
  IHttpClientEventName,
} from "../../types/events/frontend/network/http-client-event.type";
import {
  EModbusRtuEventType,
  IModbusRtuEventName,
} from "../../types/events/frontend/network/modbus-rtu-event.type";
import {
  EModbusTcpEventType,
  IModbusTcpEventName,
} from "../../types/events/frontend/network/modbus-tcp-event.type";
import {
  EMqttEventType,
  IMqttClientEventName,
} from "../../types/events/frontend/network/mqtt-client-event.type";
import {
  ETcpClientEventType,
  ITcpClientEventName,
} from "../../types/events/frontend/network/tcp-client-event.type";
import {
  ETcpServerEventType,
  ITcpServerEventName,
} from "../../types/events/frontend/network/tcp-server-event.type";

export interface IWorkerEventNames<TFrontend extends IEventName<string>> {
  eventName: string;
  errorEventName: string;
  frontendEvents: TFrontend[];
}

export class EventNamesInitializatorTool {
  static createTcpServerEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<ITcpServerEventName> {
    return this.create(
      block.blockId,
      "TCP_SERVER",
      Object.values(ETcpServerEventType),
    );
  }

  static createTcpClientEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<ITcpClientEventName> {
    return this.create(
      block.blockId,
      "TCP_CLIENT",
      Object.values(ETcpClientEventType),
    );
  }

  static createMqttClientEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IMqttClientEventName> {
    return this.create(
      block.blockId,
      "MQTT_CLIENT",
      Object.values(EMqttEventType),
    );
  }

  static createComEvents(block: IBaseBlock): IWorkerEventNames<IComEventName> {
    return this.create(block.blockId, "COM", Object.values(EComEventType));
  }

  static createDatabaseEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IDatabaseEventName> {
    return this.create(
      block.blockId,
      "DATABASE",
      Object.values(EDatabaseEventType),
    );
  }

  static createHttpClientEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IHttpClientEventName> {
    return this.create(
      block.blockId,
      "HTTP_CLIENT",
      Object.values(EHttpClientEventType),
    );
  }

  static createModbusTcpEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IModbusTcpEventName> {
    return this.create(
      block.blockId,
      "MODBUS_TCP",
      Object.values(EModbusTcpEventType),
    );
  }

  static createModbusRtuEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IModbusRtuEventName> {
    return this.create(
      block.blockId,
      "MODBUS_RTU",
      Object.values(EModbusRtuEventType),
    );
  }

  static createConverterEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IConverterEventName> {
    return this.create(
      block.blockId,
      "CONVERTER",
      Object.values(EConverterEventType),
    );
  }

  static createIndicatorsEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IIndicatorsEventName> {
    return this.create(
      block.blockId,
      "INDICATORS",
      Object.values(EIndicatorsEventType),
    );
  }

  static createGraphsEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IGraphsEventName> {
    return this.create(block.blockId, "GRAPHS", Object.values(EGraphsEventType));
  }

  static createMediaEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IMediaEventName> {
    return this.create(block.blockId, "MEDIA", Object.values(EMediaEventType));
  }

  static createInteractionEvents(
    block: IBaseBlock,
  ): IWorkerEventNames<IInteractionEventName> {
    return this.create(
      block.blockId,
      "INTERACTION",
      Object.values(EInteractionEventType),
    );
  }

  static interactionEventName(
    blockId: number,
    type: EInteractionEventType,
  ): string {
    return `${blockId}_INTERACTION_${type}`;
  }

  static createMessageQueueEvents() {
    return {
      errorEventName: "MESSAGE_QUEUE_ERROR",
      sendEventName: "SEND_MESSAGE_QUEUE",
      giveEventName: "GIVE_MESSAGE_QUEUE",
    };
  }

  static createOrchestratorEvents() {
    return {
      errorEventName: "ORCHESTRATOR_ERROR",
      sendEventName: "ORCHESTRATOR_SEND",
      giveEventName: "ORCHESTRATOR_GIVE",
    };
  }

  static createControlServiceEvents() {
    return {
      emergencyEventName: "CONTROL_SERVICE_EMERGENCY",
      warningEventName: "CONTROL_SERVICE_WARNING",
    };
  }

  static createScenarioEvents() {
    return {
      startEventName: "SCENARIO_START",
      actionEventName: "SCENARIO_ACTION",
      endEventName: "SCENARIO_END",
    };
  }

  private static create<T extends string>(
    blockId: number,
    prefix: string,
    types: T[],
  ): IWorkerEventNames<IEventName<T>> {
    return {
      eventName: `${blockId}_${prefix}`,
      errorEventName: `${blockId}_${prefix}_ERROR`,
      frontendEvents: types.map(
        (type) => new EventName(`${blockId}_${prefix}_${type}`, type),
      ),
    };
  }
}
