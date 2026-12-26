import { Component, computed, DestroyRef, inject, input, numberAttribute, signal } from '@angular/core';

import { LlLogo } from '@litline/design/logo';

/** What a look at the logo lasts, in ms: the time for its light to leave and come back */
const WAVE = 700;

/** Logo of Bia. With the mouse over it, or while `busy`, its light goes back to Litline and draws it again */
@Component({
    selector: 'app-living-logo',
    imports: [LlLogo],
    template: `<ll-logo app="bia" [size]="size()" [loading]="loading()" [duration]="1400" aria-label="" />`,
    styles: `
        :host {
            display: inline-flex;
        }
    `,
    host: { '(pointerenter)': 'wave($event)' },
})
export class LivingLogo {
    public readonly size = input(30, { transform: numberAttribute });
    public readonly busy = input(false);

    private readonly waving = signal(false);
    private timer?: ReturnType<typeof setTimeout>;

    protected readonly loading = computed(() => this.busy() || this.waving());

    constructor() {
        inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    }

    protected wave({ pointerType }: PointerEvent) {
        // A finger does not look: it presses
        if (pointerType !== 'mouse') {
            return;
        }

        clearTimeout(this.timer);
        this.waving.set(true);
        this.timer = setTimeout(() => this.waving.set(false), WAVE);
    }
}
