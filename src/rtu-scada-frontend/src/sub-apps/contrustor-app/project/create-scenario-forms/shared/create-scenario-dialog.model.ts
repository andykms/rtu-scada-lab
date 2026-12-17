import type { IScenario } from '../../../../../../../electron/types/scanarios/scenario.type';

export interface ICreateScenarioDialogData {
  isEdit?: boolean;
  scenarioId: number;
  initialScenario?: IScenario | null;
}

export interface ICreateScenarioFormResult {
  scenario: IScenario;
}
