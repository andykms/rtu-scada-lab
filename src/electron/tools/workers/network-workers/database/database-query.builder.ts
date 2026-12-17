import { IDatabaseTableConfig } from "../../../../types/blocks/network-blocks/database/database.table-config";
import { EDatabaseFilterTypes } from "../../../../types/blocks/network-blocks/database/data-types/database.filter-types";
import { EDatabaseOperatorTypes } from "../../../../types/blocks/network-blocks/database/data-types/database.operator-types";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import {
  IDatabaseDialect,
  IDatabaseResolvedColumn,
  IDatabaseResolvedFilter,
} from "./database-client.type";

const IDENT_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

export interface IBuiltDatabaseQuery {
  sql: string;
  params: unknown[];
}

export class DatabaseQueryBuilder {
  static insert(
    table: IDatabaseTableConfig,
    values: IDatabaseResolvedColumn[],
    dialect: IDatabaseDialect,
  ): IBuiltDatabaseQuery {
    if (values.length === 0) {
      throw new AppError(
        `INSERT не содержит колонок`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const columns = values.map((column) =>
      dialect.quoteIdent(this.assertIdent(column.fieldName)),
    );
    const params = values.map((column) => column.value);
    const placeholders = params.map((_, index) => dialect.placeholder(index + 1));
    return {
      sql: `INSERT INTO ${this.qualifyTable(table, dialect)} (${columns.join(", ")}) VALUES (${placeholders.join(", ")})`,
      params,
    };
  }

  static update(
    table: IDatabaseTableConfig,
    values: IDatabaseResolvedColumn[],
    filters: IDatabaseResolvedFilter[],
    dialect: IDatabaseDialect,
  ): IBuiltDatabaseQuery {
    if (values.length === 0) {
      throw new AppError(
        `UPDATE не содержит колонок`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    const params: unknown[] = [];
    const assignments = values.map((column) => {
      params.push(column.value);
      return `${dialect.quoteIdent(this.assertIdent(column.fieldName))} = ${dialect.placeholder(params.length)}`;
    });
    const where = this.buildWhere(filters, dialect, params);
    return {
      sql: `UPDATE ${this.qualifyTable(table, dialect)} SET ${assignments.join(", ")}${where}`,
      params,
    };
  }

  static qualifyTable(
    table: IDatabaseTableConfig,
    dialect: IDatabaseDialect,
  ): string {
    const parts: string[] = [];
    if (table.database) {
      parts.push(dialect.quoteIdent(this.assertIdent(table.database)));
    }
    if (table.schema) {
      parts.push(dialect.quoteIdent(this.assertIdent(table.schema)));
    }
    parts.push(dialect.quoteIdent(this.assertIdent(table.table)));
    return parts.join(".");
  }

  private static buildWhere(
    filters: IDatabaseResolvedFilter[],
    dialect: IDatabaseDialect,
    params: unknown[],
  ): string {
    if (filters.length === 0) {
      return "";
    }
    const clauses: string[] = [];
    filters.forEach((filter, index) => {
      params.push(filter.value);
      const clause = `${dialect.quoteIdent(this.assertIdent(filter.fieldName))} ${this.filterOperator(filter.filterType)} ${dialect.placeholder(params.length)}`;
      clauses.push(clause);
      if (index < filters.length - 1) {
        clauses.push(this.logicalOperator(filter.operatorNextFilter));
      }
    });
    return ` WHERE ${clauses.join(" ")}`;
  }

  private static filterOperator(type: EDatabaseFilterTypes): string {
    switch (type) {
      case EDatabaseFilterTypes.EQUAL:
        return "=";
      case EDatabaseFilterTypes.MORE:
        return ">";
      case EDatabaseFilterTypes.LESS:
        return "<";
      case EDatabaseFilterTypes.MORE_OR_EQUAL:
        return ">=";
      case EDatabaseFilterTypes.LESS_OR_EQUAL:
        return "<=";
      case EDatabaseFilterTypes.NOT_EQUAL:
        return "<>";
      default:
        throw new AppError(
          `Неизвестный тип фильтра БД`,
          EAppErrorCodes.NotFullConfigurations,
        );
    }
  }

  private static logicalOperator(
    operator: EDatabaseOperatorTypes | null,
  ): string {
    return operator === EDatabaseOperatorTypes.OR ? "OR" : "AND";
  }

  private static assertIdent(identifier: string): string {
    if (!IDENT_PATTERN.test(identifier)) {
      throw new AppError(
        `Недопустимое имя идентификатора БД: ${identifier}`,
        EAppErrorCodes.NotFullConfigurations,
      );
    }
    return identifier;
  }
}
