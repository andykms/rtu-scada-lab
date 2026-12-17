import mysql, { Connection, ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { IDatabaseConnectionConfig } from "../../../../types/blocks/network-blocks/database/database.connection-config.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ACDatabaseClient } from "./ac-database.client";
import {
  IDatabaseDialect,
  IDatabaseQueryResult,
} from "./database-client.type";

const MYSQL_DIALECT: IDatabaseDialect = {
  placeholder: () => "?",
  quoteIdent: (identifier) => `\`${identifier.replace(/`/g, "``")}\``,
};

export class MysqlDatabaseClient extends ACDatabaseClient {
  readonly dialect = MYSQL_DIALECT;
  private connectionClient: Connection | null = null;

  constructor(private readonly connection: IDatabaseConnectionConfig) {
    super();
  }

  get connected() {
    return this.connectionClient != null;
  }

  async connect(): Promise<void> {
    await this.disconnect();
    if (
      !this.connection.host ||
      this.connection.port == null ||
      !this.connection.databaseName
    ) {
      throw new AppError(
        `Неполная конфигурация подключения MySQL`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    this.connectionClient = await mysql.createConnection({
      host: this.connection.host,
      port: this.connection.port,
      user: this.connection.username ?? undefined,
      password: this.connection.password ?? undefined,
      database: this.connection.databaseName,
      compress: false,
      connectTimeout: 10000,
    });
    console.log(this.connectionClient);
  }

  async disconnect(): Promise<void> {
    if (!this.connectionClient) {
      return;
    }
    const client = this.connectionClient;
    this.connectionClient = null;
    await client.end();
  }

  async query(sql: string, params: unknown[] = []): Promise<IDatabaseQueryResult> {
    if (!this.connectionClient) {
      throw new AppError(
        `MySQL клиент не подключён`,
        EAppErrorCodes.NetworkConnectionFailed,
      );
    }
    const [rows] = await this.connectionClient.query(sql, params);
    if (Array.isArray(rows)) {
      return { rows, rowCount: rows.length };
    }
    const header = rows as ResultSetHeader;
    return {
      rows: [] as RowDataPacket[],
      rowCount: header.affectedRows ?? 0,
    };
  }
}
