export enum EControlChannel {
  /** Pipeline data the block received. */
  INPUT,
  /** Pipeline data the block produced. */
  OUTPUT,
  /** Data the block sent to the network (network blocks only). */
  NETWORK_OUT,
  /** Data the block received from the network (network blocks only). */
  NETWORK_IN,
}
