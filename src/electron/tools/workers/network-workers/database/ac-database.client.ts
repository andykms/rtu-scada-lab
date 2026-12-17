import { IDatabaseTableConfig } from "../../../../types/blocks/network-blocks/database/database.table-config";
import { DatabaseQueryBuilder } from "./database-query.builder";
import {
  IDatabaseClient,
  IDatabaseDialect,
  IDatabaseQueryResult,
  IDatabaseResolvedColumn,
  IDatabaseResolvedFilter,
} from "./database-client.type";

export abstract class ACDatabaseClient implements IDatabaseClient {
  abstract readonly dialect: IDatabaseDialect;
  abstract readonly connected: boolean;
  abstract connect(): Promise<void>;
  abstract disconnect(): Promise<void>;
  abstract query(sql: string, params?: unknown[]): Promise<IDatabaseQueryResult>;

  async insert(
    table: IDatabaseTableConfig,
    values: IDatabaseResolvedColumn[],
  ): Promise<IDatabaseQueryResult> {
    const built = DatabaseQueryBuilder.insert(table, values, this.dialect);
    return this.query(built.sql, built.params);
  }

  async update(
    table: IDatabaseTableConfig,
    values: IDatabaseResolvedColumn[],
    filters: IDatabaseResolvedFilter[],
  ): Promise<IDatabaseQueryResult> {
    const built = DatabaseQueryBuilder.update(table, values, filters, this.dialect);
    return this.query(built.sql, built.params);
  }
}
