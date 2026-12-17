import { Directive, ElementRef, input, OnDestroy, Renderer2 } from "@angular/core";


@Directive({
    selector: "[paperFadeOut]"
})
export class PaperFadeOutDirective implements OnDestroy {
    fadeOutClass = input<string>("fade-out")

    constructor(protected readonly elementRef: ElementRef, protected readonly renderer: Renderer2,) {}

    ngOnDestroy(): void {
        this.renderer.addClass(this.elementRef.nativeElement, this.fadeOutClass());
    }
}