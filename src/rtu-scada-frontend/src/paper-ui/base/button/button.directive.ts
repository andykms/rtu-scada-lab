import { Directive, input, OnChanges, OnInit } from "@angular/core"
import {BaseComponent} from "../../base.directive"

export type PaperButtonVariant = 'primary' | 'secondary';

@Directive({
    selector: "[paperButton]",
})
export class PaperButton extends BaseComponent implements OnInit, OnChanges {

  readonly disabled = input(false);

  readonly variant = input<PaperButtonVariant>('primary');

  private appliedVariant: PaperButtonVariant | null = null;

  ngOnInit() {
    this.renderer.addClass(this.elementRef.nativeElement, 'paper-button');
    this.renderer.addClass(this.elementRef.nativeElement, `paper-button_${this.size()}`);
    this.applyVariant();
  }

  ngOnChanges() {
    this.renderer.setProperty(this.elementRef.nativeElement, 'disabled', this.disabled());
    this.applyVariant();
  }

  private applyVariant(): void {
    const next = this.variant();
    if (this.appliedVariant === next) {
      return;
    }
    if (this.appliedVariant) {
      this.renderer.removeClass(
        this.elementRef.nativeElement,
        `paper-button_${this.appliedVariant}`,
      );
    }
    this.renderer.addClass(
      this.elementRef.nativeElement,
      `paper-button_${next}`,
    );
    this.appliedVariant = next;
  }
}
