import { Injectable, signal } from '@angular/core';
import type {
  IAppNotification,
  IAppNotificationInput,
} from './notification.type';

const TOAST_LIMIT = 5;
const DEFAULT_DISMISS_MS = 12_000;

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly _items = signal<IAppNotification[]>([]);
  private seq = 0;
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  readonly items = this._items.asReadonly();

  /** Push a toast. Returns notification id. Universal — not tied to control alerts. */
  push(input: IAppNotificationInput): string {
    const id = `ntf-${Date.now()}-${++this.seq}`;
    const item: IAppNotification = {
      id,
      kind: input.kind ?? 'info',
      title: input.title,
      message: input.message ?? '',
      action: input.action,
      createdAt: Date.now(),
    };
    this._items.update((list) => [item, ...list].slice(0, TOAST_LIMIT));

    const duration =
      input.durationMs === undefined ? DEFAULT_DISMISS_MS : input.durationMs;
    if (duration > 0) {
      this.scheduleDismiss(id, duration);
    }
    return id;
  }

  dismiss(id: string): void {
    this.clearTimer(id);
    this._items.update((list) => list.filter((n) => n.id !== id));
  }

  runAction(id: string): void {
    const item = this._items().find((n) => n.id === id);
    if (!item?.action) {
      return;
    }
    const handler = item.action.handler;
    this.dismiss(id);
    handler();
  }

  clear(): void {
    for (const id of this.timers.keys()) {
      this.clearTimer(id);
    }
    this._items.set([]);
  }

  private scheduleDismiss(id: string, ms: number): void {
    this.clearTimer(id);
    this.timers.set(
      id,
      setTimeout(() => this.dismiss(id), ms),
    );
  }

  private clearTimer(id: string): void {
    const timer = this.timers.get(id);
    if (timer != null) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }
}
