import { Component, computed, effect, inject, input } from '@angular/core';

import { LlSpark } from '@litline/design/badge';
import { LlColor } from '@litline/design/core';

import { GateService } from '../../services/gate.service';

/**
 * What the screens without a session say, next to the logo: a heading, the content and some links.
 *
 *   <app-gate heading="Sign in">…<a gateLinks>…</a></app-gate>
 *   <app-gate code="403" tone="error" heading="You have no access">…</app-gate>
 */
@Component({
    selector: 'app-gate',
    imports: [LlSpark],
    template: `
        <ng-content select="[gateLead]" />
        @if (code(); as code) {
            <p class="gate__code ll-code-sm"><ll-spark [color]="spark()" /> {{ code }}</p>
        }
        <div class="gate__heading">
            <h1 class="ll-headline-lg">{{ heading() }}</h1>
            @if (text(); as text) {
                <p class="ll-body-md bia-muted">{{ text }}</p>
            }
        </div>
        <ng-content />
        @if (links()) {
            <div class="gate__links"><ng-content select="[gateLinks]" /></div>
        }
    `,
    styleUrl: './gate.scss',
    host: { class: 'bia-enter' },
})
export class Gate {
    private readonly gate = inject(GateService);

    public readonly heading = input.required<string>();
    public readonly text = input<string>();
    /** Code of what happened (`403`) or id of who asks, to quote it when reporting a problem */
    public readonly code = input<string>();
    /** State of the whole screen: the logo takes it too */
    public readonly tone = input<LlColor | null>(null);
    /** Row with links (`gateLinks`) */
    public readonly links = input(true);

    protected readonly spark = computed(() => this.tone() ?? 'app');

    constructor() {
        effect(() => this.gate.tone.set(this.tone()));
    }
}
