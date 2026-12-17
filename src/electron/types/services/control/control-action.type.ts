import { EControlActionType } from "./control-action-type.type";
import { IControlSendToBlockAction } from "./control-send-to-block.type";

export interface IControlAction {
  type: EControlActionType;
  /** Used when type is SEND_TO_BLOCK. */
  sendToBlock: IControlSendToBlockAction | null;
  /** Used when type is STOP_BLOCKS. */
  stopBlockIds: number[] | null;
  /** Optional message for EXTREME_MESSAGE / WARNING. */
  message: string | null;
}
