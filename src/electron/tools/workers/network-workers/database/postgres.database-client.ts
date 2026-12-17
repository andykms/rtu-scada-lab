import { Client } from "pg";

import { IDatabaseConnectionConfig } from "../../../../types/blocks/network-blocks/database/database.connection-config.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ACDatabaseClient } from "./ac-database.client";
import {
  IDatabaseDialect,
  IDatabaseQueryResult,
} from "./database-client.type";

const POSTGRES_DIALECT: IDatabaseDialect = {
  placeholder: (index) => `$${index}`,
  quoteIdent: (identifier) => `"${identifier.replace(/"/g, '""')}"`,
};

export class PostgresDatabaseClient extends ACDatabaseClient {
  readonly dialect = POSTGRES_DIALECT;
  private client: Client | null = null;

  constructor(private readonly connection: IDatabaseConnectionConfig) {
    super();
  }

  get connected() {
    return this.client != null;
  }

  async connect(): Promise<void> {
    await this.disconnect();
    if (
      !this.connection.host ||
      this.connection.port == null ||
      !this.connection.databaseName
    ) {
      throw new AppError(
        `Неполная конфигурация подключения PostgreSQL`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const client = new Client({
      host: this.connection.host,
      port: this.connection.port,
      user: this.connection.username ?? undefined,
      password: this.connection.password ?? undefined,
      database: this.connection.databaseName,
      connectionTimeoutMillis: 10000,
    });
    await client.connect();
    this.client = client;
  }

  async disconnect(): Promise<void> {
    if (!this.client) {
      return;
    }
    const client = this.client;
    this.client = null;
    await client.end();
  }

  async query(sql: string, params: unknown[] = []): Promise<IDatabaseQueryResult> {
    if (!this.client) {
      throw new AppError(
        `PostgreSQL клиент не подключён`,
        EAppErrorCodes.NetworkConnectionFailed,
      );
    }
    const result = await this.client.query(sql, params);
    return {
      rows: result.rows,
      rowCount: result.rowCount ?? result.rows.length,
    };
  }
}
