import { IControlServiceConfig } from "../../services/control/control-service.type";
import { ILoggerServiceConfig } from "../../services/logger/logger-service.type";

export interface IProjectServices {
  logger: ILoggerServiceConfig | null;
  control: IControlServiceConfig | null;
}
