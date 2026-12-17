import ModbusRTU from "modbus-serial";

import { IModbusCommand } from "../../../../types/blocks/network-blocks/modbus/modbus-command.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ModbusCommandExecutor } from "../modbus/modbus-command.executor";
import {
  IModbusProtocolClient,
  IModbusReadResult,
} from "../modbus/modbus-protocol.client";

export class ModbusTcpClient implements IModbusProtocolClient {
  private client: ModbusRTU | null = null;

  constructor(
    private readonly host: string,
    private readonly port: number,
  ) {}

  get connected() {
    return this.client?.isOpen === true;
  }

  async connect(): Promise<void> {
    await this.disconnect();
    if (!this.host || this.port == null || this.port < 1) {
      throw new AppError(
        `Неполная конфигурация подключения Modbus TCP`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const client = new ModbusRTU();
    client.setTimeout(2000);
    await client.connectTCP(this.host, { port: this.port });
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
        `Modbus TCP клиент не подключён`,
        EAppErrorCodes.NetworkConnectionFailed,
      );
    }
    return ModbusCommandExecutor.execute(this.client, command);
  }
}
