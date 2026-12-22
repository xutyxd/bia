import { Component, input } from '@angular/core';

import { S84Led } from '@xutyxd/shell-84/badge';
import { S84_CARD } from '@xutyxd/shell-84/card';
import { S84Color } from '@xutyxd/shell-84/core';

/**
 * Focused card of the auth screens: silkscreen strip with a led, heading, the content and a strip of links.
 *
 *   <app-deck code="AUTH-DECK // FLOW 8F2A" aside="14:52" heading="Sign in">…<a deckActions>…</a></app-deck>
 */
@Component({
    selector: 'app-deck',
    imports: [...S84_CARD, S84Led],
    template: `
        <s84-card class="bia-deck">
            <s84-card-header>
                <s84-led [color]="led()" />
                <span>{{ code() }}</span>
                <span class="bia-spacer"></span>
                @if (aside(); as aside) {
                    <span class="s84-tabular" [attr.aria-label]="asideLabel()">{{ aside }}</span>
                }
            </s84-card-header>
            <s84-card-content>
                <ng-content select="[deckLead]" />
                <div class="deck__heading">
                    <h1 class="s84-headline-lg bia-title">{{ heading() }}</h1>
                    @if (text(); as text) {
                        <p class="s84-body-md bia-muted">{{ text }}</p>
                    }
                </div>
                <ng-content />
            </s84-card-content>
            @if (actions()) {
                <s84-card-actions align="start"><ng-content select="[deckActions]" /></s84-card-actions>
            }
        </s84-card>
    `,
    styles: `
        :host {
            display: contents;
        }

        .deck__heading {
            display: grid;
            gap: var(--s84-space-xs);
        }
    `,
})
export class Deck {
    /** Silkscreen label of the strip */
    public readonly code = input.required<string>();
    public readonly heading = input.required<string>();
    public readonly text = input<string>();
    /** Right side of the strip: time left, step... */
    public readonly aside = input<string>();
    /** What the aside means, for screen readers */
    public readonly asideLabel = input<string>();
    public readonly led = input<S84Color | 'off'>('primary');
    /** Bottom strip with links (`deckActions`) */
    public readonly actions = input(true);
}
