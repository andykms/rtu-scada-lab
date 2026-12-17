export interface ICreateServiceDialogData<TConfig> {
  isEdit?: boolean;
  initialConfig?: TConfig | null;
}

export interface ICreateServiceFormResult<TConfig> {
  config: TConfig;
}
