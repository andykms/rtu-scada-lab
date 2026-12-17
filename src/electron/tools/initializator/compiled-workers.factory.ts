import { IBaseBlock } from "../../types/blocks/base-block.type";
import { IProjectFile } from "../../types/project/project-file/project-file.type";
import { IQueueWorker } from "../../types/message-queue/queue-worker.type";
import { IBaseWorker } from "../../types/workers/base-worker.type";
import { ControlEventEmitter } from "../event-emitter/control-event-emitter.tool";
import { DebugEventEmitter } from "../event-emitter/debug-event-emitter.tool";
import { FrontendConverterEventEmmiterTool } from "../event-emitter/frontend-event-emitters/internal/converter-event-emmiter.tool";
import { FrontendGraphsEventEmmiterTool } from "../event-emitter/frontend-event-emitters/internal/graphs-event-emmiter.tool";
import { FrontendIndicatorsEventEmmiterTool } from "../event-emitter/frontend-event-emitters/internal/indicators-event-emmiter.tool";
import { FrontendInteractionEventEmmiterTool } from "../event-emitter/frontend-event-emitters/internal/interaction-event-emmiter.tool";
import { FrontendMediaEventEmmiterTool } from "../event-emitter/frontend-event-emitters/internal/media-event-emmiter.tool";
import { FrontendComEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/com-event-emmiter.tool";
import { FrontendDatabaseEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/database-event-emmiter.tool";
import { FrontendHttpClientEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/http-client-event-emmiter.tool";
import { FrontendModbusRtuEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/modbus-rtu-event-emmiter.tool";
import { FrontendModbusTcpEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/modbus-tcp-event-emmiter.tool";
import { FrontendMqttClientEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/mqtt-client-event-emmiter.tool";
import { FrontendTcpClientEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/tcp-client-event-emmiter.tool";
import { FrontendTcpServerEventEmmiterTool } from "../event-emitter/frontend-event-emitters/network/tcp-server-event-emmiter.tool";
import { StatusEventEmitter } from "../event-emitter/status-event-emitter.tool";
import { EventEmitterTool } from "../event-emitter/worker-event-emitter.tool";
import { ConverterWorker } from "../workers/internal-workers/converter/converter.worker";
import { GraphsWorker } from "../workers/internal-workers/graphs/graphs.worker";
import { IndicatorsWorker } from "../workers/internal-workers/indicators/indicators.worker";
import { InteractionWorker } from "../workers/internal-workers/interaction/interaction.worker";
import { MediaWorker } from "../workers/internal-workers/media/media.worker";
import { ComWorker } from "../workers/network-workers/com/com.worker";
import { DatabaseWorker } from "../workers/network-workers/database/database.worker";
import { HttpClientWorker } from "../workers/network-workers/http-client/http-client.worker";
import { ModbusRtuWorker } from "../workers/network-workers/modbus-rtu/modbus-rtu.worker";
import { ModbusTcpWorker } from "../workers/network-workers/modbus-tcp/modbus-tcp.worker";
import { MqttClientWorker } from "../workers/network-workers/mqtt-client/mqtt-client.worker";
import { TcpClientWorker } from "../workers/network-workers/tcp-client/tcp-client.worker";
import { TcpServerWorker } from "../workers/network-workers/tcp-server/tcp-server.worker";
import { EventNamesInitializatorTool } from "./event-names-initializator.tool";

export interface ICompiledFrontendEmitters {
  tcpServers: FrontendTcpServerEventEmmiterTool | null;
  tcpClients: FrontendTcpClientEventEmmiterTool | null;
  mqttClients: FrontendMqttClientEventEmmiterTool | null;
  modbusTcp: FrontendModbusTcpEventEmmiterTool | null;
  modbusRtu: FrontendModbusRtuEventEmmiterTool | null;
  httpClients: FrontendHttpClientEventEmmiterTool | null;
  database: FrontendDatabaseEventEmmiterTool | null;
  com: FrontendComEventEmmiterTool | null;
  media: FrontendMediaEventEmmiterTool | null;
  indicators: FrontendIndicatorsEventEmmiterTool | null;
  graphs: FrontendGraphsEventEmmiterTool | null;
  converters: FrontendConverterEventEmmiterTool | null;
  interactions: FrontendInteractionEventEmmiterTool | null;
}

export interface ICompiledWorkersBundle {
  workers: IBaseWorker<IBaseBlock>[];
  inputWorkers: IQueueWorker[];
  workerEvents: string[];
  workerErrorEvents: string[];
  frontendEmitters: ICompiledFrontendEmitters;
}

export class CompiledWorkersFactory {
  static create(
    project: IProjectFile,
    workersEventEmitter: EventEmitterTool,
    statusEventEmitter: StatusEventEmitter,
  ): ICompiledWorkersBundle {
    const network = project.projectData.blocks.networkBlocks;
    const internal = project.projectData.blocks.internalBlocks;

    const frontendEmitters: ICompiledFrontendEmitters = {
      tcpServers: network.tcpServers.length
        ? new FrontendTcpServerEventEmmiterTool()
        : null,
      tcpClients: network.tcpClients.length
        ? new FrontendTcpClientEventEmmiterTool()
        : null,
      mqttClients: network.mqttClients.length
        ? new FrontendMqttClientEventEmmiterTool()
        : null,
      modbusTcp: network.modbusTcp.length
        ? new FrontendModbusTcpEventEmmiterTool()
        : null,
      modbusRtu: network.modbusRtu.length
        ? new FrontendModbusRtuEventEmmiterTool()
        : null,
      httpClients: network.httpClients.length
        ? new FrontendHttpClientEventEmmiterTool()
        : null,
      database: network.database.length
        ? new FrontendDatabaseEventEmmiterTool()
        : null,
      com: network.com.length ? new FrontendComEventEmmiterTool() : null,
      media: internal.media.length ? new FrontendMediaEventEmmiterTool() : null,
      indicators: internal.indicators.length
        ? new FrontendIndicatorsEventEmmiterTool()
        : null,
      graphs: internal.graphs.length ? new FrontendGraphsEventEmmiterTool() : null,
      converters: internal.converters.length
        ? new FrontendConverterEventEmmiterTool()
        : null,
      interactions: internal.interactions.length
        ? new FrontendInteractionEventEmmiterTool()
        : null,
    };

    const workers: IBaseWorker<IBaseBlock>[] = [];
    const inputWorkers: IQueueWorker[] = [];
    const workerEvents: string[] = [];
    const workerErrorEvents: string[] = [];

    const register = <T extends IBaseWorker<IBaseBlock>>(
      created: T[],
      asInput = true,
    ) => {
      workers.push(...created);
      if (asInput) {
        inputWorkers.push(...(created as unknown as IQueueWorker[]));
      }
    };

    if (frontendEmitters.tcpServers) {
      register(
        network.tcpServers.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createTcpServerEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new TcpServerWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.tcpServers!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.tcpClients) {
      register(
        network.tcpClients.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createTcpClientEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new TcpClientWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.tcpClients!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.mqttClients) {
      register(
        network.mqttClients.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createMqttClientEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new MqttClientWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.mqttClients!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.modbusTcp) {
      register(
        network.modbusTcp.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createModbusTcpEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new ModbusTcpWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.modbusTcp!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.modbusRtu) {
      register(
        network.modbusRtu.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createModbusRtuEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new ModbusRtuWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.modbusRtu!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.httpClients) {
      register(
        network.httpClients.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createHttpClientEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new HttpClientWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.httpClients!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.database) {
      register(
        network.database.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createDatabaseEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new DatabaseWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.database!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.com) {
      register(
        network.com.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createComEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new ComWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.com!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.converters) {
      register(
        internal.converters.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createConverterEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new ConverterWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.converters!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.indicators) {
      register(
        internal.indicators.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createIndicatorsEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new IndicatorsWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.indicators!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.graphs) {
      register(
        internal.graphs.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createGraphsEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new GraphsWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.graphs!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.media) {
      register(
        internal.media.map((blockConfig) => {
          const names = EventNamesInitializatorTool.createMediaEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new MediaWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.media!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    if (frontendEmitters.interactions) {
      register(
        internal.interactions.map((blockConfig) => {
          const names =
            EventNamesInitializatorTool.createInteractionEvents(blockConfig);
          workerEvents.push(names.eventName);
          workerErrorEvents.push(names.errorEventName);
          return new InteractionWorker(
            blockConfig,
            workersEventEmitter,
            names.eventName,
            names.errorEventName,
            frontendEmitters.interactions!,
            names.frontendEvents,
            statusEventEmitter,
          );
        }),
      );
    }

    return {
      workers,
      inputWorkers,
      workerEvents,
      workerErrorEvents,
      frontendEmitters,
    };
  }
}

/** Re-export for callers that need control emitter typing nearby. */
export type { ControlEventEmitter, DebugEventEmitter };
