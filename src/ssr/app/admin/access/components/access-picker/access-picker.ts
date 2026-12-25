import { Component, computed, inject, output, resource, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslocoPipe } from '@jsverse/transloco';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

import { AccessIdentity } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { SearchField } from '@common/components/search-field/search-field';

const SEARCH_DELAY = 300;

/** Finds who to give access to. Unlike the identity picker, it does not need the permission to view identities */
@Component({
    selector: 'app-access-picker',
    imports: [SearchField, TranslocoPipe],
    templateUrl: './access-picker.html',
    styleUrl: '../../../components/identity-picker/identity-picker.scss',
})
export class AccessPicker {
    private readonly authApi = inject(CommonTokens.AUTH_API);

    public readonly picked = output<AccessIdentity>();

    protected readonly searchChanges = new Subject<string>();
    protected readonly search = signal('');
    protected readonly identities = resource({
        params: () => this.search() || undefined,
        loader: ({ params }) => this.authApi.admin.access.search(params),
    });
    protected readonly results = computed(() => (this.identities.hasValue() ? this.identities.value() : []));

    constructor() {
        this.searchChanges
            .pipe(debounceTime(SEARCH_DELAY), distinctUntilChanged(), takeUntilDestroyed())
            .subscribe((search) => this.search.set(search.trim()));
    }
}
