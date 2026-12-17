/** IPC-каналы, по которым main шлёт события во фронтенд compiled-режима. */
export enum ECompiledFrontendIpcChannel {
  STATUS = "compiled:status",
  DEBUG = "compiled:debug",
  CONTROL = "compiled:control",
  TCP_SERVER = "compiled:tcp-server",
  TCP_CLIENT = "compiled:tcp-client",
  MQTT_CLIENT = "compiled:mqtt-client",
  COM = "compiled:com",
  DATABASE = "compiled:database",
  HTTP_CLIENT = "compiled:http-client",
  MODBUS_TCP = "compiled:modbus-tcp",
  MODBUS_RTU = "compiled:modbus-rtu",
  CONVERTER = "compiled:converter",
  INDICATORS = "compiled:indicators",
  GRAPHS = "compiled:graphs",
  MEDIA = "compiled:media",
  INTERACTION = "compiled:interaction",
  SCENARIO = "compiled:scenario",
}

export interface ICompiledFrontendBridgePayload<T = unknown> {
  eventName: string;
  data: T;
}
