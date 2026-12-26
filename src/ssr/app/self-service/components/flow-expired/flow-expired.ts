import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';

import { Gate } from '@common/components/gate/gate';

/** The flow expired or belongs to another browser: the only way out is to start a new one */
@Component({
    selector: 'app-flow-expired',
    imports: [Gate, LlButton, TranslocoPipe],
    template: `
        <app-gate
            code="410"
            tone="warning"
            [heading]="'flow.expired.title' | transloco"
            [text]="'flow.expired.description' | transloco"
            [links]="false"
        >
            <a ll-button="filled" size="lg" block [href]="'/' + type()">{{ 'flow.expired.action' | transloco }}</a>
        </app-gate>
    `,
})
export class FlowExpired {
    public readonly type = input.required<string>();
}
