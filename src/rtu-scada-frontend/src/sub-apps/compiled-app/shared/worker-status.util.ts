import { EWorkerStatus } from '../../../../../electron/types/workers/worker-statuses.type';
import { EWorkerBlockType } from '../../../../../electron/types/workers/worker-block-types.type';

/** Keys in LANGUAGE_LABELS for human-readable block type names. */
export function workerBlockTypeLabelKey(type: EWorkerBlockType): string {
  switch (type) {
    case EWorkerBlockType.TCP_SERVER:
      return 'tcpServer';
    case EWorkerBlockType.TCP_CLIENT:
      return 'tcpClient';
    case EWorkerBlockType.MQTT_CLIENT:
      return 'mqttClient';
    case EWorkerBlockType.HTTP_CLIENT:
      return 'httpClient';
    case EWorkerBlockType.MODBUS_RTU:
      return 'modbusRtu';
    case EWorkerBlockType.MODBUS_TCP:
      return 'modbusTcp';
    case EWorkerBlockType.COM:
      return 'comPort';
    case EWorkerBlockType.DATABASE:
      return 'database';
    case EWorkerBlockType.CONVERTER:
      return 'converter';
    case EWorkerBlockType.GRAPHS:
      return 'graphs';
    case EWorkerBlockType.INDICATORS:
      return 'indicators';
    case EWorkerBlockType.MEDIA:
      return 'media';
    case EWorkerBlockType.INTERACTION:
      return 'interaction';
    default:
      return type;
  }
}

/** paper-icon name matching constructor project sidebar. */
export function workerBlockTypeIcon(type: EWorkerBlockType): string {
  switch (type) {
    case EWorkerBlockType.TCP_SERVER:
      return 'server';
    case EWorkerBlockType.TCP_CLIENT:
      return 'client';
    case EWorkerBlockType.MQTT_CLIENT:
      return 'letter';
    case EWorkerBlockType.HTTP_CLIENT:
      return 'http-client';
    case EWorkerBlockType.MODBUS_RTU:
      return 'rs-485';
    case EWorkerBlockType.MODBUS_TCP:
      return 'ethernet';
    case EWorkerBlockType.COM:
      return 'port';
    case EWorkerBlockType.DATABASE:
      return 'database';
    case EWorkerBlockType.CONVERTER:
      return 'convert';
    case EWorkerBlockType.GRAPHS:
      return 'graph';
    case EWorkerBlockType.INDICATORS:
      return 'indicators';
    case EWorkerBlockType.MEDIA:
      return 'media';
    case EWorkerBlockType.INTERACTION:
      return 'interaction';
    default:
      return 'block';
  }
}

export function workerStatusLabelKey(status: EWorkerStatus): string {
  switch (status) {
    case EWorkerStatus.STOPPED:
      return 'compileStatusStopped';
    case EWorkerStatus.READY:
      return 'compileStatusReady';
    case EWorkerStatus.PROCESSES:
      return 'compileStatusProcesses';
    case EWorkerStatus.CRASH:
      return 'compileStatusCrash';
    case EWorkerStatus.INITIALIZES:
      return 'compileStatusInitializes';
    default:
      return 'compileStatusStopped';
  }
}

export function workerStatusClass(status: EWorkerStatus): string {
  switch (status) {
    case EWorkerStatus.READY:
      return 'status-ready';
    case EWorkerStatus.PROCESSES:
      return 'status-processes';
    case EWorkerStatus.CRASH:
      return 'status-crash';
    case EWorkerStatus.INITIALIZES:
      return 'status-init';
    default:
      return 'status-stopped';
  }
}

export const NETWORK_WORKER_TYPES: ReadonlySet<EWorkerBlockType> = new Set([
  EWorkerBlockType.TCP_SERVER,
  EWorkerBlockType.TCP_CLIENT,
  EWorkerBlockType.MQTT_CLIENT,
  EWorkerBlockType.HTTP_CLIENT,
  EWorkerBlockType.MODBUS_RTU,
  EWorkerBlockType.MODBUS_TCP,
  EWorkerBlockType.DATABASE,
  EWorkerBlockType.COM,
]);

export function isNetworkWorkerType(type: EWorkerBlockType): boolean {
  return NETWORK_WORKER_TYPES.has(type);
}

export function canReconnectType(type: EWorkerBlockType): boolean {
  return (
    type === EWorkerBlockType.TCP_CLIENT ||
    type === EWorkerBlockType.MQTT_CLIENT ||
    type === EWorkerBlockType.COM ||
    type === EWorkerBlockType.TCP_SERVER ||
    type === EWorkerBlockType.DATABASE ||
    type === EWorkerBlockType.MODBUS_TCP ||
    type === EWorkerBlockType.MODBUS_RTU
  );
}
