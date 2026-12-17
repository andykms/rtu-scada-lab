import { IDatabaseTableConfig } from "../../../../types/blocks/network-blocks/database/database.table-config";
import { EDatabaseFilterTypes } from "../../../../types/blocks/network-blocks/database/data-types/database.filter-types";
import { EDatabaseOperatorTypes } from "../../../../types/blocks/network-blocks/database/data-types/database.operator-types";

export interface IDatabaseQueryResult {
  rows: unknown[];
  rowCount: number;
}

export interface IDatabaseResolvedColumn {
  fieldName: string;
  value: unknown;
}

export interface IDatabaseResolvedFilter {
  fieldName: string;
  filterType: EDatabaseFilterTypes;
  value: unknown;
  operatorNextFilter: EDatabaseOperatorTypes | null;
}

export interface IDatabaseDialect {
  placeholder(index: number): string;
  quoteIdent(identifier: string): string;
}

export interface IDatabaseClient {
  readonly dialect: IDatabaseDialect;
  readonly connected: boolean;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<IDatabaseQueryResult>;
  insert(
    table: IDatabaseTableConfig,
    values: IDatabaseResolvedColumn[],
  ): Promise<IDatabaseQueryResult>;
  update(
    table: IDatabaseTableConfig,
    values: IDatabaseResolvedColumn[],
    filters: IDatabaseResolvedFilter[],
  ): Promise<IDatabaseQueryResult>;
}
