import { IDatabaseBlock } from "../../../../types/blocks/network-blocks/database/database.type";
import { EDatabaseVariants } from "../../../../types/blocks/network-blocks/database/database.variants";
import { EAppErrorCodes } from "../../../../classes/app-error/app-error-codes";
import { AppError } from "../../../../classes/app-error/app-error.class";
import { IDatabaseClient } from "./database-client.type";
import { MysqlDatabaseClient } from "./mysql.database-client";
import { PostgresDatabaseClient } from "./postgres.database-client";
import { SqliteDatabaseClient } from "./sqlite.database-client";

export function createDatabaseClient(block: IDatabaseBlock): IDatabaseClient {
  switch (block.databaseVariant) {
    case EDatabaseVariants.POSTGRESQL:
      return new PostgresDatabaseClient(block.connectionConfig);
    case EDatabaseVariants.MYSQL:
      return new MysqlDatabaseClient(block.connectionConfig);
    case EDatabaseVariants.SQLITE:
      return new SqliteDatabaseClient(block.connectionConfig);
    default:
      throw new AppError(
        `Неподдерживаемый тип базы данных`,
        EAppErrorCodes.NotReleased,
      );
  }
}
