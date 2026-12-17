export type TAppNotificationKind = 'info' | 'warning' | 'emergency' | 'success';

export interface IAppNotificationAction {
  label: string;
  /** Called when the user clicks the action button (e.g. «Подробнее»). */
  handler: () => void;
}

export interface IAppNotificationInput {
  kind?: TAppNotificationKind;
  title: string;
  message?: string;
  /** Optional action button (universal — any consumer can supply a handler). */
  action?: IAppNotificationAction;
  /** Auto-dismiss delay in ms; omit to use default; `0` keeps until dismissed. */
  durationMs?: number;
}

export interface IAppNotification {
  id: string;
  kind: TAppNotificationKind;
  title: string;
  message: string;
  action?: IAppNotificationAction;
  createdAt: number;
}
