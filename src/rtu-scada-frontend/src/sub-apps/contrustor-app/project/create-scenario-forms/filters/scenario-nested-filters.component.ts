import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { EDataTypes } from '../../../../../../../electron/types/data-types/base-data-type.type';
import type {
  TScenarioArrayAnyIndexElementType,
  TScenarioJsonFieldDataType,
} from '../../../../../../../electron/types/scanarios/expect/filters/scenario-nested-filters.type';
import { EScenarioArrayAnyFilterKind } from '../../../../../../../electron/types/scanarios/expect/filters/scenario-nested-filters.type';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import {
  PaperButton,
  PaperCheckbox,
  PaperInput,
  PaperLabel,
  PaperSelectList,
  PaperTextfield,
} from '../../../../../paper-ui/base';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';
import { dataTypeLabelKey } from '../../create-block-forms/shared/data-type-options';
import {
  ARRAY_ANY_ELEMENT_TYPE_VARIANTS,
  ARRAY_ANY_FILTER_KINDS,
  JSON_FIELD_TYPE_VARIANTS,
  createArrayAnyFilterGroup,
  createJsonFieldGroup,
  filterKindLabelKey,
  filterNeedsElementType,
  filterNeedsIndex,
  filterNeedsNumber,
  isListFilterDataType,
  numberValueLabelKey,
  type TScenarioListFilterDataType,
} from '../shared/scenario-filter.helpers';
import { ScenarioFiltersListComponent } from './scenario-filters-list.component';

@Component({
  selector: 'constructor-scenario-nested-filters',
  templateUrl: './scenario-nested-filters.component.html',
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
    ScenarioFiltersListComponent,
    ScenarioNestedFiltersComponent,
  ],
})
export class ScenarioNestedFiltersComponent extends LanguageProvider {
  private readonly fb = inject(FormBuilder);

  /** `JSON` — FormArray of JSON fields; `ARRAY_ANY` — FormArray of array-any filters. */
  @Input({ required: true }) mode!: EDataTypes.JSON | EDataTypes.ARRAY_ANY;
  @Input({ required: true }) items!: FormArray<FormGroup>;
  @Output() readonly changed = new EventEmitter<void>();

  readonly dataTypes = EDataTypes;
  readonly typeVariants = JSON_FIELD_TYPE_VARIANTS;
  readonly arrayAnyKindVariants = ARRAY_ANY_FILTER_KINDS;
  readonly elementTypeVariants = ARRAY_ANY_ELEMENT_TYPE_VARIANTS;

  protected resolveJsonTypeLabel = (
    value: TScenarioJsonFieldDataType | null,
  ): string => {
    const key = dataTypeLabelKey(value);
    return key ? this.labelOf(key) : '';
  };

  protected resolveArrayAnyKindLabel = (value: number | null): string =>
    value == null
      ? ''
      : this.labelOf(filterKindLabelKey(EDataTypes.ARRAY_ANY, value));

  protected resolveElementTypeLabel = (
    value: TScenarioArrayAnyIndexElementType | null,
  ): string => {
    const key = dataTypeLabelKey(value);
    return key ? this.labelOf(key) : '';
  };

  protected jsonFieldType(index: number): TScenarioJsonFieldDataType {
    return this.items.at(index).get('type')?.value as TScenarioJsonFieldDataType;
  }

  protected jsonListFilterDataType(index: number): TScenarioListFilterDataType | null {
    const type = this.jsonFieldType(index);
    return isListFilterDataType(type) ? type : null;
  }

  protected jsonFiltersOf(index: number): FormArray<FormGroup> {
    return this.items.at(index).get('filters') as FormArray<FormGroup>;
  }

  protected jsonArrayAnyOf(index: number): FormArray<FormGroup> {
    return this.items.at(index).get('arrayAnyFilters') as FormArray<FormGroup>;
  }

  protected jsonNestedJsonOf(index: number): FormArray<FormGroup> {
    return this.items.at(index).get('jsonFields') as FormArray<FormGroup>;
  }

  protected arrayAnyKind(index: number): number {
    return Number(this.items.at(index).get('kind')?.value);
  }

  protected arrayAnyNeedsNumber(kind: number): boolean {
    return filterNeedsNumber(EDataTypes.ARRAY_ANY, kind);
  }

  protected arrayAnyNeedsIndex(kind: number): boolean {
    return filterNeedsIndex(EDataTypes.ARRAY_ANY, kind);
  }

  protected arrayAnyNeedsElementType(kind: number): boolean {
    return filterNeedsElementType(EDataTypes.ARRAY_ANY, kind);
  }

  protected arrayAnyNumberLabel(kind: number): string {
    return this.labelOf(numberValueLabelKey(EDataTypes.ARRAY_ANY, kind));
  }

  protected arrayAnyElementType(index: number): TScenarioArrayAnyIndexElementType {
    return this.items.at(index).get('elementType')
      ?.value as TScenarioArrayAnyIndexElementType;
  }

  protected arrayAnyListFilterDataType(
    index: number,
  ): TScenarioListFilterDataType | null {
    const type = this.arrayAnyElementType(index);
    return isListFilterDataType(type) ? type : null;
  }

  protected nestedFiltersOf(index: number): FormArray<FormGroup> {
    return this.items.at(index).get('nestedFilters') as FormArray<FormGroup>;
  }

  protected nestedArrayAnyOf(index: number): FormArray<FormGroup> {
    return this.items.at(index).get('nestedArrayAny') as FormArray<FormGroup>;
  }

  protected nestedJsonOf(index: number): FormArray<FormGroup> {
    return this.items.at(index).get('nestedJsonFields') as FormArray<FormGroup>;
  }

  protected addItem(): void {
    if (this.mode === EDataTypes.JSON) {
      this.items.push(createJsonFieldGroup(this.fb));
    } else {
      this.items.push(createArrayAnyFilterGroup(this.fb));
    }
    this.emitChanged();
  }

  protected removeItem(index: number): void {
    this.items.removeAt(index);
    this.emitChanged();
  }

  protected onJsonTypeChange(index: number): void {
    const group = this.items.at(index);
    (group.get('filters') as FormArray).clear();
    (group.get('arrayAnyFilters') as FormArray).clear();
    (group.get('jsonFields') as FormArray).clear();
    this.emitChanged();
  }

  protected onArrayAnyElementTypeChange(index: number): void {
    const group = this.items.at(index);
    (group.get('nestedFilters') as FormArray).clear();
    (group.get('nestedArrayAny') as FormArray).clear();
    (group.get('nestedJsonFields') as FormArray).clear();
    this.emitChanged();
  }

  protected emitChanged(): void {
    this.changed.emit();
  }

  protected labelOf(key: string): string {
    return (this.labels() as Record<string, string>)[key] ?? key;
  }
}
