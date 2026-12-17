import { IModbusCommand } from "../../../../types/blocks/network-blocks/modbus/modbus-command.type";

export interface IModbusReadResult {
  data: number[];
}

export interface IModbusProtocolClient {
  readonly connected: boolean;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  execute(command: IModbusCommand): Promise<IModbusReadResult>;
}
