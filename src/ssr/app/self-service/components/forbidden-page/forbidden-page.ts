import { Component } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';

import { Gate } from '@common/components/gate/gate';

/** An account without the permission to administrate tried to open /admin */
@Component({
    selector: 'app-forbidden-page',
    imports: [Gate, LlButton, TranslocoPipe],
    template: `
        <app-gate
            code="403"
            tone="error"
            [heading]="'flow.forbidden.title' | transloco"
            [text]="'flow.forbidden.description' | transloco"
        >
            <a ll-button="filled" size="lg" block href="/settings">{{ 'flow.forbidden.account' | transloco }}</a>
            <ng-container gateLinks>
                <a ll-button="text" size="sm" href="/logout">{{ 'flow.links.logout' | transloco }}</a>
            </ng-container>
        </app-gate>
    `,
})
export class ForbiddenPage {}
