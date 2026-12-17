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
import { EControlActionType } from '../../../../../../../electron/types/services/control/control-action-type.type';
import { EControlActionWhen } from '../../../../../../../electron/types/services/control/control-action-when.type';
import { EControlChannel } from '../../../../../../../electron/types/services/control/control-channel.type';
import { EControlSendValueMode } from '../../../../../../../electron/types/services/control/control-send-value-mode.type';
import type { IControlServiceConfig } from '../../../../../../../electron/types/services/control/control-service.type';
import type { IControlFilters } from '../../../../../../../electron/types/services/control/filters/control-filters.type';
import { CONTROL_MEDIA_DATA_TYPES } from '../../../../../../../electron/types/services/control/filters/control-filters.type';
import type { IControlWatch } from '../../../../../../../electron/types/services/control/control-watch.type';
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
import { dataTypeLabelKey, dataTypeValues } from '../../create-block-forms/shared/data-type-options';
import { createFormRevisionTracker } from '../../create-block-forms/shared/form-revision';
import {
  ICreateServiceDialogData,
  ICreateServiceFormResult,
} from '../shared/create-service-dialog.model';

const NETWORK_KINDS = new Set([
  'tcpServer',
  'tcpClient',
  'mqttClient',
  'httpClient',
  'modbusRtu',
  'modbusTcp',
  'database',
  'comPort',
]);

const CONTROL_DATA_TYPES = dataTypeValues().filter((t) => t !== EDataTypes.NOTHING);

function emptyFilters(): IControlFilters {
  return {
    numberConfig: null,
    stringConfig: null,
    arrayNumbersConfig: null,
    arrayStringsConfig: null,
    bytesConfig: null,
    jsonConfig: null,
    booleanConfig: null,
    mediaConfig: null,
  };
}

@Component({
  selector: 'constructor-control-service',
  templateUrl: './control.component.html',
  styleUrls: ['../shared/service-form.css', './control.component.css'],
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
  ],
})
export class ControlServiceFormComponent extends LanguageProvider {
  private readonly context = injectDialogContext<
    ICreateServiceFormResult<IControlServiceConfig>,
    ICreateServiceDialogData<IControlServiceConfig>
  >();
  private readonly projectService = inject(ProjectService);
  private readonly fb = new FormBuilder();

  readonly dataTypes = EDataTypes;
  readonly channels = EControlChannel;
  readonly actionTypes = EControlActionType;
  readonly actionWhens = EControlActionWhen;
  readonly sendModes = EControlSendValueMode;
  readonly mediaTypes = CONTROL_MEDIA_DATA_TYPES;

  readonly projectBlocks = this.projectService.listBlocks();
  readonly blockIdVariants = this.projectBlocks.map((b) => b.blockId);
  readonly dataTypeVariants = [...CONTROL_DATA_TYPES];
  readonly channelVariants = [
    EControlChannel.INPUT,
    EControlChannel.OUTPUT,
    EControlChannel.NETWORK_OUT,
    EControlChannel.NETWORK_IN,
  ];
  readonly actionTypeVariants = [
    EControlActionType.SEND_TO_BLOCK,
    EControlActionType.STOP_APP,
    EControlActionType.EXTREME_MESSAGE,
    EControlActionType.WARNING,
    EControlActionType.STOP_BLOCKS,
  ];
  readonly whenVariants = [EControlActionWhen.MATCH, EControlActionWhen.MISMATCH];
  readonly sendModeVariants = [
    EControlSendValueMode.PASSTHROUGH,
    EControlSendValueMode.CUSTOM,
  ];
  readonly booleanVariants = ['true', 'false'];

  readonly form = this.fb.nonNullable.group({
    watches: this.fb.nonNullable.array<FormGroup>([]),
  });

  private readonly formSnapshot = toSignal(
    merge(this.form.valueChanges, this.form.statusChanges).pipe(startWith(null)),
    { initialValue: null },
  );
  private readonly formRx = createFormRevisionTracker(this.form);

  readonly canSave = computed(() => {
    this.formSnapshot();
    this.formRx.formRev();
    const watches = this.watches.getRawValue() as { blockId: number }[];
    return watches.length > 0 && watches.every((w) => Number.isFinite(w.blockId));
  });

  constructor() {
    super();
    this.applyInitialState();
    if (this.watches.length === 0) {
      this.addWatch();
    }
    this.context.setMainActionEnabled(this.canSave());
    merge(this.form.valueChanges, this.form.statusChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.context.setMainActionEnabled(this.canSave()));
    this.context.mainAction$.pipe(takeUntilDestroyed()).subscribe(() => this.submit());
  }

  get watches(): FormArray<FormGroup> {
    return this.form.controls.watches as FormArray<FormGroup>;
  }

  protected rulesOf(watchIndex: number): FormArray<FormGroup> {
    return this.watches.at(watchIndex).get('rules') as FormArray<FormGroup>;
  }

  protected actionsOf(watchIndex: number, ruleIndex: number): FormArray<FormGroup> {
    return this.rulesOf(watchIndex).at(ruleIndex).get('actions') as FormArray<FormGroup>;
  }

  protected watchDataType(watchIndex: number): EDataTypes {
    return this.watches.at(watchIndex).get('dataType')?.value as EDataTypes;
  }

  protected isNetworkBlock(blockId: number): boolean {
    const block = this.projectBlocks.find((b) => b.blockId === blockId);
    return !!block && NETWORK_KINDS.has(block.kindLabelKey);
  }

  protected channelsForWatch(watchIndex: number): EControlChannel[] {
    const blockId = Number(this.watches.at(watchIndex).get('blockId')?.value);
    if (this.isNetworkBlock(blockId)) {
      return this.channelVariants;
    }
    return [EControlChannel.INPUT, EControlChannel.OUTPUT];
  }

  protected resolveBlockLabel = (value: number | null): string => {
    if (value == null) {
      return '';
    }
    const block = this.projectBlocks.find((b) => b.blockId === value);
    return block ? `${block.blockName} (ID: ${block.blockId})` : String(value);
  };

  protected resolveDataTypeLabel = (value: EDataTypes | null): string => {
    const key = dataTypeLabelKey(value);
    return key ? (this.labels() as Record<string, string>)[key] ?? '' : '';
  };

  protected resolveChannelLabel = (value: EControlChannel | null): string => {
    const map = this.labels() as Record<string, string>;
    switch (value) {
      case EControlChannel.INPUT:
        return map['controlChannelInput'] ?? '';
      case EControlChannel.OUTPUT:
        return map['controlChannelOutput'] ?? '';
      case EControlChannel.NETWORK_OUT:
        return map['controlChannelNetworkOut'] ?? '';
      case EControlChannel.NETWORK_IN:
        return map['controlChannelNetworkIn'] ?? '';
      default:
        return '';
    }
  };

  protected resolveWhenLabel = (value: EControlActionWhen | null): string => {
    const map = this.labels() as Record<string, string>;
    return value === EControlActionWhen.MISMATCH
      ? map['controlWhenMismatch'] ?? ''
      : map['controlWhenMatch'] ?? '';
  };

  protected resolveActionTypeLabel = (value: EControlActionType | null): string => {
    const map = this.labels() as Record<string, string>;
    switch (value) {
      case EControlActionType.SEND_TO_BLOCK:
        return map['controlActionSendToBlock'] ?? '';
      case EControlActionType.STOP_APP:
        return map['controlActionStopApp'] ?? '';
      case EControlActionType.EXTREME_MESSAGE:
        return map['controlActionExtreme'] ?? '';
      case EControlActionType.WARNING:
        return map['controlActionWarning'] ?? '';
      case EControlActionType.STOP_BLOCKS:
        return map['controlActionStopBlocks'] ?? '';
      default:
        return '';
    }
  };

  protected resolveSendModeLabel = (value: EControlSendValueMode | null): string => {
    const map = this.labels() as Record<string, string>;
    return value === EControlSendValueMode.CUSTOM
      ? map['controlValueCustom'] ?? ''
      : map['controlValuePassthrough'] ?? '';
  };

  protected resolveBooleanLabel = (value: string | null): string =>
    value === 'false' ? 'false' : 'true';

  protected labelOf(key: string): string {
    return (this.labels() as Record<string, string>)[key] ?? key;
  }

  protected onFormDomEvent(): void {
    this.formRx.onFormDomEvent();
    this.context.setMainActionEnabled(this.canSave());
  }

  protected addWatch(): void {
    this.watches.push(this.createWatchGroup());
    this.onFormDomEvent();
  }

  protected removeWatch(index: number): void {
    this.watches.removeAt(index);
    this.onFormDomEvent();
  }

  protected addRule(watchIndex: number): void {
    this.rulesOf(watchIndex).push(this.createRuleGroup());
    this.onFormDomEvent();
  }

  protected removeRule(watchIndex: number, ruleIndex: number): void {
    this.rulesOf(watchIndex).removeAt(ruleIndex);
    this.onFormDomEvent();
  }

  protected addAction(watchIndex: number, ruleIndex: number): void {
    this.actionsOf(watchIndex, ruleIndex).push(this.createActionGroup());
    this.onFormDomEvent();
  }

  protected removeAction(watchIndex: number, ruleIndex: number, actionIndex: number): void {
    this.actionsOf(watchIndex, ruleIndex).removeAt(actionIndex);
    this.onFormDomEvent();
  }

  protected onWatchBlockChange(watchIndex: number): void {
    const group = this.watches.at(watchIndex);
    const blockId = Number(group.get('blockId')?.value);
    const channel = group.get('channel')?.value as EControlChannel;
    if (
      !this.isNetworkBlock(blockId) &&
      (channel === EControlChannel.NETWORK_IN || channel === EControlChannel.NETWORK_OUT)
    ) {
      group.patchValue({ channel: EControlChannel.INPUT });
    }
    this.onFormDomEvent();
  }

  private createWatchGroup(watch?: IControlWatch): FormGroup {
    const firstId = this.blockIdVariants[0] ?? 1;
    const group = this.fb.nonNullable.group({
      blockId: [watch?.blockId ?? firstId, Validators.required],
      channel: [watch?.channel ?? EControlChannel.INPUT],
      dataType: [watch?.dataType ?? EDataTypes.NUMBER],
      // number filters
      useNumMoreThan: [watch?.filters.numberConfig?.moreThan != null],
      numMoreThan: [watch?.filters.numberConfig?.moreThan ?? null as number | null],
      useNumLessThan: [watch?.filters.numberConfig?.lessThan != null],
      numLessThan: [watch?.filters.numberConfig?.lessThan ?? null as number | null],
      useNumMoreOrEqual: [watch?.filters.numberConfig?.moreOrEqualThan != null],
      numMoreOrEqual: [watch?.filters.numberConfig?.moreOrEqualThan ?? null as number | null],
      useNumLessOrEqual: [watch?.filters.numberConfig?.lessOrEqualThan != null],
      numLessOrEqual: [watch?.filters.numberConfig?.lessOrEqualThan ?? null as number | null],
      useNumEqual: [watch?.filters.numberConfig?.equal != null],
      numEqual: [watch?.filters.numberConfig?.equal ?? null as number | null],
      // string
      useStrMinLength: [watch?.filters.stringConfig?.minLength != null],
      strMinLength: [watch?.filters.stringConfig?.minLength ?? null as number | null],
      useStrMaxLength: [watch?.filters.stringConfig?.maxLength != null],
      strMaxLength: [watch?.filters.stringConfig?.maxLength ?? null as number | null],
      useStrLength: [watch?.filters.stringConfig?.length != null],
      strLength: [watch?.filters.stringConfig?.length ?? null as number | null],
      useStrRegex: [!!watch?.filters.stringConfig?.regularExpression],
      strRegex: [watch?.filters.stringConfig?.regularExpression ?? ''],
      useStrMaxBytes: [watch?.filters.stringConfig?.maxBytes != null],
      strMaxBytes: [watch?.filters.stringConfig?.maxBytes ?? null as number | null],
      useStrMinBytes: [watch?.filters.stringConfig?.minBytes != null],
      strMinBytes: [watch?.filters.stringConfig?.minBytes ?? null as number | null],
      useStrExactBytes: [watch?.filters.stringConfig?.exactBytes != null],
      strExactBytes: [watch?.filters.stringConfig?.exactBytes ?? null as number | null],
      // array numbers
      useAnMaxLen: [watch?.filters.arrayNumbersConfig?.maxLength != null],
      anMaxLen: [watch?.filters.arrayNumbersConfig?.maxLength ?? null as number | null],
      useAnMinLen: [watch?.filters.arrayNumbersConfig?.minLength != null],
      anMinLen: [watch?.filters.arrayNumbersConfig?.minLength ?? null as number | null],
      useAnLen: [watch?.filters.arrayNumbersConfig?.length != null],
      anLen: [watch?.filters.arrayNumbersConfig?.length ?? null as number | null],
      useAnMaxEl: [watch?.filters.arrayNumbersConfig?.maxElement != null],
      anMaxEl: [watch?.filters.arrayNumbersConfig?.maxElement ?? null as number | null],
      useAnMinEl: [watch?.filters.arrayNumbersConfig?.minElement != null],
      anMinEl: [watch?.filters.arrayNumbersConfig?.minElement ?? null as number | null],
      // array strings (length fields)
      useAsMaxLen: [watch?.filters.arrayStringsConfig?.maxLength != null],
      asMaxLen: [watch?.filters.arrayStringsConfig?.maxLength ?? null as number | null],
      useAsMinLen: [watch?.filters.arrayStringsConfig?.minLength != null],
      asMinLen: [watch?.filters.arrayStringsConfig?.minLength ?? null as number | null],
      useAsLen: [watch?.filters.arrayStringsConfig?.length != null],
      asLen: [watch?.filters.arrayStringsConfig?.length ?? null as number | null],
      // bytes / media
      useBytesMax: [
        watch?.filters.bytesConfig?.maxBytes != null ||
          watch?.filters.mediaConfig?.maxBytes != null,
      ],
      bytesMax: [
        watch?.filters.bytesConfig?.maxBytes ??
          watch?.filters.mediaConfig?.maxBytes ??
          (null as number | null),
      ],
      useBytesMin: [
        watch?.filters.bytesConfig?.minBytes != null ||
          watch?.filters.mediaConfig?.minBytes != null,
      ],
      bytesMin: [
        watch?.filters.bytesConfig?.minBytes ??
          watch?.filters.mediaConfig?.minBytes ??
          (null as number | null),
      ],
      useBytesExact: [watch?.filters.bytesConfig?.exactBytes != null],
      bytesExact: [watch?.filters.bytesConfig?.exactBytes ?? null as number | null],
      // boolean
      useBoolValue: [watch?.filters.booleanConfig?.value != null],
      boolValue: [watch?.filters.booleanConfig?.value === false ? 'false' : 'true'],
      // json - simplified top-level required fields as CSV "name:type"
      jsonFieldsText: [
        (watch?.filters.jsonConfig?.fields ?? [])
          .map((f) => `${f.fieldName}:${this.jsonTypeToken(f.type)}`)
          .join(', '),
      ],
      rules: this.fb.nonNullable.array(
        (watch?.rules ?? []).map((rule) => this.createRuleGroup(rule)) ,
      ),
    });
    if (!watch?.rules?.length) {
      (group.get('rules') as FormArray).push(this.createRuleGroup());
    }
    return group;
  }

  private createRuleGroup(rule?: IControlWatch['rules'][number]): FormGroup {
    const group = this.fb.nonNullable.group({
      when: [rule?.when ?? EControlActionWhen.MISMATCH],
      actions: this.fb.nonNullable.array(
        (rule?.actions ?? []).map((a) => this.createActionGroup(a)),
      ),
    });
    if (!rule?.actions?.length) {
      (group.get('actions') as FormArray).push(this.createActionGroup());
    }
    return group;
  }

  private createActionGroup(action?: IControlWatch['rules'][number]['actions'][number]): FormGroup {
    return this.fb.nonNullable.group({
      type: [action?.type ?? EControlActionType.WARNING],
      targetBlockId: [
        action?.sendToBlock?.targetBlockId ?? this.blockIdVariants[0] ?? 1,
      ],
      valueMode: [
        action?.sendToBlock?.valueMode ?? EControlSendValueMode.PASSTHROUGH,
      ],
      targetDataType: [
        action?.sendToBlock?.targetDataType ?? EDataTypes.NUMBER,
      ],
      customNumber: [action?.sendToBlock?.customValue?.numberValue ?? 0],
      customString: [action?.sendToBlock?.customValue?.stringValue ?? ''],
      customJson: [action?.sendToBlock?.customValue?.jsonValue ?? '{}'],
      customBoolean: [
        action?.sendToBlock?.customValue?.booleanValue === false ? 'false' : 'true',
      ],
      customBytes: [action?.sendToBlock?.customValue?.bytesBase64 ?? ''],
      customFilePath: [action?.sendToBlock?.customValue?.filePath ?? ''],
      customArrayNumbers: [
        (action?.sendToBlock?.customValue?.arrayNumbersValue ?? []).join(', '),
      ],
      customArrayStrings: [
        (action?.sendToBlock?.customValue?.arrayStringsValue ?? []).join(', '),
      ],
      stopBlockIds: [(action?.stopBlockIds ?? []).join(', ')],
      message: [action?.message ?? ''],
    });
  }

  private jsonTypeToken(type: EDataTypes): string {
    switch (type) {
      case EDataTypes.NUMBER:
        return 'number';
      case EDataTypes.BOOLEAN:
        return 'boolean';
      case EDataTypes.JSON:
        return 'json';
      case EDataTypes.ARRAY_ANY:
        return 'array';
      default:
        return 'string';
    }
  }

  private parseJsonFields(text: string): IControlFilters['jsonConfig'] {
    const trimmed = text.trim();
    if (!trimmed) {
      return { fields: [] };
    }
    const fields = trimmed
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, typeRaw] = part.split(':').map((s) => s.trim());
        let type: EDataTypes.STRING | EDataTypes.NUMBER | EDataTypes.JSON | EDataTypes.ARRAY_ANY | EDataTypes.BOOLEAN =
          EDataTypes.STRING;
        switch ((typeRaw ?? 'string').toLowerCase()) {
          case 'number':
            type = EDataTypes.NUMBER;
            break;
          case 'boolean':
            type = EDataTypes.BOOLEAN;
            break;
          case 'json':
            type = EDataTypes.JSON;
            break;
          case 'array':
            type = EDataTypes.ARRAY_ANY;
            break;
          default:
            type = EDataTypes.STRING;
        }
        return {
          fieldName: name,
          isRequired: true,
          type,
        };
      });
    return { fields };
  }

  private buildFilters(raw: Record<string, unknown>): IControlFilters {
    const filters = emptyFilters();
    const dataType = raw['dataType'] as EDataTypes;
    switch (dataType) {
      case EDataTypes.NUMBER:
        filters.numberConfig = {
          moreThan: raw['useNumMoreThan'] ? Number(raw['numMoreThan']) : null,
          lessThan: raw['useNumLessThan'] ? Number(raw['numLessThan']) : null,
          moreOrEqualThan: raw['useNumMoreOrEqual'] ? Number(raw['numMoreOrEqual']) : null,
          lessOrEqualThan: raw['useNumLessOrEqual'] ? Number(raw['numLessOrEqual']) : null,
          equal: raw['useNumEqual'] ? Number(raw['numEqual']) : null,
        };
        break;
      case EDataTypes.STRING:
        filters.stringConfig = {
          minLength: raw['useStrMinLength'] ? Number(raw['strMinLength']) : null,
          maxLength: raw['useStrMaxLength'] ? Number(raw['strMaxLength']) : null,
          length: raw['useStrLength'] ? Number(raw['strLength']) : null,
          regularExpression: raw['useStrRegex']
            ? String(raw['strRegex'] ?? '').trim() || null
            : null,
          maxBytes: raw['useStrMaxBytes'] ? Number(raw['strMaxBytes']) : null,
          minBytes: raw['useStrMinBytes'] ? Number(raw['strMinBytes']) : null,
          exactBytes: raw['useStrExactBytes'] ? Number(raw['strExactBytes']) : null,
        };
        break;
      case EDataTypes.ARRAY_NUMBERS:
        filters.arrayNumbersConfig = {
          maxLength: raw['useAnMaxLen'] ? Number(raw['anMaxLen']) : null,
          minLength: raw['useAnMinLen'] ? Number(raw['anMinLen']) : null,
          length: raw['useAnLen'] ? Number(raw['anLen']) : null,
          maxElement: raw['useAnMaxEl'] ? Number(raw['anMaxEl']) : null,
          minElement: raw['useAnMinEl'] ? Number(raw['anMinEl']) : null,
          maxBytes: null,
          minBytes: null,
          exactBytes: null,
        };
        break;
      case EDataTypes.ARRAY_STRINGS:
        filters.arrayStringsConfig = {
          maxLength: raw['useAsMaxLen'] ? Number(raw['asMaxLen']) : null,
          minLength: raw['useAsMinLen'] ? Number(raw['asMinLen']) : null,
          length: raw['useAsLen'] ? Number(raw['asLen']) : null,
          maxElementLength: null,
          minElementLength: null,
          exactElementLength: null,
          maxBytes: null,
          minBytes: null,
          exactBytes: null,
        };
        break;
      case EDataTypes.BYTES:
        filters.bytesConfig = {
          maxBytes: raw['useBytesMax'] ? Number(raw['bytesMax']) : null,
          minBytes: raw['useBytesMin'] ? Number(raw['bytesMin']) : null,
          exactBytes: raw['useBytesExact'] ? Number(raw['bytesExact']) : null,
        };
        break;
      case EDataTypes.BOOLEAN:
        filters.booleanConfig = {
          value: raw['useBoolValue'] ? raw['boolValue'] === 'true' : null,
        };
        break;
      case EDataTypes.JSON:
        filters.jsonConfig = this.parseJsonFields(String(raw['jsonFieldsText'] ?? ''));
        break;
      default:
        if (CONTROL_MEDIA_DATA_TYPES.includes(dataType)) {
          filters.mediaConfig = {
            maxBytes: raw['useBytesMax'] ? Number(raw['bytesMax']) : null,
            minBytes: raw['useBytesMin'] ? Number(raw['bytesMin']) : null,
          };
        }
        break;
    }
    return filters;
  }

  private buildCustomValue(raw: Record<string, unknown>, dataType: EDataTypes) {
    return {
      numberValue: dataType === EDataTypes.NUMBER ? Number(raw['customNumber']) : null,
      stringValue: dataType === EDataTypes.STRING ? String(raw['customString'] ?? '') : null,
      arrayNumbersValue:
        dataType === EDataTypes.ARRAY_NUMBERS
          ? String(raw['customArrayNumbers'] ?? '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
              .map(Number)
          : null,
      arrayStringsValue:
        dataType === EDataTypes.ARRAY_STRINGS
          ? String(raw['customArrayStrings'] ?? '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : null,
      jsonValue: dataType === EDataTypes.JSON ? String(raw['customJson'] ?? '') : null,
      booleanValue:
        dataType === EDataTypes.BOOLEAN ? raw['customBoolean'] === 'true' : null,
      bytesBase64: dataType === EDataTypes.BYTES ? String(raw['customBytes'] ?? '') : null,
      filePath: CONTROL_MEDIA_DATA_TYPES.includes(dataType)
        ? String(raw['customFilePath'] ?? '').trim() || null
        : null,
    };
  }

  private applyInitialState(): void {
    const config = this.context.data.initialConfig;
    if (!config?.watches?.length) {
      return;
    }
    this.watches.clear();
    for (const watch of config.watches) {
      this.watches.push(this.createWatchGroup(watch));
    }
  }

  private buildConfig(): IControlServiceConfig {
    const watchesRaw = this.watches.getRawValue() as Record<string, unknown>[];
    const watches: IControlWatch[] = watchesRaw.map((raw) => {
      const rulesRaw = (raw['rules'] as Record<string, unknown>[]) ?? [];
      return {
        blockId: Number(raw['blockId']),
        channel: raw['channel'] as EControlChannel,
        dataType: raw['dataType'] as EDataTypes,
        filters: this.buildFilters(raw),
        rules: rulesRaw.map((rule) => {
          const actionsRaw = (rule['actions'] as Record<string, unknown>[]) ?? [];
          return {
            when: rule['when'] as EControlActionWhen,
            actions: actionsRaw.map((action) => {
              const type = action['type'] as EControlActionType;
              const targetDataType = action['targetDataType'] as EDataTypes;
              return {
                type,
                sendToBlock:
                  type === EControlActionType.SEND_TO_BLOCK
                    ? {
                        targetBlockId: Number(action['targetBlockId']),
                        valueMode: action['valueMode'] as EControlSendValueMode,
                        targetDataType,
                        customValue:
                          action['valueMode'] === EControlSendValueMode.CUSTOM
                            ? this.buildCustomValue(action, targetDataType)
                            : null,
                      }
                    : null,
                stopBlockIds:
                  type === EControlActionType.STOP_BLOCKS
                    ? String(action['stopBlockIds'] ?? '')
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map(Number)
                    : null,
                message:
                  type === EControlActionType.EXTREME_MESSAGE ||
                  type === EControlActionType.WARNING
                    ? String(action['message'] ?? '').trim() || null
                    : null,
              };
            }),
          };
        }),
      };
    });
    return { watches };
  }

  private submit(): void {
    if (!this.canSave()) {
      this.form.markAllAsTouched();
      return;
    }
    this.context.completeWith({ config: this.buildConfig() });
  }
}
