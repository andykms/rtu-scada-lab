export interface ICompiledFeedEvent {
  id: string;
  timestamp: number;
  eventName: string;
  kind: 'status' | 'control' | 'debug' | 'block' | 'system';
  severity: 'info' | 'warning' | 'error';
  message: string;
  blockId?: number;
  data?: unknown;
}
