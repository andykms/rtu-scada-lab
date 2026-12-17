import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  catchError,
  firstValueFrom,
  forkJoin,
  of,
  Subscription,
} from 'rxjs';
import type { ICompiledFrontendBridgePayload } from '../../../../electron/types/api/compiled-mode/compiled-frontend-bridge.type';
import type {
  IComNetworkSettings,
  IModbusRtuNetworkSettings,
  IModbusTcpNetworkSettings,
  IMqttClientNetworkSettings,
  ITcpClientNetworkSettings,
  ITcpServerNetworkSettings,
  TDatabaseNetworkSettings,
} from '../../../../electron/types/api/compiled-mode/network-settings.type';
import type { EDataTypes } from '../../../../electron/types/data-types/base-data-type.type';
import type { IStatusEvent } from '../../../../electron/types/events/electron/status-event.type';
import type { IDebugEvent } from '../../../../electron/types/events/electron/debug-event.type';
import { EDebugEventType } from '../../../../electron/types/events/electron/debug-event.type';
import type { EInteractionEventType } from '../../../../electron/types/events/frontend/internal/interaction-event.type';
import type { IProjectFile } from '../../../../electron/types/project/project-file/project-file.type';
import type { IScenarioEvent } from '../../../../electron/types/events/electron/scenario-event.type';
import { EScenarioEventType } from '../../../../electron/types/events/electron/scenario-event.type';
import type { IScenario } from '../../../../electron/types/scanarios/scenario.type';
import type { IScenarioRunResult } from '../../../../electron/types/scanarios/scenario-run-result.type';
import type { IControlActionRule } from '../../../../electron/types/services/control/control-action-rule.type';
import type { IControlFilters } from '../../../../electron/types/services/control/filters/control-filters.type';
import { EWorkerBlockType } from '../../../../electron/types/workers/worker-block-types.type';
import { EWorkerStatus } from '../../../../electron/types/workers/worker-statuses.type';
import { ElectronAPIService } from '../electron-api/electron-api.service';
import { LanguageService } from '../language/language.service';
import { NotificationService } from '../notification/notification.service';
import { ProjectService } from '../project/project.service';
import type { ICompiledFeedEvent } from './compiled-app-event.type';
import type { ICompiledControlAlert } from './compiled-control-alert.type';
import { ECompiledRunState } from './compiled-app-run-state';
import type {
  ICompiledControlEventNames,
  ICompiledDebugEventNames,
  ICompiledScenarioEventNames,
  IWorkerStatusInfo,
} from '../../types/electron/electron-api.type';

/** Shape of control alert after main-process serialization for IPC. */
interface ISerializedControlAlertPayload {
  workerId: number;
  message: string | null;
  timestamp: string;
  filters: IControlFilters;
  rules: IControlActionRule[];
  dataType: EDataTypes | null;
  dataValue: unknown;
}

const FEED_LIMIT = 200;
const READY_POLL_MS = 400;
const READY_TIMEOUT_MS = 120_000;

@Injectable({
  providedIn: 'root',
})
export class CompiledAppStateService {
  private readonly api = inject(ElectronAPIService);
  private readonly projectService = inject(ProjectService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notifications = inject(NotificationService);
  private readonly language = inject(LanguageService);

  private readonly _project = signal<IProjectFile | null>(null);
  private readonly _workers = signal<IWorkerStatusInfo[]>([]);
  private readonly _scenarios = signal<IScenario[]>([]);
  private readonly _scenarioRuns = signal<Record<number, IScenarioRunResult>>(
    {},
  );
  private readonly _scenarioLive = signal<Record<number, IScenarioEvent | null>>(
    {},
  );
  private readonly _runningScenarioIds = signal<number[]>([]);
  private readonly _runState = signal<ECompiledRunState>(ECompiledRunState.IDLE);
  private readonly _isDemoMode = signal(false);
  private readonly _demoProjectId = signal<number | null>(null);
  private readonly _elapsedMs = signal(0);
  private readonly _errorBanner = signal<string | null>(null);
  private readonly _controlAlerts = signal<ICompiledControlAlert[]>([]);
  private readonly _controlEvents = signal<ICompiledFeedEvent[]>([]);
  private readonly _debugEvents = signal<ICompiledFeedEvent[]>([]);
  private readonly _blockEvents = signal<ICompiledFeedEvent[]>([]);
  private readonly _controlEventNames = signal<ICompiledControlEventNames | null>(
    null,
  );
  private readonly _debugEventNames = signal<ICompiledDebugEventNames | null>(
    null,
  );
  private readonly _scenarioEventNames =
    signal<ICompiledScenarioEventNames | null>(null);
  private readonly _initialized = signal(false);

  readonly project = this._project.asReadonly();
  readonly workers = this._workers.asReadonly();
  readonly scenarios = this._scenarios.asReadonly();
  readonly scenarioRuns = this._scenarioRuns.asReadonly();
  readonly scenarioLive = this._scenarioLive.asReadonly();
  readonly runningScenarioIds = this._runningScenarioIds.asReadonly();
  readonly runState = this._runState.asReadonly();
  readonly isDemoMode = this._isDemoMode.asReadonly();
  readonly demoProjectId = this._demoProjectId.asReadonly();
  readonly elapsedMs = this._elapsedMs.asReadonly();
  readonly errorBanner = this._errorBanner.asReadonly();
  readonly controlAlerts = this._controlAlerts.asReadonly();
  readonly controlEvents = this._controlEvents.asReadonly();
  readonly debugEvents = this._debugEvents.asReadonly();
  readonly blockEvents = this._blockEvents.asReadonly();
  readonly initialized = this._initialized.asReadonly();

  readonly isRunning = computed(
    () => this._runState() === ECompiledRunState.RUNNING,
  );
  readonly isStarting = computed(
    () => this._runState() === ECompiledRunState.STARTING,
  );
  readonly canStart = computed(
    () => this._runState() === ECompiledRunState.IDLE,
  );

  readonly canStop = computed(
    () =>
      this._runState() === ECompiledRunState.RUNNING ||
      this._runState() === ECompiledRunState.STARTING,
  );

  readonly elapsedLabel = computed(() => formatElapsed(this._elapsedMs()));

  readonly crashWorkers = computed(() =>
    this._workers().filter((w) => w.status === EWorkerStatus.CRASH),
  );

  readonly warningAlerts = computed(() =>
    this._controlAlerts().filter((a) => a.kind === 'warning'),
  );

  readonly emergencyAlerts = computed(() =>
    this._controlAlerts().filter((a) => a.kind === 'emergency'),
  );

  /** @deprecated Prefer warningAlerts / emergencyAlerts for UI cards. */
  readonly warningEvents = computed(() =>
    this._controlEvents().filter((e) => e.severity === 'warning'),
  );

  /** @deprecated Prefer emergencyAlerts for UI cards. */
  readonly emergencyEvents = computed(() =>
    this._controlEvents().filter((e) => e.severity === 'error'),
  );

  private bridgeSubs: Subscription[] = [];
  private timerId: ReturnType<typeof setInterval> | null = null;
  private timerStartedAt = 0;
  private eventSeq = 0;
  private startGeneration = 0;

  constructor() {
    this.destroyRef.onDestroy(() => this.teardownBridge());
  }

  /** Enter compile UI: load snapshot and subscribe to IPC push. */
  async bootstrap(options?: {
    isDemoMode?: boolean;
    projectId?: number | null;
  }): Promise<void> {
    if (options?.isDemoMode != null) {
      this._isDemoMode.set(!!options.isDemoMode);
    }
    if (options?.projectId != null) {
      this._demoProjectId.set(options.projectId);
    }

    await this.refreshSnapshot();
    this.attachBridge();
    this._initialized.set(true);
  }

  setDemoMode(isDemo: boolean, projectId?: number | null): void {
    this._isDemoMode.set(isDemo);
    if (projectId !== undefined) {
      this._demoProjectId.set(projectId);
    }
  }

  clearErrorBanner(): void {
    this._errorBanner.set(null);
  }

  async refreshSnapshot(): Promise<void> {
    try {
      const [
        project,
        workers,
        scenarios,
        running,
        controlNames,
        debugNames,
        scenarioNames,
      ] = await firstValueFrom(
        forkJoin([
          this.api.compiledGetProject().pipe(catchError(() => of(null))),
          this.api.compiledGetWorkerStatuses().pipe(catchError(() => of([]))),
          this.api.compiledGetScenarios().pipe(catchError(() => of([]))),
          this.api.compiledIsAppRunning().pipe(catchError(() => of(false))),
          this.api
            .compiledGetControlEventNames()
            .pipe(catchError(() => of(null))),
          this.api
            .compiledGetDebugEventNames()
            .pipe(catchError(() => of(null))),
          this.api
            .compiledGetScenarioEventNames()
            .pipe(catchError(() => of(null))),
        ]),
      );

      if (project) {
        this._project.set(project);
        this.projectService.setProjectFile(project);
        this.projectService.setProjectId(project.projectId);
      }
      this._workers.set(workers ?? []);
      this._scenarios.set(scenarios ?? []);
      this._controlEventNames.set(controlNames);
      this._debugEventNames.set(debugNames);
      this._scenarioEventNames.set(scenarioNames);

      if (running && this._runState() === ECompiledRunState.IDLE) {
        this._runState.set(ECompiledRunState.RUNNING);
        this.startTimer();
      } else if (!running && this._runState() === ECompiledRunState.RUNNING) {
        this._runState.set(ECompiledRunState.IDLE);
        this.stopTimer(true);
      }
    } catch (err) {
      this._errorBanner.set(errorMessage(err, 'Не удалось загрузить runtime'));
    }
  }

  async startApp(): Promise<void> {
    if (
      this._runState() === ECompiledRunState.STARTING ||
      this._runState() === ECompiledRunState.RUNNING ||
      this._runState() === ECompiledRunState.STOPPING
    ) {
      return;
    }

    this.clearErrorBanner();
    this._runState.set(ECompiledRunState.STARTING);
    const generation = ++this.startGeneration;

    try {
      await firstValueFrom(this.api.compiledStartApp());
      const ready = await this.waitUntilWorkersReady(generation);
      if (generation !== this.startGeneration) {
        return;
      }
      if (!ready.ok) {
        this._errorBanner.set(ready.error);
        this._runState.set(ECompiledRunState.RUNNING);
        this.startTimer();
        return;
      }

      if (generation !== this.startGeneration) {
        return;
      }
      // Mark app running before scenarios so timer/UI are not blocked by EXPECT waits.
      this._runState.set(ECompiledRunState.RUNNING);
      this.startTimer();
      await this.refreshSnapshot();

      const startupIds = await firstValueFrom(
        this.api.compiledGetStartupScenarioIds().pipe(catchError(() => of([]))),
      );
      void this.runStartupScenarios(startupIds, generation);
    } catch (err) {
      this._errorBanner.set(errorMessage(err, 'Не удалось запустить приложение'));
      this._runState.set(ECompiledRunState.IDLE);
      this.stopTimer(true);
    }
  }

  private async runStartupScenarios(
    startupIds: number[],
    generation: number,
  ): Promise<void> {
    for (const id of startupIds) {
      if (generation !== this.startGeneration) {
        return;
      }
      try {
        await firstValueFrom(this.api.compiledStartScenario(id));
      } catch (err) {
        this._errorBanner.set(
          errorMessage(err, `Не удалось запустить сценарий #${id}`),
        );
      }
    }
  }

  async stopApp(): Promise<void> {
    if (this._runState() === ECompiledRunState.IDLE) {
      return;
    }
    this.startGeneration += 1;
    this._runState.set(ECompiledRunState.STOPPING);
    try {
      await firstValueFrom(this.api.compiledStopApp());
    } catch (err) {
      this._errorBanner.set(errorMessage(err, 'Не удалось остановить приложение'));
    } finally {
      this._runState.set(ECompiledRunState.IDLE);
      this.stopTimer(true);
      await this.refreshSnapshot();
    }
  }

  async startScenario(scenarioId: number): Promise<void> {
    if (this._runState() !== ECompiledRunState.RUNNING) {
      this._errorBanner.set('Сначала запустите приложение');
      return;
    }
    try {
      await firstValueFrom(this.api.compiledStartScenario(scenarioId));
    } catch (err) {
      this._errorBanner.set(
        errorMessage(err, `Не удалось запустить сценарий #${scenarioId}`),
      );
    }
  }

  async reconnectWorker(blockType: EWorkerBlockType, blockId: number): Promise<void> {
    try {
      switch (blockType) {
        case EWorkerBlockType.TCP_CLIENT:
          await firstValueFrom(this.api.compiledReconnectTcpClient(blockId));
          break;
        case EWorkerBlockType.MQTT_CLIENT:
          await firstValueFrom(this.api.compiledReconnectMqttClient(blockId));
          break;
        case EWorkerBlockType.COM:
          await firstValueFrom(this.api.compiledReconnectCom(blockId));
          break;
        case EWorkerBlockType.TCP_SERVER:
          await firstValueFrom(this.api.compiledReconnectTcpServer(blockId));
          break;
        case EWorkerBlockType.DATABASE:
          await firstValueFrom(this.api.compiledReconnectDatabase(blockId));
          break;
        case EWorkerBlockType.MODBUS_TCP:
          await firstValueFrom(this.api.compiledReconnectModbusTcp(blockId));
          break;
        case EWorkerBlockType.MODBUS_RTU:
          await firstValueFrom(this.api.compiledReconnectModbusRtu(blockId));
          break;
        default:
          this._errorBanner.set('Переподключение недоступно для этого типа блока');
          return;
      }
      await this.refreshSnapshot();
    } catch (err) {
      this._errorBanner.set(errorMessage(err, 'Ошибка переподключения'));
    }
  }

  async updateTcpClientNetworkSettings(
    blockId: number,
    settings: ITcpClientNetworkSettings,
  ): Promise<void> {
    await firstValueFrom(
      this.api.compiledUpdateTcpClientNetworkSettings(blockId, settings),
    );
    await this.refreshSnapshot();
  }

  async updateMqttClientNetworkSettings(
    blockId: number,
    settings: IMqttClientNetworkSettings,
  ): Promise<void> {
    await firstValueFrom(
      this.api.compiledUpdateMqttClientNetworkSettings(blockId, settings),
    );
    await this.refreshSnapshot();
  }

  async updateComNetworkSettings(
    blockId: number,
    settings: IComNetworkSettings,
  ): Promise<void> {
    await firstValueFrom(
      this.api.compiledUpdateComNetworkSettings(blockId, settings),
    );
    await this.refreshSnapshot();
  }

  async updateDatabaseNetworkSettings(
    blockId: number,
    settings: TDatabaseNetworkSettings,
  ): Promise<void> {
    await firstValueFrom(
      this.api.compiledUpdateDatabaseNetworkSettings(blockId, settings),
    );
    await this.refreshSnapshot();
  }

  async updateModbusTcpNetworkSettings(
    blockId: number,
    settings: IModbusTcpNetworkSettings,
  ): Promise<void> {
    await firstValueFrom(
      this.api.compiledUpdateModbusTcpNetworkSettings(blockId, settings),
    );
    await this.refreshSnapshot();
  }

  async updateModbusRtuNetworkSettings(
    blockId: number,
    settings: IModbusRtuNetworkSettings,
  ): Promise<void> {
    await firstValueFrom(
      this.api.compiledUpdateModbusRtuNetworkSettings(blockId, settings),
    );
    await this.refreshSnapshot();
  }

  async updateTcpServerNetworkSettings(
    blockId: number,
    settings: ITcpServerNetworkSettings,
  ): Promise<void> {
    await firstValueFrom(
      this.api.compiledUpdateTcpServerNetworkSettings(blockId, settings),
    );
    await this.refreshSnapshot();
  }

  async emitInteractionEvent(
    blockId: number,
    type: EInteractionEventType,
    value: string,
  ): Promise<void> {
    try {
      await firstValueFrom(
        this.api.compiledEmitInteractionEvent(blockId, type, value),
      );
      this.pushFeed(this._blockEvents, {
        kind: 'block',
        severity: 'info',
        eventName: `interaction:${type}`,
        message: value,
        blockId,
        data: { blockId, type, value },
      });
    } catch (err) {
      const message = errorMessage(err, 'Не удалось отправить действие');
      this._errorBanner.set(message);
      throw err instanceof Error ? err : new Error(message);
    }
  }

  sendUserData(blockId: number, dataType: EDataTypes, value: unknown): void {
    this.api
      .compiledSendUserData(blockId, dataType, value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: (err) => this._errorBanner.set(errorMessage(err)) });
  }

  blockEventsFor(blockId: number): ICompiledFeedEvent[] {
    return this._blockEvents().filter((e) => e.blockId === blockId);
  }

  async exitDemo(): Promise<void> {
    const projectId = this._demoProjectId() ?? this._project()?.projectId ?? null;
    if (this._runState() !== ECompiledRunState.IDLE) {
      await this.stopApp();
    }
    try {
      await firstValueFrom(this.api.closeDemoMode());
    } catch {
      // ignore
    }
    this.teardownBridge();
    this._isDemoMode.set(false);
    this._initialized.set(false);
    if (projectId != null) {
      await this.router.navigate(['/constructor', 'project', projectId]);
    } else {
      await this.router.navigate(['/constructor', 'home']);
    }
  }

  private attachBridge(): void {
    this.teardownBridge();

    this.bridgeSubs.push(
      this.api.onCompiledStatus().subscribe((payload) => this.onStatus(payload)),
      this.api.onCompiledControl().subscribe((payload) => this.onControl(payload)),
      this.api.onCompiledDebug().subscribe((payload) => this.onDebug(payload)),
      this.api.onCompiledTcpServer().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledTcpClient().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledMqttClient().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledCom().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledDatabase().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledHttpClient().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledModbusTcp().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledModbusRtu().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledConverter().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledIndicators().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledGraphs().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledMedia().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledInteraction().subscribe((p) => this.onBlockEvent(p)),
      this.api.onCompiledScenario().subscribe((p) => this.onScenario(p)),
    );
  }

  private onScenario(payload: ICompiledFrontendBridgePayload): void {
    const event = payload.data as IScenarioEvent | null;
    if (!event || event.scenarioId == null) {
      return;
    }
    const scenarioId = event.scenarioId;

    if (event.type === EScenarioEventType.SCENARIO_START) {
      this._runningScenarioIds.update((ids) =>
        ids.includes(scenarioId) ? ids : [...ids, scenarioId],
      );
      this._scenarioLive.update((map) => ({ ...map, [scenarioId]: event }));
      return;
    }

    if (event.type === EScenarioEventType.ACTION_EXECUTE) {
      this._scenarioLive.update((map) => ({ ...map, [scenarioId]: event }));
      return;
    }

    if (event.type === EScenarioEventType.SCENARIO_END) {
      this._runningScenarioIds.update((ids) =>
        ids.filter((id) => id !== scenarioId),
      );
      this._scenarioLive.update((map) => ({ ...map, [scenarioId]: event }));
      if (event.result) {
        this._scenarioRuns.update((map) => ({
          ...map,
          [scenarioId]: event.result as IScenarioRunResult,
        }));
      }
    }
  }

  private teardownBridge(): void {
    for (const sub of this.bridgeSubs) {
      sub.unsubscribe();
    }
    this.bridgeSubs = [];
    this.stopTimer(false);
  }

  private onStatus(payload: ICompiledFrontendBridgePayload): void {
    const data = payload.data as IStatusEvent;
    if (!data?.blockConfig) {
      return;
    }
    const blockId = data.blockConfig.blockId;
    this._workers.update((list) => {
      const next = [...list];
      const idx = next.findIndex((w) => w.blockId === blockId);
      const info: IWorkerStatusInfo = {
        blockId,
        blockName: data.blockConfig.blockName,
        blockType:
          idx >= 0 ? next[idx].blockType : ('' as unknown as EWorkerBlockType),
        status: data.status,
        prevStatus: idx >= 0 ? next[idx].status : data.status,
      };
      if (idx >= 0) {
        info.blockType = next[idx].blockType;
        next[idx] = info;
      } else {
        next.push(info);
      }
      return next;
    });

    if (data.status === EWorkerStatus.CRASH) {
      const labels = this.language.labels();
      const crashLabel = labels?.compileStatusCrash ?? 'Авария';
      this.pushFeed(this._debugEvents, {
        kind: 'status',
        severity: 'error',
        eventName: payload.eventName,
        message: `${crashLabel}: ${data.blockConfig.blockName} (ID: ${blockId})`,
        blockId,
        data,
      });
      if (this._runState() === ECompiledRunState.STARTING) {
        this._errorBanner.set(
          `Блок «${data.blockConfig.blockName}» в состоянии ${crashLabel}`,
        );
      }
    }

    // Control STOP_APP stops workers; sync run flag when backend says not running.
    void firstValueFrom(this.api.compiledIsAppRunning()).then((running) => {
      if (
        !running &&
        (this._runState() === ECompiledRunState.RUNNING ||
          this._runState() === ECompiledRunState.STARTING)
      ) {
        this.startGeneration += 1;
        this._runState.set(ECompiledRunState.IDLE);
        this.stopTimer(true);
      }
    });
  }

  private onControl(payload: ICompiledFrontendBridgePayload): void {
    const names = this._controlEventNames();
    const raw = payload.data as ISerializedControlAlertPayload;
    const isEmergency =
      names != null && payload.eventName === names.emergencyEventName;
    const isWarning =
      names != null && payload.eventName === names.warningEventName;
    if (!isEmergency && !isWarning) {
      return;
    }

    const kind = isEmergency ? 'emergency' : 'warning';
    const labels = this.language.labels();
    const workerId = Number(raw?.workerId ?? 0);
    const workerName =
      this._workers().find((w) => w.blockId === workerId)?.blockName ??
      `ID: ${workerId}`;
    const kindTitle =
      kind === 'emergency'
        ? (labels?.compileCrashes ?? 'Аварии')
        : (labels?.compileWarnings ?? 'Предупреждения');
    const message =
      raw?.message?.trim() ||
      (kind === 'emergency'
        ? (labels?.compileDefaultEmergency ?? 'Аварийное сообщение службы контроля')
        : (labels?.compileDefaultWarning ?? 'Предупреждение службы контроля'));

    const alert: ICompiledControlAlert = {
      id: `alert-${Date.now()}-${++this.eventSeq}`,
      kind,
      timestamp: raw?.timestamp ? Date.parse(raw.timestamp) || Date.now() : Date.now(),
      workerId,
      workerName,
      message,
      dataType: raw?.dataType ?? null,
      dataValue: raw?.dataValue ?? null,
      filters: raw?.filters ?? ({} as IControlFilters),
      rules: Array.isArray(raw?.rules) ? raw.rules : [],
    };

    this._controlAlerts.update((list) => [alert, ...list].slice(0, FEED_LIMIT));

    this.pushFeed(this._controlEvents, {
      kind: 'control',
      severity: kind === 'emergency' ? 'error' : 'warning',
      eventName: kindTitle,
      message: `${workerName}: ${message}`,
      blockId: workerId,
      data: alert,
    });

    this.notifications.push({
      kind: kind === 'emergency' ? 'emergency' : 'warning',
      title: kindTitle,
      message: `${workerName}: ${message}`,
      action: {
        label: labels?.compileView ?? 'Подробнее',
        handler: () => {
          void this.router.navigate(['/compile', 'control'], {
            queryParamsHandling: 'preserve',
            queryParams: { alertId: alert.id },
          });
        },
      },
    });
  }

  private onDebug(payload: ICompiledFrontendBridgePayload): void {
    const data = payload.data as IDebugEvent;
    const severity: ICompiledFeedEvent['severity'] =
      data?.type === EDebugEventType.ERROR ? 'error' : 'info';
    const message =
      data?.message?.trim() ||
      data?.error?.message ||
      debugTypeLabel(data?.type) ||
      payload.eventName;

    this.pushFeed(this._debugEvents, {
      kind: 'debug',
      severity,
      eventName: payload.eventName,
      message,
      data,
    });
  }

  private onBlockEvent(payload: ICompiledFrontendBridgePayload): void {
    const data = payload.data as {
      blockId?: number;
      blockName?: string;
      type?: string;
      message?: string;
      value?: string;
      data?: string;
      body?: unknown;
    };
    const blockId = data?.blockId;
    const payloadText =
      data?.message?.trim() ||
      (data?.value != null ? String(data.value) : null) ||
      (data?.data != null && String(data.data).length > 0
        ? String(data.data)
        : null) ||
      (data?.body != null ? JSON.stringify(data.body) : null);
    const message =
      payloadText != null
        ? data?.type
          ? `${data.blockName ?? 'block'}: ${data.type} → ${payloadText}`
          : payloadText
        : data?.type
          ? `${data.blockName ?? 'block'}: ${data.type}`
          : payload.eventName;

    this.pushFeed(this._blockEvents, {
      kind: 'block',
      severity: 'info',
      eventName: payload.eventName,
      message,
      blockId,
      data: payload.data,
    });
  }

  private pushFeed(
    target: typeof this._controlEvents,
    partial: Omit<ICompiledFeedEvent, 'id' | 'timestamp'>,
  ): void {
    const event: ICompiledFeedEvent = {
      id: `${Date.now()}-${++this.eventSeq}`,
      timestamp: Date.now(),
      ...partial,
    };
    target.update((list) => [event, ...list].slice(0, FEED_LIMIT));
  }

  private startTimer(): void {
    this.stopTimer(true);
    this.timerStartedAt = Date.now();
    this._elapsedMs.set(0);
    this.timerId = setInterval(() => {
      this._elapsedMs.set(Date.now() - this.timerStartedAt);
    }, 250);
  }

  private stopTimer(reset: boolean): void {
    if (this.timerId != null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (reset) {
      this._elapsedMs.set(0);
    }
  }

  private async waitUntilWorkersReady(
    generation: number,
  ): Promise<{ ok: boolean; error: string }> {
    const deadline = Date.now() + READY_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (generation !== this.startGeneration) {
        return { ok: false, error: 'Старт отменён' };
      }
      const workers = await firstValueFrom(
        this.api.compiledGetWorkerStatuses().pipe(catchError(() => of([]))),
      );
      this._workers.set(workers);

      if (workers.length === 0) {
        return { ok: true, error: '' };
      }

      const crashed = workers.filter((w) => w.status === EWorkerStatus.CRASH);
      if (crashed.length > 0) {
        const names = crashed.map((w) => w.blockName).join(', ');
        return {
          ok: false,
          error: `Не все блоки готовы (CRASH): ${names}. Проверьте подключение и повторите.`,
        };
      }

      const allReady = workers.every(
        (w) =>
          w.status === EWorkerStatus.READY ||
          w.status === EWorkerStatus.PROCESSES,
      );
      if (allReady) {
        return { ok: true, error: '' };
      }

      await sleep(READY_POLL_MS);
    }
    return {
      ok: false,
      error: 'Таймаут ожидания готовности блоков',
    };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

function errorMessage(err: unknown, fallback = 'Ошибка'): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) {
      return msg;
    }
  }
  if (typeof err === 'string' && err.trim()) {
    return err;
  }
  return fallback;
}

function debugTypeLabel(type: EDebugEventType | undefined): string {
  switch (type) {
    case EDebugEventType.ERROR:
      return 'Ошибка';
    case EDebugEventType.MESSAGE_QUEUE_GIVE:
      return 'Очередь: выдача';
    case EDebugEventType.MESSAGE_QUEUE_SEND:
      return 'Очередь: отправка';
    case EDebugEventType.ORCHESTRATOR_GIVE:
      return 'Оркестратор: выдача';
    case EDebugEventType.ORCHESTRATOR_SEND:
      return 'Оркестратор: отправка';
    default:
      return '';
  }
}
