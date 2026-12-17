import type { IProjectFile } from '../../../../../electron/types/project/project-file/project-file.type';
import type { TEditableBlock } from '../../contrustor-app/project/create-block-forms/shared/create-block-dialog.model';
import { EWorkerBlockType } from '../../../../../electron/types/workers/worker-block-types.type';

export interface IResolvedBlock {
  block: TEditableBlock;
  blockType: EWorkerBlockType;
}

export function findBlockInProject(
  project: IProjectFile | null,
  blockId: number,
): IResolvedBlock | null {
  if (!project) {
    return null;
  }
  const net = project.projectData.blocks.networkBlocks;
  const internal = project.projectData.blocks.internalBlocks;

  const pairs: Array<[EWorkerBlockType, TEditableBlock[]]> = [
    [EWorkerBlockType.TCP_SERVER, net.tcpServers],
    [EWorkerBlockType.TCP_CLIENT, net.tcpClients],
    [EWorkerBlockType.MQTT_CLIENT, net.mqttClients],
    [EWorkerBlockType.HTTP_CLIENT, net.httpClients],
    [EWorkerBlockType.MODBUS_RTU, net.modbusRtu],
    [EWorkerBlockType.MODBUS_TCP, net.modbusTcp],
    [EWorkerBlockType.DATABASE, net.database],
    [EWorkerBlockType.COM, net.com],
    [EWorkerBlockType.CONVERTER, internal.converters],
    [EWorkerBlockType.GRAPHS, internal.graphs],
    [EWorkerBlockType.INDICATORS, internal.indicators],
    [EWorkerBlockType.MEDIA, internal.media],
    [EWorkerBlockType.INTERACTION, internal.interactions],
  ];

  for (const [blockType, list] of pairs) {
    const block = list.find((b) => b.blockId === blockId);
    if (block) {
      return { block, blockType };
    }
  }
  return null;
}
