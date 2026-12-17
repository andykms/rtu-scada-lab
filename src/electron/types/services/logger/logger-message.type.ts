import { ELoggerDirection } from "./logger-direction.type";
import { ELoggerMessageType } from "./logger-message-type.type";

/**
 * Schema of a single log record (also the target DB table column set).
 */
export interface ILoggerMessage {
  blockId: number;
  blockName: string;
  level: number;
  type: ELoggerMessageType;
  /** ISO timestamp with millisecond precision. */
  timestamp: string;
  direction: ELoggerDirection;
  body: unknown;
}
