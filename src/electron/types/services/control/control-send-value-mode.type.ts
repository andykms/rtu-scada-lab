export enum EControlSendValueMode {
  /** Forward the observed value as-is. */
  PASSTHROUGH,
  /** Use a custom payload matching the target block input type. */
  CUSTOM,
}
