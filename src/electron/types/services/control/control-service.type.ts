import { IControlWatch } from "./control-watch.type";

/**
 * Project-unique control service configuration.
 * Stored at `projectData.services.control` (or null when unset).
 */
export interface IControlServiceConfig {
  watches: IControlWatch[];
}
