import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';

import { Deck } from '@common/components/deck/deck';

/** A request of Hydra that can not go on. Expired or used ones (404) can only be started again from the application */
@Component({
    selector: 'app-oauth2-failure',
    imports: [Deck, S84Button, TranslocoPipe],
    templateUrl: './oauth2-failure.html',
})
export class OAuth2Failure {
    private readonly router = inject(Router);

    /** Status of the answer of the API */
    public readonly status = input.required<number>();

    protected readonly reason = computed(() => {
        switch (this.status()) {
            case 400:
            case 404:
                return 'expired';

            case 403:
                return 'forbidden';

            default:
                return 'error';
        }
    });

    /** Only errors of the moment can work by trying again */
    protected readonly retry = computed(() => (this.reason() === 'error' ? this.router.url : undefined));
}
