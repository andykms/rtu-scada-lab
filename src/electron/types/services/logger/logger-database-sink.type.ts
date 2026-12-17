import { IDatabaseConnectionConfig } from "../../blocks/network-blocks/database/database.connection-config.type";
import { EDatabaseVariants } from "../../blocks/network-blocks/database/database.variants";

/**
 * Database sink for log messages.
 * Table columns must match {@link ILoggerMessage}.
 */
export interface ILoggerDatabaseSink {
  variant: EDatabaseVariants;
  connection: IDatabaseConnectionConfig;
  table: string;
}
