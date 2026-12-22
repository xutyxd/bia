import { Component, computed, inject, output, resource, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslocoPipe } from '@jsverse/transloco';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';


import { SearchField } from '@common/components/search-field/search-field';

import { Identity } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { identityName } from '@common/functions/identity-name.function';

const SEARCH_DELAY = 300;

/** Finds an identity by its traits */
@Component({
    selector: 'app-identity-picker',
    imports: [SearchField, TranslocoPipe],
    templateUrl: './identity-picker.html',
    styleUrl: './identity-picker.scss',
})
export class IdentityPicker {
    private readonly authApi = inject(CommonTokens.AUTH_API);

    public readonly picked = output<Identity>();

    protected readonly searchChanges = new Subject<string>();
    protected readonly search = signal('');
    protected readonly identities = resource({
        params: () => this.search() || undefined,
        loader: ({ params }) => this.authApi.admin.kratos.identities.list({ search: params }),
    });
    protected readonly results = computed(() => (this.identities.hasValue() ? this.identities.value()?.data : []));

    protected readonly name = identityName;

    constructor() {
        this.searchChanges
            .pipe(debounceTime(SEARCH_DELAY), distinctUntilChanged(), takeUntilDestroyed())
            .subscribe((search) => this.search.set(search.trim()));
    }
}
