import { IComConnectOptions } from "../../blocks/network-blocks/com/com-connect-options.type";
import { IDatabaseConnectionConfig } from "../../blocks/network-blocks/database/database.connection-config.type";

export interface ITcpClientNetworkSettings {
  host: string;
  port: number;
}

export interface IMqttClientNetworkSettings {
  host: string;
  port: number;
  topic?: string;
  username?: string | null;
  password?: string | null;
  clientId?: string | null;
}

export interface IComNetworkSettings extends Partial<IComConnectOptions> {}

export interface IModbusTcpNetworkSettings {
  host: string;
  port: number;
}

export interface IModbusRtuNetworkSettings extends Partial<IComConnectOptions> {}

export type TDatabaseNetworkSettings = Partial<IDatabaseConnectionConfig>;

export interface ITcpServerNetworkSettings {
  port: number;
}
