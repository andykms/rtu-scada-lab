import ModbusRTU from "modbus-serial";

import { IModbusCommand } from "../../../../types/blocks/network-blocks/modbus/modbus-command.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { IModbusReadResult } from "./modbus-protocol.client";

export enum EModbusFunctionCode {
  READ_COILS = 1,
  READ_DISCRETE_INPUTS = 2,
  READ_HOLDING_REGISTERS = 3,
  READ_INPUT_REGISTERS = 4,
  WRITE_SINGLE_COIL = 5,
  WRITE_SINGLE_REGISTER = 6,
  WRITE_MULTIPLE_COILS = 15,
  WRITE_MULTIPLE_REGISTERS = 16,
}

export class ModbusCommandExecutor {
  static describe(command: IModbusCommand): string {
    return `FC${command.codeFunction} slave=${command.slaveId} addr=${command.address} len=${command.length}`;
  }

  static async execute(
    client: ModbusRTU,
    command: IModbusCommand,
  ): Promise<IModbusReadResult> {
    client.setID(command.slaveId);
    switch (command.codeFunction) {
      case EModbusFunctionCode.READ_COILS: {
        const result = await client.readCoils(command.address, command.length);
        return { data: result.data.map((bit) => (bit ? 1 : 0)) };
      }
      case EModbusFunctionCode.READ_DISCRETE_INPUTS: {
        const result = await client.readDiscreteInputs(
          command.address,
          command.length,
        );
        return { data: result.data.map((bit) => (bit ? 1 : 0)) };
      }
      case EModbusFunctionCode.READ_HOLDING_REGISTERS: {
        const result = await client.readHoldingRegisters(
          command.address,
          command.length,
        );
        return { data: result.data };
      }
      case EModbusFunctionCode.READ_INPUT_REGISTERS: {
        const result = await client.readInputRegisters(
          command.address,
          command.length,
        );
        return { data: result.data };
      }
      case EModbusFunctionCode.WRITE_SINGLE_COIL: {
        await client.writeCoil(command.address, this.asBoolean(command.value));
        return { data: [this.asBoolean(command.value) ? 1 : 0] };
      }
      case EModbusFunctionCode.WRITE_SINGLE_REGISTER: {
        const value = this.requireValue(command);
        await client.writeRegister(command.address, value);
        return { data: [value] };
      }
      case EModbusFunctionCode.WRITE_MULTIPLE_COILS: {
        const states = this.repeatBoolean(command);
        await client.writeCoils(command.address, states);
        return { data: states.map((bit) => (bit ? 1 : 0)) };
      }
      case EModbusFunctionCode.WRITE_MULTIPLE_REGISTERS: {
        const values = this.repeatNumber(command);
        await client.writeRegisters(command.address, values);
        return { data: values };
      }
      default:
        throw new AppError(
          `Неподдерживаемый код функции Modbus: ${command.codeFunction}`,
          EAppErrorCodes.NotReleased,
        );
    }
  }

  private static requireValue(command: IModbusCommand): number {
    if (command.value == null || Number.isNaN(command.value)) {
      throw new AppError(
        `Для записи Modbus не задано значение`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    return command.value;
  }

  private static asBoolean(value: number | undefined): boolean {
    return (value ?? 0) !== 0;
  }

  private static repeatBoolean(command: IModbusCommand): boolean[] {
    const bit = this.asBoolean(command.value);
    return Array.from({ length: command.length }, () => bit);
  }

  private static repeatNumber(command: IModbusCommand): number[] {
    const value = this.requireValue(command);
    return Array.from({ length: command.length }, () => value);
  }
}
