import ModbusRTU from "modbus-serial";

import { IComConnectOptions } from "../../../../types/blocks/network-blocks/com/com-connect-options.type";
import { IModbusCommand } from "../../../../types/blocks/network-blocks/modbus/modbus-command.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ModbusCommandExecutor } from "../modbus/modbus-command.executor";
import {
  IModbusProtocolClient,
  IModbusReadResult,
} from "../modbus/modbus-protocol.client";

export class ModbusRtuClient implements IModbusProtocolClient {
  private client: ModbusRTU | null = null;

  constructor(private readonly connection: IComConnectOptions) {}

  get connected() {
    return this.client?.isOpen === true;
  }

  async connect(): Promise<void> {
    await this.disconnect();
    if (!this.connection.comPort) {
      throw new AppError(
        `Не указан COM-порт для Modbus RTU`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const client = new ModbusRTU();
    client.setTimeout(2000);
    await client.connectRTUBuffered(this.connection.comPort, {
      baudRate: this.connection.baudRate,
      dataBits: this.resolveDataBits(),
      stopBits: this.resolveStopBits(),
      parity: this.connection.isParity ? "even" : "none",
    });
    this.client = client;
  }

  async disconnect(): Promise<void> {
    if (!this.client) {
      return;
    }
    const client = this.client;
    this.client = null;
    await new Promise<void>((resolve) => {
      client.close(() => resolve());
    });
  }

  async execute(command: IModbusCommand): Promise<IModbusReadResult> {
    if (!this.client) {
      throw new AppError(
        `Modbus RTU клиент не подключён`,
        EAppErrorCodes.NetworkConnectionFailed,
      );
    }
    return ModbusCommandExecutor.execute(this.client, command);
  }

  private resolveDataBits(): 5 | 6 | 7 | 8 {
    const bits = this.connection.dataBits;
    if (bits === 5 || bits === 6 || bits === 7 || bits === 8) {
      return bits;
    }
    return 8;
  }

  private resolveStopBits(): 1 | 2 {
    return this.connection.stopBits === 2 ? 2 : 1;
  }
}
