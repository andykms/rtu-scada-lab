import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import type { IInteractionBlock } from '../../../../../../../electron/types/blocks/internal-blocks/interaction/interaction.type';
import { EInteractionTypes } from '../../../../../../../electron/types/blocks/internal-blocks/interaction/interaction-types.type';
import { EInteractionEventType } from '../../../../../../../electron/types/events/frontend/internal/interaction-event.type';
import { LanguageProvider } from '../../../../../libraries/language/language.directive';
import { CompiledAppStateService } from '../../../../../libraries/compiled-app-state/compiled-app-state.service';
import { ECompiledRunState } from '../../../../../libraries/compiled-app-state/compiled-app-run-state';
import { PaperText } from '../../../../../paper-ui/base/text/text.directive';
import { PaperButton } from '../../../../../paper-ui/base/button/button.directive';
import { PaperSwitch } from '../../../../../paper-ui/base/switch/switch.component';
import { PaperInput } from '../../../../../paper-ui/base/input/input.directive';
import { PaperTextfield } from '../../../../../paper-ui/base/textfield/textfield.component';
import { PaperLabel } from '../../../../../paper-ui/base/label/label.directive';
import { PaperCoordinatePlane } from '../../../../../paper-ui/blocks/coordinate-plane/coordinate-plane.component';
import { PaperSelectList } from '../../../../../paper-ui/base/select-list/select-list.component';

@Component({
  selector: 'compiled-interaction-panel',
  templateUrl: './interaction-panel.component.html',
  styleUrls: ['./interaction-panel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    PaperText,
    PaperButton,
    PaperSwitch,
    PaperInput,
    PaperTextfield,
    PaperLabel,
    PaperCoordinatePlane,
    PaperSelectList,
  ],
})
export class CompiledInteractionPanelComponent extends LanguageProvider {
  private readonly state = inject(CompiledAppStateService);

  readonly block = input.required<IInteractionBlock>();

  readonly EInteractionTypes = EInteractionTypes;

  readonly inputText = signal('');
  readonly inputNumber = signal('');
  readonly toggleOn = signal(false);
  readonly sliderValue = signal(0);
  readonly planePoint = signal<{ x: number; y: number } | null>(null);
  /** Typed X/Y fields; send only via button (plane clicks emit immediately). */
  readonly planeInputX = signal('');
  readonly planeInputY = signal('');
  readonly validationError = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);
  readonly busy = signal(false);
  readonly groupPositionControl = new FormControl<string>('', {
    nonNullable: true,
  });

  readonly interactionType = computed(() => this.block().interactionType);

  constructor() {
    super();
    effect(() => {
      const block = this.block();
      const slider = block.sliderConfig;
      if (slider) {
        this.sliderValue.set(slider.defaultValue);
      }
      const group = block.groupSwitchConfig;
      if (group?.positions?.length) {
        this.groupPositionControl.setValue(group.positions[0], {
          emitEvent: false,
        });
      }
      this.validationError.set(null);
      this.statusMessage.set(null);
    });
  }

  readonly resolveGroupLabel = (value: string | null): string =>
    value?.trim() ? value : '';

  private ensureRunning(): boolean {
    const run = this.state.runState();
    if (
      run !== ECompiledRunState.RUNNING &&
      run !== ECompiledRunState.STARTING
    ) {
      this.validationError.set(this.labels().compileStartAppToInteract);
      return false;
    }
    return true;
  }

  private async emit(
    type: EInteractionEventType,
    value: string,
  ): Promise<void> {
    if (!this.ensureRunning()) {
      return;
    }
    this.validationError.set(null);
    this.statusMessage.set(null);
    this.busy.set(true);
    try {
      await this.state.emitInteractionEvent(this.block().blockId, type, value);
      this.statusMessage.set(this.labels().compileSent);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : this.labels().compileInvalidNumber;
      this.validationError.set(message);
    } finally {
      this.busy.set(false);
    }
  }

  onButtonClick(): void {
    void this.emit(EInteractionEventType.CLICK, 'click');
  }

  onSendText(): void {
    const config = this.block().inputTextConfig;
    const value = String(this.inputText() ?? '');
    const error = this.validateString(value, config?.validation ?? null);
    if (error) {
      this.validationError.set(error);
      return;
    }
    void this.emit(EInteractionEventType.INPUT_STRING, value);
  }

  onSendNumber(): void {
    const config = this.block().inputNumberConfig;
    const raw = String(this.inputNumber() ?? '').trim();
    const parsed = Number(raw);
    if (raw === '' || !Number.isFinite(parsed)) {
      this.validationError.set(this.labels().compileInvalidNumber);
      return;
    }
    const validation = config?.validation;
    if (validation?.min != null && parsed < validation.min) {
      this.validationError.set(
        `${this.labels().compileNumberBelowMin} (${validation.min})`,
      );
      return;
    }
    if (validation?.max != null && parsed > validation.max) {
      this.validationError.set(
        `${this.labels().compileNumberAboveMax} (${validation.max})`,
      );
      return;
    }
    void this.emit(EInteractionEventType.INPUT_NUMBER, String(parsed));
  }

  onNumberModelChange(value: string | number | null): void {
    this.inputNumber.set(value == null ? '' : String(value));
    this.validationError.set(null);
    this.statusMessage.set(null);
  }

  onToggle(value: boolean): void {
    this.toggleOn.set(value);
    void this.emit(EInteractionEventType.TOGGLE, value ? 'true' : 'false');
  }

  onGroupSend(): void {
    const value = this.groupPositionControl.value;
    const positions = this.block().groupSwitchConfig?.positions ?? [];
    if (!positions.includes(value)) {
      this.validationError.set(this.labels().compileInteractionNotConfigured);
      return;
    }
    void this.emit(EInteractionEventType.TOGGLE, value);
  }

  onPlane(pos: { x: number; y: number }): void {
    this.planePoint.set(pos);
    this.planeInputX.set(String(pos.x));
    this.planeInputY.set(String(pos.y));
    this.validationError.set(null);
    // Plane interaction sends immediately — no Send button required.
    void this.emit(EInteractionEventType.POSITION_CHANGED, `${pos.x};${pos.y}`);
  }

  onPlaneInputX(value: string | number | null): void {
    this.planeInputX.set(value == null ? '' : String(value));
    this.syncPlanePointFromInputs();
  }

  onPlaneInputY(value: string | number | null): void {
    this.planeInputY.set(value == null ? '' : String(value));
    this.syncPlanePointFromInputs();
  }

  onPlaneSend(): void {
    const plane = this.block().coordinatePlaneConfig;
    if (!plane) {
      return;
    }
    const xRaw = this.planeInputX().trim();
    const yRaw = this.planeInputY().trim();
    const x = Number(xRaw);
    const y = Number(yRaw);
    if (xRaw === '' || yRaw === '' || !Number.isFinite(x) || !Number.isFinite(y)) {
      this.validationError.set(this.labels().compileInvalidNumber);
      return;
    }
    if (x < plane.xMin || x > plane.xMax || y < plane.yMin || y > plane.yMax) {
      this.validationError.set(
        `${this.labels().compileNumberBelowMin}/${this.labels().compileNumberAboveMax}`,
      );
      return;
    }
    this.planePoint.set({ x, y });
    void this.emit(EInteractionEventType.POSITION_CHANGED, `${x};${y}`);
  }

  /** Update marker from typed fields without emitting (Send is required). */
  private syncPlanePointFromInputs(): void {
    const x = Number(this.planeInputX().trim());
    const y = Number(this.planeInputY().trim());
    this.validationError.set(null);
    this.statusMessage.set(null);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }
    this.planePoint.set({ x, y });
  }

  onSliderChange(raw: string | number): void {
    const value = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(value)) {
      return;
    }
    this.sliderValue.set(value);
  }

  onSliderSend(): void {
    const config = this.block().sliderConfig;
    const value = this.sliderValue();
    if (config && (value < config.min || value > config.max)) {
      this.validationError.set(
        `${this.labels().compileNumberBelowMin}/${this.labels().compileNumberAboveMax}`,
      );
      return;
    }
    void this.emit(EInteractionEventType.POSITION_CHANGED, String(value));
  }

  private validateString(
    value: string,
    validation: {
      minLength: number | null;
      maxLength: number | null;
      length: number | null;
      regularExpression: string | null;
    } | null,
  ): string | null {
    if (!validation) {
      return null;
    }
    const labels = this.labels();
    if (validation.minLength != null && value.length < validation.minLength) {
      return `${labels.compileStringTooShort} (${validation.minLength})`;
    }
    if (validation.maxLength != null && value.length > validation.maxLength) {
      return `${labels.compileStringTooLong} (${validation.maxLength})`;
    }
    if (validation.length != null && value.length !== validation.length) {
      return `${labels.compileStringLengthExact} (${validation.length})`;
    }
    if (validation.regularExpression) {
      try {
        if (!new RegExp(validation.regularExpression).test(value)) {
          return labels.compileStringRegexFail;
        }
      } catch {
        return labels.compileStringRegexFail;
      }
    }
    return null;
  }
}
