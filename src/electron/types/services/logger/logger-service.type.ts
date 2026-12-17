import { ILoggerBlockGroups } from "./logger-block-groups.type";
import { ILoggerBlockPriority } from "./logger-block-priority.type";
import { ILoggerDatabaseSink } from "./logger-database-sink.type";

/**
 * Project-unique logging service configuration.
 * Stored at `projectData.services.logger` (or null when unset).
 */
export interface ILoggerServiceConfig {
  groups: ILoggerBlockGroups;
  blockPriorities: ILoggerBlockPriority[];
  database: ILoggerDatabaseSink | null;
}
