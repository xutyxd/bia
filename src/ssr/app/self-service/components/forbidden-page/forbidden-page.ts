import { Component } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';

import { Deck } from '@common/components/deck/deck';

/** An account without the permission to administrate tried to open /admin */
@Component({
    selector: 'app-forbidden-page',
    imports: [Deck, S84Button, TranslocoPipe],
    template: `
        <app-deck
            code="ERR-403 // ACCESS DENIED"
            led="error"
            [heading]="'flow.forbidden.title' | transloco"
            [text]="'flow.forbidden.description' | transloco"
        >
            <a s84-button="filled" size="lg" block href="/settings">{{ 'flow.forbidden.account' | transloco }}</a>
            <ng-container deckActions>
                <a s84-button="text" href="/logout">{{ 'flow.links.logout' | transloco }}</a>
            </ng-container>
        </app-deck>
    `,
})
export class ForbiddenPage {}
