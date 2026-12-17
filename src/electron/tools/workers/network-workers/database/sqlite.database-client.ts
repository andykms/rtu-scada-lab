import Database from "better-sqlite3";

import { IDatabaseConnectionConfig } from "../../../../types/blocks/network-blocks/database/database.connection-config.type";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { ACDatabaseClient } from "./ac-database.client";
import {
  IDatabaseDialect,
  IDatabaseQueryResult,
} from "./database-client.type";

const SQLITE_DIALECT: IDatabaseDialect = {
  placeholder: () => "?",
  quoteIdent: (identifier) => `"${identifier.replace(/"/g, '""')}"`,
};

export class SqliteDatabaseClient extends ACDatabaseClient {
  readonly dialect = SQLITE_DIALECT;
  private database: Database.Database | null = null;

  constructor(private readonly connection: IDatabaseConnectionConfig) {
    super();
  }

  get connected() {
    return this.database != null && this.database.open;
  }

  async connect(): Promise<void> {
    await this.disconnect();
    if (!this.connection.databaseName) {
      throw new AppError(
        `Не указан путь к файлу SQLite`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    this.database = new Database(this.connection.databaseName, {
      fileMustExist: false,
      timeout: 10000,
    });
  }

  async disconnect(): Promise<void> {
    if (!this.database) {
      return;
    }
    const database = this.database;
    this.database = null;
    database.close();
  }

  async query(sql: string, params: unknown[] = []): Promise<IDatabaseQueryResult> {
    if (!this.database) {
      throw new AppError(
        `SQLite клиент не подключён`,
        EAppErrorCodes.NetworkConnectionFailed,
      );
    }
    const statement = this.database.prepare(sql);
    if (statement.reader) {
      const rows = statement.all(...params);
      return { rows, rowCount: rows.length };
    }
    const result = statement.run(...params);
    return { rows: [], rowCount: result.changes };
  }
}
