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
import { EDatabaseVariants } from '../../../../../../../electron/types/blocks/network-blocks/database/database.variants';
import type { ILoggerServiceConfig } from '../../../../../../../electron/types/services/logger/logger-service.type';
import type { ILoggerClientStyleGroupOptions } from '../../../../../../../electron/types/services/logger/logger-block-groups.type';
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
  ICreateServiceDialogData,
  ICreateServiceFormResult,
} from '../shared/create-service-dialog.model';
import { createFormRevisionTracker } from '../../create-block-forms/shared/form-revision';

type TGroupKey =
  | 'tcpServers'
  | 'tcpClients'
  | 'mqttClients'
  | 'com'
  | 'modbusRtu'
  | 'modbusTcp'
  | 'database'
  | 'httpClients';

const GROUP_KEYS: TGroupKey[] = [
  'tcpServers',
  'tcpClients',
  'mqttClients',
  'com',
  'modbusRtu',
  'modbusTcp',
  'database',
  'httpClients',
];

@Component({
  selector: 'constructor-logger-service',
  templateUrl: './logger.component.html',
  styleUrls: ['../shared/service-form.css', './logger.component.css'],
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
export class LoggerServiceFormComponent extends LanguageProvider {
  private readonly context = injectDialogContext<
    ICreateServiceFormResult<ILoggerServiceConfig>,
    ICreateServiceDialogData<ILoggerServiceConfig>
  >();
  private readonly projectService = inject(ProjectService);
  private readonly fb = new FormBuilder();

  readonly groupKeys = GROUP_KEYS;
  readonly dbVariants = EDatabaseVariants;
  readonly databaseVariants = [
    EDatabaseVariants.POSTGRESQL,
    EDatabaseVariants.MYSQL,
    EDatabaseVariants.SQLITE,
  ];

  readonly projectBlocks = this.projectService.listBlocks();

  readonly form = this.fb.nonNullable.group({
    groups: this.fb.nonNullable.group({
      tcpServers: this.createTcpServerGroup(),
      tcpClients: this.createClientGroup(),
      mqttClients: this.createClientGroup(),
      com: this.createClientGroup(),
      modbusRtu: this.createClientGroup(),
      modbusTcp: this.createClientGroup(),
      database: this.createClientGroup(),
      httpClients: this.createHttpGroup(),
    }),
    priorities: this.fb.nonNullable.array<FormGroup>([]),
    enableDatabase: [false],
    databaseVariant: [EDatabaseVariants.POSTGRESQL as EDatabaseVariants],
    host: [''],
    port: [5432 as number | null],
    username: [''],
    password: [''],
    databaseName: [''],
    table: ['logs'],
  });

  private readonly formSnapshot = toSignal(
    merge(this.form.valueChanges, this.form.statusChanges).pipe(startWith(null)),
    { initialValue: null },
  );
  private readonly formRx = createFormRevisionTracker(this.form);

  readonly enableDatabase = toSignal(
    this.form.controls.enableDatabase.valueChanges.pipe(
      startWith(this.form.controls.enableDatabase.value),
    ),
    { initialValue: false },
  );

  readonly databaseVariant = toSignal(
    this.form.controls.databaseVariant.valueChanges.pipe(
      startWith(this.form.controls.databaseVariant.value),
    ),
    { initialValue: EDatabaseVariants.POSTGRESQL },
  );

  readonly canSave = computed(() => {
    this.formSnapshot();
    this.formRx.formRev();
    if (!this.enableDatabase()) {
      return true;
    }
    const table = this.form.controls.table.value.trim();
    if (!table) {
      return false;
    }
    if (this.databaseVariant() === EDatabaseVariants.SQLITE) {
      return !!this.form.controls.databaseName.value.trim();
    }
    return (
      !!this.form.controls.host.value.trim() &&
      !!this.form.controls.databaseName.value.trim() &&
      this.form.controls.port.value != null
    );
  });

  readonly resolveDatabaseVariantLabel = (value: EDatabaseVariants | null): string => {
    const map = this.labels() as Record<string, string>;
    switch (value) {
      case EDatabaseVariants.POSTGRESQL:
        return map['databasePostgresql'] ?? 'PostgreSQL';
      case EDatabaseVariants.MYSQL:
        return map['databaseMysql'] ?? 'MySQL';
      case EDatabaseVariants.SQLITE:
        return map['databaseSqlite'] ?? 'SQLite';
      default:
        return '';
    }
  };

  readonly resolveBlockLabel = (value: number | null): string => {
    if (value == null) {
      return '';
    }
    const block = this.projectBlocks.find((b) => b.blockId === value);
    return block ? `${block.blockName} (ID: ${block.blockId})` : String(value);
  };

  readonly blockIdVariants = this.projectBlocks.map((b) => b.blockId);

  constructor() {
    super();
    this.applyInitialState();
    this.context.setMainActionEnabled(this.canSave());
    merge(this.form.valueChanges, this.form.statusChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.context.setMainActionEnabled(this.canSave()));
    this.context.mainAction$.pipe(takeUntilDestroyed()).subscribe(() => this.submit());
  }

  get priorities(): FormArray<FormGroup> {
    return this.form.controls.priorities as FormArray<FormGroup>;
  }

  protected groupForm(key: TGroupKey): FormGroup {
    return this.form.controls.groups.controls[key] as FormGroup;
  }

  protected groupEnabled(key: TGroupKey): boolean {
    return !!this.groupForm(key).controls['enabled']?.value;
  }

  protected groupLabel(key: TGroupKey): string {
    const map = this.labels() as Record<string, string>;
    const labels: Record<TGroupKey, string> = {
      tcpServers: map['tcpServer'] ?? key,
      tcpClients: map['tcpClient'] ?? key,
      mqttClients: map['mqttClient'] ?? key,
      com: map['comPort'] ?? key,
      modbusRtu: map['modbusRtu'] ?? key,
      modbusTcp: map['modbusTcp'] ?? key,
      database: map['database'] ?? key,
      httpClients: map['httpClient'] ?? key,
    };
    return labels[key];
  }

  protected isTcpServer(key: TGroupKey): boolean {
    return key === 'tcpServers';
  }

  protected isHttp(key: TGroupKey): boolean {
    return key === 'httpClients';
  }

  protected onFormDomEvent(): void {
    this.formRx.onFormDomEvent();
    this.context.setMainActionEnabled(this.canSave());
  }

  protected addPriority(): void {
    const firstId = this.blockIdVariants[0] ?? 0;
    this.priorities.push(
      this.fb.nonNullable.group({
        blockId: [firstId, Validators.required],
        priority: [0, Validators.required],
      }),
    );
    this.onFormDomEvent();
  }

  protected removePriority(index: number): void {
    this.priorities.removeAt(index);
    this.onFormDomEvent();
  }

  private createTcpServerGroup(): FormGroup {
    return this.fb.nonNullable.group({
      enabled: [false],
      logOutgoingToClients: [true],
      logIncomingFromClients: [true],
      logTypeErrors: [true],
    });
  }

  private createClientGroup(): FormGroup {
    return this.fb.nonNullable.group({
      enabled: [false],
      logOutgoing: [true],
      logIncoming: [true],
      logTypeErrors: [true],
      logConnectionErrors: [true],
    });
  }

  private createHttpGroup(): FormGroup {
    return this.fb.nonNullable.group({
      enabled: [false],
      logOutgoing: [true],
      logIncoming: [true],
      logTypeErrors: [true],
      logRequestErrors: [true],
    });
  }

  private applyInitialState(): void {
    const config = this.context.data.initialConfig;
    if (!config) {
      return;
    }
    for (const key of GROUP_KEYS) {
      const opts = config.groups[key];
      const group = this.groupForm(key);
      if (!opts) {
        group.patchValue({ enabled: false });
        continue;
      }
      group.patchValue({ enabled: true, ...opts });
    }
    this.priorities.clear();
    for (const entry of config.blockPriorities ?? []) {
      this.priorities.push(
        this.fb.nonNullable.group({
          blockId: [entry.blockId, Validators.required],
          priority: [entry.priority, Validators.required],
        }),
      );
    }
    if (config.database) {
      this.form.patchValue({
        enableDatabase: true,
        databaseVariant: config.database.variant,
        host: config.database.connection.host ?? '',
        port: config.database.connection.port,
        username: config.database.connection.username ?? '',
        password: config.database.connection.password ?? '',
        databaseName: config.database.connection.databaseName ?? '',
        table: config.database.table,
      });
    }
  }

  private buildConfig(): ILoggerServiceConfig {
    const raw = this.form.getRawValue();
    const tcpServers = raw.groups.tcpServers as {
      enabled: boolean;
      logOutgoingToClients: boolean;
      logIncomingFromClients: boolean;
      logTypeErrors: boolean;
    };
    const httpClients = raw.groups.httpClients as {
      enabled: boolean;
      logOutgoing: boolean;
      logIncoming: boolean;
      logTypeErrors: boolean;
      logRequestErrors: boolean;
    };
    const asClient = (value: unknown) =>
      value as {
        enabled: boolean;
        logOutgoing: boolean;
        logIncoming: boolean;
        logTypeErrors: boolean;
        logConnectionErrors: boolean;
      };

    const groups = {
      tcpServers: tcpServers.enabled
        ? {
            logOutgoingToClients: tcpServers.logOutgoingToClients,
            logIncomingFromClients: tcpServers.logIncomingFromClients,
            logTypeErrors: tcpServers.logTypeErrors,
          }
        : null,
      tcpClients: this.buildClientOpts(asClient(raw.groups.tcpClients)),
      mqttClients: this.buildClientOpts(asClient(raw.groups.mqttClients)),
      com: this.buildClientOpts(asClient(raw.groups.com)),
      modbusRtu: this.buildClientOpts(asClient(raw.groups.modbusRtu)),
      modbusTcp: this.buildClientOpts(asClient(raw.groups.modbusTcp)),
      database: this.buildClientOpts(asClient(raw.groups.database)),
      httpClients: httpClients.enabled
        ? {
            logOutgoing: httpClients.logOutgoing,
            logIncoming: httpClients.logIncoming,
            logTypeErrors: httpClients.logTypeErrors,
            logRequestErrors: httpClients.logRequestErrors,
          }
        : null,
    };

    const blockPriorities = (raw.priorities as { blockId: number; priority: number }[])
      .filter((p) => Number.isFinite(p.blockId))
      .map((p) => ({
        blockId: Number(p.blockId),
        priority: Number(p.priority) || 0,
      }));

    const database = raw.enableDatabase
      ? {
          variant: raw.databaseVariant,
          table: raw.table.trim(),
          connection:
            raw.databaseVariant === EDatabaseVariants.SQLITE
              ? {
                  host: null,
                  port: null,
                  username: null,
                  password: null,
                  databaseName: raw.databaseName.trim() || null,
                }
              : {
                  host: raw.host.trim() || null,
                  port: raw.port,
                  username: raw.username.trim() || null,
                  password: raw.password || null,
                  databaseName: raw.databaseName.trim() || null,
                },
        }
      : null;

    return { groups, blockPriorities, database };
  }

  private buildClientOpts(group: {
    enabled: boolean;
    logOutgoing: boolean;
    logIncoming: boolean;
    logTypeErrors: boolean;
    logConnectionErrors: boolean;
  }): ILoggerClientStyleGroupOptions | null {
    if (!group.enabled) {
      return null;
    }
    return {
      logOutgoing: group.logOutgoing,
      logIncoming: group.logIncoming,
      logTypeErrors: group.logTypeErrors,
      logConnectionErrors: group.logConnectionErrors,
    };
  }

  private submit(): void {
    if (!this.canSave()) {
      this.form.markAllAsTouched();
      return;
    }
    this.context.completeWith({ config: this.buildConfig() });
  }
}
