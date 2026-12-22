import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';

import { Deck } from '@common/components/deck/deck';

/** The flow expired or belongs to another browser: the only way out is to start a new one */
@Component({
    selector: 'app-flow-expired',
    imports: [Deck, S84Button, TranslocoPipe],
    template: `
        <app-deck
            code="ERR-410 // FLOW EXPIRED"
            led="tertiary"
            [heading]="'flow.expired.title' | transloco"
            [text]="'flow.expired.description' | transloco"
            [actions]="false"
        >
            <a s84-button="filled" size="lg" block [href]="'/' + type()">{{ 'flow.expired.action' | transloco }}</a>
        </app-deck>
    `,
})
export class FlowExpired {
    public readonly type = input.required<string>();
}
