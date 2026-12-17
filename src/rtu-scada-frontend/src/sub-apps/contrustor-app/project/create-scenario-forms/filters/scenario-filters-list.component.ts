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
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import {
  PaperButton,
  PaperInput,
  PaperLabel,
  PaperSelectList,
  PaperTextfield,
} from '../../../../../paper-ui/base';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';
import {
  createScalarFilterGroup,
  filterKindLabelKey,
  filterKindsForDataType,
  filterNeedsArrayNumbers,
  filterNeedsArrayStrings,
  filterNeedsIndex,
  filterNeedsNumber,
  filterNeedsString,
  numberValueLabelKey,
  stringValueLabelKey,
  type TScenarioListFilterDataType,
} from '../shared/scenario-filter.helpers';

@Component({
  selector: 'constructor-scenario-filters-list',
  templateUrl: './scenario-filters-list.component.html',
  styleUrls: ['../shared/scenario-form.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PaperTextfield,
    PaperInput,
    PaperLabel,
    PaperSelectList,
    PaperButton,
    PaperText,
  ],
})
export class ScenarioFiltersListComponent extends LanguageProvider {
  private readonly fb = inject(FormBuilder);

  @Input({ required: true }) filters!: FormArray<FormGroup>;
  @Input({ required: true }) dataType!: TScenarioListFilterDataType;
  @Output() readonly changed = new EventEmitter<void>();

  protected kindVariants(): number[] {
    return filterKindsForDataType(this.dataType);
  }

  protected resolveKindLabel = (value: number | null): string => {
    if (value == null) return '';
    return this.labelOf(filterKindLabelKey(this.dataType, value));
  };

  protected needsNumber(kind: number): boolean {
    return filterNeedsNumber(this.dataType, kind);
  }

  protected needsString(kind: number): boolean {
    return filterNeedsString(this.dataType, kind);
  }

  protected needsIndex(kind: number): boolean {
    return filterNeedsIndex(this.dataType, kind);
  }

  protected needsArrayNumbers(kind: number): boolean {
    return filterNeedsArrayNumbers(this.dataType, kind);
  }

  protected needsArrayStrings(kind: number): boolean {
    return filterNeedsArrayStrings(this.dataType, kind);
  }

  protected numberLabel(kind: number): string {
    return this.labelOf(numberValueLabelKey(this.dataType, kind));
  }

  protected stringLabel(kind: number): string {
    return this.labelOf(stringValueLabelKey(this.dataType, kind));
  }

  protected arrayNumbersOf(filterIndex: number): FormArray {
    return this.filters.at(filterIndex).get('arrayNumbers') as FormArray;
  }

  protected arrayStringsOf(filterIndex: number): FormArray {
    return this.filters.at(filterIndex).get('arrayStrings') as FormArray;
  }

  protected addFilter(): void {
    this.filters.push(createScalarFilterGroup(this.fb, this.dataType));
    this.emitChanged();
  }

  protected removeFilter(index: number): void {
    this.filters.removeAt(index);
    this.emitChanged();
  }

  protected addArrayNumber(filterIndex: number): void {
    this.arrayNumbersOf(filterIndex).push(this.fb.nonNullable.control(0));
    this.emitChanged();
  }

  protected removeArrayNumber(filterIndex: number, valueIndex: number): void {
    this.arrayNumbersOf(filterIndex).removeAt(valueIndex);
    this.emitChanged();
  }

  protected addArrayString(filterIndex: number): void {
    this.arrayStringsOf(filterIndex).push(this.fb.nonNullable.control(''));
    this.emitChanged();
  }

  protected removeArrayString(filterIndex: number, valueIndex: number): void {
    this.arrayStringsOf(filterIndex).removeAt(valueIndex);
    this.emitChanged();
  }

  protected emitChanged(): void {
    this.changed.emit();
  }

  protected labelOf(key: string): string {
    return (this.labels() as Record<string, string>)[key] ?? key;
  }
}
