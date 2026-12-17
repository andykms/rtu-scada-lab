/** TCP server group logging options. */
export interface ILoggerTcpServerGroupOptions {
  logOutgoingToClients: boolean;
  logIncomingFromClients: boolean;
  logTypeErrors: boolean;
}

/**
 * Shared options for client-style network groups
 * (TCP client, MQTT, COM, Modbus, database).
 */
export interface ILoggerClientStyleGroupOptions {
  logOutgoing: boolean;
  logIncoming: boolean;
  logTypeErrors: boolean;
  logConnectionErrors: boolean;
}

/** HTTP client group logging options. */
export interface ILoggerHttpClientGroupOptions {
  logOutgoing: boolean;
  logIncoming: boolean;
  logTypeErrors: boolean;
  logRequestErrors: boolean;
}

/**
 * Per block-family logging. `null` means that family is not logged.
 */
export interface ILoggerBlockGroups {
  tcpServers: ILoggerTcpServerGroupOptions | null;
  tcpClients: ILoggerClientStyleGroupOptions | null;
  mqttClients: ILoggerClientStyleGroupOptions | null;
  com: ILoggerClientStyleGroupOptions | null;
  modbusRtu: ILoggerClientStyleGroupOptions | null;
  modbusTcp: ILoggerClientStyleGroupOptions | null;
  database: ILoggerClientStyleGroupOptions | null;
  httpClients: ILoggerHttpClientGroupOptions | null;
}
