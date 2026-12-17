import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { merge, startWith } from 'rxjs';
import { EDataTypes } from '../../../../../../../electron/types/data-types/base-data-type.type';
import { EScenarioActionType } from '../../../../../../../electron/types/scanarios/scenario-action-type.type';
import type { IScenario } from '../../../../../../../electron/types/scanarios/scenario.type';
import type { IScenarioAction } from '../../../../../../../electron/types/scanarios/actions/scenario-action.type';
import type { IScenarioDataPayload } from '../../../../../../../electron/types/scanarios/payload/scenario-data-payload.type';
import { EScenarioExpectConditionKind } from '../../../../../../../electron/types/scanarios/expect/scenario-expect-condition-kind.type';
import { EScenarioLogicalOperator } from '../../../../../../../electron/types/scanarios/expect/scenario-logical-operator.type';
import { EScenarioBlockReceivedCheckKind } from '../../../../../../../electron/types/scanarios/expect/scenario-block-received-check-kind.type';
import {
  EScenarioBlockErrorReason,
  EScenarioErrorScope,
  EScenarioGlobalErrorReason,
} from '../../../../../../../electron/types/scanarios/expect/scenario-error-reason.type';
import { injectDialogContext } from '../../../../../libraries/dialog';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import { ProjectService } from '../../../../../libraries/project/project.service';
import {
  PaperButton,
  PaperCheckbox,
  PaperInput,
  PaperLabel,
  PaperSelectList,
  PaperTextfield,
} from '../../../../../paper-ui/base';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';
import { PaperCard } from '../../../../../paper-ui/layout/card/card.directive';
import { PaperDivingLine } from '../../../../../paper-ui/layout/diving-line/diving-line.component';
import {
  dataTypeLabelKey,
  dataTypeValues,
} from '../../create-block-forms/shared/data-type-options';
import { createFormRevisionTracker } from '../../create-block-forms/shared/form-revision';
import {
  ICreateScenarioDialogData,
  ICreateScenarioFormResult,
} from '../shared/create-scenario-dialog.model';
import {
  buildTypedFiltersFromCondition,
  filtersFormFromTyped,
  isListFilterDataType,
  type TScenarioListFilterDataType,
} from '../shared/scenario-filter.helpers';
import { ScenarioFiltersListComponent } from '../filters/scenario-filters-list.component';
import { ScenarioNestedFiltersComponent } from '../filters/scenario-nested-filters.component';

const PAYLOAD_TYPES = [
  EDataTypes.NUMBER,
  EDataTypes.STRING,
  EDataTypes.ARRAY_NUMBERS,
  EDataTypes.ARRAY_STRINGS,
  EDataTypes.BOOLEAN,
  EDataTypes.BYTES,
  EDataTypes.JSON,
] as const;

@Component({
  selector: 'constructor-scenario-form',
  templateUrl: './scenario.component.html',
  styleUrls: ['../shared/scenario-form.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PaperTextfield,
    PaperInput,
    PaperLabel,
    PaperSelectList,
    PaperCheckbox,
    PaperButton,
    PaperText,
    PaperCard,
    PaperDivingLine,
    ScenarioFiltersListComponent,
    ScenarioNestedFiltersComponent,
  ],
})
export class ScenarioFormComponent extends LanguageProvider {
  private readonly context = injectDialogContext<
    ICreateScenarioFormResult,
    ICreateScenarioDialogData
  >();
  private readonly projectService = inject(ProjectService);
  private readonly fb = new FormBuilder();

  readonly actionTypes = EScenarioActionType;
  readonly dataTypes = EDataTypes;
  readonly expectKinds = EScenarioExpectConditionKind;
  readonly receivedKinds = EScenarioBlockReceivedCheckKind;
  readonly errorScopes = EScenarioErrorScope;
  readonly logicalOps = EScenarioLogicalOperator;

  readonly projectBlocks = this.projectService.listBlocks();
  readonly blockIdVariants = this.projectBlocks.map((b) => b.blockId);
  readonly producerBlockIds = this.projectBlocks
    .filter(
      (b) =>
        b.typeResponseData != null && b.typeResponseData !== EDataTypes.NOTHING,
    )
    .map((b) => b.blockId);
  readonly payloadTypeVariants = [...PAYLOAD_TYPES];
  readonly typedDataTypeVariants = dataTypeValues().filter(
    (t) => t !== EDataTypes.NOTHING,
  );
  readonly actionTypeVariants = [
    EScenarioActionType.SEND_DATA_TO_BLOCK,
    EScenarioActionType.SIMULATE_DATA_FROM_BLOCK,
    EScenarioActionType.MOCK_BLOCK,
    EScenarioActionType.EXPECT,
    EScenarioActionType.WAIT,
    EScenarioActionType.DISABLE_BLOCKS,
    EScenarioActionType.ENABLE_BLOCKS,
  ];
  readonly expectKindVariants = [
    EScenarioExpectConditionKind.BLOCK_RECEIVED_DATA,
    EScenarioExpectConditionKind.ERROR_OCCURRED,
  ];
  readonly receivedCheckVariants = [
    EScenarioBlockReceivedCheckKind.ANY,
    EScenarioBlockReceivedCheckKind.ORDER,
    EScenarioBlockReceivedCheckKind.TYPED,
  ];
  readonly errorScopeVariants = [EScenarioErrorScope.BLOCK, EScenarioErrorScope.GLOBAL];
  readonly blockErrorReasonVariants = [
    EScenarioBlockErrorReason.TYPE_ERROR,
    EScenarioBlockErrorReason.CONNECTION_ERROR,
  ];
  readonly globalErrorReasonVariants = [EScenarioGlobalErrorReason.APP_STOPPED];
  readonly logicalOpVariants = [EScenarioLogicalOperator.AND, EScenarioLogicalOperator.OR];
  readonly booleanVariants = ['true', 'false'];

  readonly form = this.fb.nonNullable.group({
    scenarioId: [{ value: this.context.data.scenarioId, disabled: true }],
    scenarioName: ['', Validators.required],
    runOnAppStart: [false],
    userCanInitiate: [true],
    steps: this.fb.nonNullable.array<FormGroup>([]),
  });

  private readonly formSnapshot = toSignal(
    merge(this.form.valueChanges, this.form.statusChanges).pipe(startWith(null)),
    { initialValue: null },
  );
  private readonly formRx = createFormRevisionTracker(this.form);

  readonly canSave = computed(() => {
    this.formSnapshot();
    this.formRx.formRev();
    if (!this.form.controls.scenarioName.value.trim()) {
      return false;
    }
    return this.steps.length > 0;
  });

  constructor() {
    super();
    this.applyInitialState();
    if (this.steps.length === 0) {
      this.addStep();
    }
    this.context.setMainActionEnabled(this.canSave());
    merge(this.form.valueChanges, this.form.statusChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.context.setMainActionEnabled(this.canSave()));
    this.context.mainAction$.pipe(takeUntilDestroyed()).subscribe(() => this.submit());
  }

  get steps(): FormArray<FormGroup> {
    return this.form.controls.steps as FormArray<FormGroup>;
  }

  protected actionsOf(stepIndex: number): FormArray<FormGroup> {
    return this.steps.at(stepIndex).get('actions') as FormArray<FormGroup>;
  }

  protected conditionsOf(stepIndex: number, actionIndex: number): FormArray<FormGroup> {
    return this.actionsOf(stepIndex)
      .at(actionIndex)
      .get('conditions') as FormArray<FormGroup>;
  }

  protected filtersOf(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): FormArray<FormGroup> {
    return this.conditionsOf(stepIndex, actionIndex)
      .at(conditionIndex)
      .get('filters') as FormArray<FormGroup>;
  }

  protected jsonFieldsOf(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): FormArray<FormGroup> {
    return this.conditionsOf(stepIndex, actionIndex)
      .at(conditionIndex)
      .get('jsonFields') as FormArray<FormGroup>;
  }

  protected arrayAnyFiltersOf(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): FormArray<FormGroup> {
    return this.conditionsOf(stepIndex, actionIndex)
      .at(conditionIndex)
      .get('arrayAnyFilters') as FormArray<FormGroup>;
  }

  protected arrayValuesOf(
    stepIndex: number,
    actionIndex: number,
    controlName: 'arrayNumbers' | 'arrayStrings',
  ): FormArray {
    return this.actionsOf(stepIndex).at(actionIndex).get(controlName) as FormArray;
  }

  protected typedListFilterDataType(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): TScenarioListFilterDataType | null {
    const dataType = this.conditionsOf(stepIndex, actionIndex)
      .at(conditionIndex)
      .get('typedDataType')?.value as EDataTypes;
    return isListFilterDataType(dataType) ? dataType : null;
  }

  protected isTypedJson(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): boolean {
    return (
      this.conditionsOf(stepIndex, actionIndex).at(conditionIndex).get('typedDataType')
        ?.value === EDataTypes.JSON
    );
  }

  protected isTypedArrayAny(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): boolean {
    return (
      this.conditionsOf(stepIndex, actionIndex).at(conditionIndex).get('typedDataType')
        ?.value === EDataTypes.ARRAY_ANY
    );
  }

  protected onTypedDataTypeChange(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): void {
    const group = this.conditionsOf(stepIndex, actionIndex).at(conditionIndex);
    (group.get('filters') as FormArray).clear();
    (group.get('jsonFields') as FormArray).clear();
    (group.get('arrayAnyFilters') as FormArray).clear();
    this.onFormDomEvent();
  }

  protected onFormDomEvent(): void {
    this.formRx.onFormDomEvent();
    this.context.setMainActionEnabled(this.canSave());
  }

  protected resolveBlockLabel = (value: number | null): string => {
    if (value == null) return '';
    const block = this.projectBlocks.find((b) => b.blockId === value);
    return block ? `${block.blockName} (ID: ${block.blockId})` : String(value);
  };

  protected resolveDataTypeLabel = (value: EDataTypes | null): string => {
    const key = dataTypeLabelKey(value);
    return key ? (this.labels() as Record<string, string>)[key] ?? '' : '';
  };

  protected resolveActionTypeLabel = (value: EScenarioActionType | null): string => {
    const map = this.labels() as Record<string, string>;
    switch (value) {
      case EScenarioActionType.SEND_DATA_TO_BLOCK:
        return map['scenarioActionSend'] ?? 'Send';
      case EScenarioActionType.SIMULATE_DATA_FROM_BLOCK:
        return map['scenarioActionSimulate'] ?? 'Simulate';
      case EScenarioActionType.MOCK_BLOCK:
        return map['scenarioActionMock'] ?? 'Mock';
      case EScenarioActionType.EXPECT:
        return map['scenarioActionExpect'] ?? 'Expect';
      case EScenarioActionType.WAIT:
        return map['scenarioActionWait'] ?? 'Wait';
      case EScenarioActionType.DISABLE_BLOCKS:
        return map['scenarioActionDisable'] ?? 'Disable';
      case EScenarioActionType.ENABLE_BLOCKS:
        return map['scenarioActionEnable'] ?? 'Enable';
      default:
        return '';
    }
  };

  protected resolveExpectKindLabel = (value: EScenarioExpectConditionKind | null): string => {
    const map = this.labels() as Record<string, string>;
    return value === EScenarioExpectConditionKind.ERROR_OCCURRED
      ? map['scenarioExpectError'] ?? 'Error'
      : map['scenarioExpectReceived'] ?? 'Received';
  };

  protected resolveReceivedCheckLabel = (
    value: EScenarioBlockReceivedCheckKind | null,
  ): string => {
    const map = this.labels() as Record<string, string>;
    switch (value) {
      case EScenarioBlockReceivedCheckKind.ORDER:
        return map['scenarioReceivedOrder'] ?? 'Order';
      case EScenarioBlockReceivedCheckKind.TYPED:
        return map['scenarioReceivedTyped'] ?? 'Typed';
      default:
        return map['scenarioReceivedAny'] ?? 'Any';
    }
  };

  protected resolveErrorScopeLabel = (value: EScenarioErrorScope | null): string => {
    const map = this.labels() as Record<string, string>;
    return value === EScenarioErrorScope.GLOBAL
      ? map['scenarioErrorGlobal'] ?? 'Global'
      : map['scenarioErrorBlock'] ?? 'Block';
  };

  protected resolveBlockErrorReasonLabel = (
    value: EScenarioBlockErrorReason | null,
  ): string => {
    const map = this.labels() as Record<string, string>;
    return value === EScenarioBlockErrorReason.CONNECTION_ERROR
      ? map['scenarioErrorConnection'] ?? 'Connection'
      : map['scenarioErrorType'] ?? 'Type';
  };

  protected resolveGlobalErrorReasonLabel = (
    _value: EScenarioGlobalErrorReason | null,
  ): string => {
    return (this.labels() as Record<string, string>)['scenarioErrorAppStopped'] ?? 'Stopped';
  };

  protected resolveLogicalOpLabel = (value: EScenarioLogicalOperator | null): string => {
    const map = this.labels() as Record<string, string>;
    return value === EScenarioLogicalOperator.OR
      ? map['scenarioLogicalOr'] ?? 'OR'
      : map['scenarioLogicalAnd'] ?? 'AND';
  };

  protected resolveBooleanLabel = (value: string | null): string =>
    value === 'false' ? 'false' : 'true';

  protected labelOf(key: string): string {
    return (this.labels() as Record<string, string>)[key] ?? key;
  }

  protected addStep(): void {
    this.steps.push(this.createStepGroup());
    this.onFormDomEvent();
  }

  protected removeStep(index: number): void {
    this.steps.removeAt(index);
    this.onFormDomEvent();
  }

  protected addAction(stepIndex: number): void {
    this.actionsOf(stepIndex).push(this.createActionGroup());
    this.onFormDomEvent();
  }

  protected removeAction(stepIndex: number, actionIndex: number): void {
    this.actionsOf(stepIndex).removeAt(actionIndex);
    this.onFormDomEvent();
  }

  protected addCondition(stepIndex: number, actionIndex: number): void {
    this.conditionsOf(stepIndex, actionIndex).push(this.createConditionGroup());
    this.onFormDomEvent();
  }

  protected removeCondition(
    stepIndex: number,
    actionIndex: number,
    conditionIndex: number,
  ): void {
    this.conditionsOf(stepIndex, actionIndex).removeAt(conditionIndex);
    this.onFormDomEvent();
  }

  protected addArrayValue(
    stepIndex: number,
    actionIndex: number,
    controlName: 'arrayNumbers' | 'arrayStrings',
  ): void {
    const arr = this.arrayValuesOf(stepIndex, actionIndex, controlName);
    arr.push(
      this.fb.nonNullable.control(controlName === 'arrayNumbers' ? 0 : ''),
    );
    this.onFormDomEvent();
  }

  protected removeArrayValue(
    stepIndex: number,
    actionIndex: number,
    controlName: 'arrayNumbers' | 'arrayStrings',
    index: number,
  ): void {
    this.arrayValuesOf(stepIndex, actionIndex, controlName).removeAt(index);
    this.onFormDomEvent();
  }

  private createStepGroup(actions?: IScenarioAction[]): FormGroup {
    const group = this.fb.nonNullable.group({
      actions: this.fb.nonNullable.array(
        (actions ?? []).map((a) => this.createActionGroup(a)),
      ),
    });
    if (!(actions?.length)) {
      (group.get('actions') as FormArray).push(this.createActionGroup());
    }
    return group;
  }

  private createActionGroup(action?: IScenarioAction): FormGroup {
    const type = action?.actionType ?? EScenarioActionType.WAIT;
    const payload =
      action?.sendDataToBlock?.payload ??
      action?.simulateDataFromBlock?.payload ??
      action?.mockBlock?.payload ??
      null;
    const blockId =
      action?.sendDataToBlock?.blockId ??
      action?.simulateDataFromBlock?.blockId ??
      action?.mockBlock?.blockId ??
      this.blockIdVariants[0] ??
      1;

    const group = this.fb.nonNullable.group({
      actionType: [type],
      blockId: [blockId],
      payloadType: [payload?.dataType ?? EDataTypes.NUMBER],
      numberValue: [payload?.numberValue ?? 0],
      stringValue: [payload?.stringValue ?? ''],
      booleanValue: [payload?.booleanValue === false ? 'false' : 'true'],
      bytesBase64: [payload?.bytesBase64 ?? ''],
      jsonValue: [payload?.jsonValue ?? '{}'],
      arrayNumbers: this.fb.nonNullable.array(
        (payload?.arrayNumbersValue ?? []).map((v) =>
          this.fb.nonNullable.control(v),
        ),
      ),
      arrayStrings: this.fb.nonNullable.array(
        (payload?.arrayStringsValue ?? []).map((v) =>
          this.fb.nonNullable.control(v),
        ),
      ),
      delayMs: [action?.wait?.delayMs ?? 1000],
      blockIdsText: [
        (
          action?.disableBlocks?.blockIds ??
          action?.enableBlocks?.blockIds ??
          []
        ).join(', '),
      ],
      conditions: this.fb.nonNullable.array(
        (action?.expect?.conditions ?? []).map((c) =>
          this.createConditionGroup(c),
        ),
      ),
    });
    if (
      type === EScenarioActionType.EXPECT &&
      !(action?.expect?.conditions?.length)
    ) {
      (group.get('conditions') as FormArray).push(this.createConditionGroup());
    }
    return group;
  }

  private createConditionGroup(
    condition?: NonNullable<IScenarioAction['expect']>['conditions'][number],
  ): FormGroup {
    const typed = condition?.blockReceived?.typedFilters;
    const loaded = filtersFormFromTyped(this.fb, typed);
    return this.fb.nonNullable.group({
      negate: [condition?.negate ?? false],
      operatorBefore: [
        condition?.operatorBefore ?? EScenarioLogicalOperator.AND,
      ],
      kind: [condition?.kind ?? EScenarioExpectConditionKind.BLOCK_RECEIVED_DATA],
      receivedBlockId: [
        condition?.blockReceived?.blockId ?? this.blockIdVariants[0] ?? 1,
      ],
      receivedCheck: [
        condition?.blockReceived?.checkKind ?? EScenarioBlockReceivedCheckKind.ANY,
      ],
      receivedOrder: [condition?.blockReceived?.order ?? 1],
      typedDataType: [typed?.dataType ?? EDataTypes.NUMBER],
      filters: this.fb.nonNullable.array(loaded.filters),
      jsonFields: this.fb.nonNullable.array(loaded.jsonFields),
      arrayAnyFilters: this.fb.nonNullable.array(loaded.arrayAnyFilters),
      errorScope: [condition?.errorOccurred?.scope ?? EScenarioErrorScope.BLOCK],
      errorBlockIdsText: [(condition?.errorOccurred?.blockIds ?? []).join(', ')],
      blockErrorReason: [
        condition?.errorOccurred?.blockReason ?? EScenarioBlockErrorReason.TYPE_ERROR,
      ],
      globalErrorReason: [
        condition?.errorOccurred?.globalReason ??
          EScenarioGlobalErrorReason.APP_STOPPED,
      ],
    });
  }

  private applyInitialState(): void {
    const scenario = this.context.data.initialScenario;
    if (!scenario) return;
    this.form.patchValue({
      scenarioName: scenario.scenarioName,
      runOnAppStart: scenario.runOnAppStart,
      userCanInitiate: scenario.userCanInitiate,
    });
    this.steps.clear();
    for (const step of scenario.steps ?? []) {
      this.steps.push(this.createStepGroup(step.actions));
    }
  }

  private buildPayload(raw: Record<string, unknown>): IScenarioDataPayload {
    const dataType = raw['payloadType'] as EDataTypes;
    return {
      dataType: dataType as IScenarioDataPayload['dataType'],
      numberValue: dataType === EDataTypes.NUMBER ? Number(raw['numberValue']) : null,
      stringValue: dataType === EDataTypes.STRING ? String(raw['stringValue'] ?? '') : null,
      arrayNumbersValue:
        dataType === EDataTypes.ARRAY_NUMBERS
          ? ((raw['arrayNumbers'] as number[]) ?? []).map(Number)
          : [],
      arrayStringsValue:
        dataType === EDataTypes.ARRAY_STRINGS
          ? ((raw['arrayStrings'] as string[]) ?? []).map(String)
          : [],
      booleanValue:
        dataType === EDataTypes.BOOLEAN ? raw['booleanValue'] === 'true' : null,
      bytesBase64:
        dataType === EDataTypes.BYTES ? String(raw['bytesBase64'] ?? '') : null,
      jsonValue: dataType === EDataTypes.JSON ? String(raw['jsonValue'] ?? '') : null,
    };
  }

  private buildAction(raw: Record<string, unknown>): IScenarioAction {
    const actionType = raw['actionType'] as EScenarioActionType;
    const empty: IScenarioAction = {
      actionType,
      sendDataToBlock: null,
      simulateDataFromBlock: null,
      mockBlock: null,
      expect: null,
      wait: null,
      disableBlocks: null,
      enableBlocks: null,
    };
    const payload = this.buildPayload(raw);
    const blockId = Number(raw['blockId']);
    switch (actionType) {
      case EScenarioActionType.SEND_DATA_TO_BLOCK:
        return { ...empty, sendDataToBlock: { blockId, payload } };
      case EScenarioActionType.SIMULATE_DATA_FROM_BLOCK:
        return { ...empty, simulateDataFromBlock: { blockId, payload } };
      case EScenarioActionType.MOCK_BLOCK:
        return { ...empty, mockBlock: { blockId, payload } };
      case EScenarioActionType.WAIT:
        return { ...empty, wait: { delayMs: Number(raw['delayMs']) || 0 } };
      case EScenarioActionType.DISABLE_BLOCKS:
        return {
          ...empty,
          disableBlocks: {
            blockIds: String(raw['blockIdsText'] ?? '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
              .map(Number),
          },
        };
      case EScenarioActionType.ENABLE_BLOCKS:
        return {
          ...empty,
          enableBlocks: {
            blockIds: String(raw['blockIdsText'] ?? '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
              .map(Number),
          },
        };
      case EScenarioActionType.EXPECT: {
        const conditionsRaw = (raw['conditions'] as Record<string, unknown>[]) ?? [];
        return {
          ...empty,
          expect: {
            conditions: conditionsRaw.map((c, index) => {
              const kind = c['kind'] as EScenarioExpectConditionKind;
              return {
                negate: !!c['negate'],
                operatorBefore:
                  index === 0
                    ? null
                    : ((c['operatorBefore'] as EScenarioLogicalOperator) ??
                      EScenarioLogicalOperator.AND),
                kind,
                blockReceived:
                  kind === EScenarioExpectConditionKind.BLOCK_RECEIVED_DATA
                    ? {
                        blockId: Number(c['receivedBlockId']),
                        checkKind: c[
                          'receivedCheck'
                        ] as EScenarioBlockReceivedCheckKind,
                        order:
                          c['receivedCheck'] ===
                          EScenarioBlockReceivedCheckKind.ORDER
                            ? Number(c['receivedOrder']) || 1
                            : null,
                        typedFilters:
                          c['receivedCheck'] ===
                          EScenarioBlockReceivedCheckKind.TYPED
                            ? buildTypedFiltersFromCondition(c)
                            : null,
                      }
                    : null,
                errorOccurred:
                  kind === EScenarioExpectConditionKind.ERROR_OCCURRED
                    ? {
                        scope: c['errorScope'] as EScenarioErrorScope,
                        blockIds:
                          c['errorScope'] === EScenarioErrorScope.BLOCK
                            ? String(c['errorBlockIdsText'] ?? '')
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean)
                                .map(Number)
                            : null,
                        blockReason:
                          c['errorScope'] === EScenarioErrorScope.BLOCK
                            ? (c['blockErrorReason'] as EScenarioBlockErrorReason)
                            : null,
                        globalReason:
                          c['errorScope'] === EScenarioErrorScope.GLOBAL
                            ? (c[
                                'globalErrorReason'
                              ] as EScenarioGlobalErrorReason)
                            : null,
                      }
                    : null,
              };
            }),
          },
        };
      }
      default:
        return empty;
    }
  }

  private buildScenario(): IScenario {
    const raw = this.form.getRawValue();
    const stepsRaw = raw.steps as { actions: Record<string, unknown>[] }[];
    return {
      scenarioId: this.context.data.scenarioId,
      scenarioName: String(raw.scenarioName).trim(),
      runOnAppStart: !!raw.runOnAppStart,
      userCanInitiate: !!raw.userCanInitiate,
      steps: stepsRaw.map((step) => ({
        actions: (step.actions ?? []).map((a) => this.buildAction(a)),
      })),
    };
  }

  private submit(): void {
    if (!this.canSave()) {
      this.form.markAllAsTouched();
      return;
    }
    this.context.completeWith({ scenario: this.buildScenario() });
  }
}
