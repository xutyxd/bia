import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { identityName } from '@common/functions/identity-name.function';

import { IdentityNamesService } from '../../services/identity-names.service';

/** An id of Hydra or Keto as the identity it is, with a link to it. Any other id is shown as it is */
@Component({
    selector: 'app-identity-ref',
    imports: [RouterLink],
    templateUrl: './identity-ref.html',
    styleUrl: './identity-ref.scss',
})
export class IdentityRef {
    private readonly identityNamesService = inject(IdentityNamesService);

    public readonly id = input.required<string>();

    protected readonly identity = computed(() => this.identityNamesService.get(this.id())());
    protected readonly name = computed(() => {
        const identity = this.identity();

        return identity ? identityName(identity) : undefined;
    });
}
