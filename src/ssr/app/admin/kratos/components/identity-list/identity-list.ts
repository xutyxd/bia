import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { LlBadge } from '@litline/design/badge';
import { LlButton } from '@litline/design/button';
import { LlDialog } from '@litline/design/dialog';

import { SearchField } from '@common/components/search-field/search-field';

import { IdentitiesQuery, Identity } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';
import { identityName } from '@common/functions/identity-name.function';

import { IdentityCreateDialog } from '../identity-create-dialog/identity-create-dialog';

import { MeService } from '../../../services/me.service';

const SEARCH_DELAY = 300;

@Component({
    selector: 'app-identity-list',
    imports: [Loading, LlBadge, LlButton, SearchField, DatePipe, Pager, RouterLink, TranslocoPipe],
    templateUrl: './identity-list.html',
    styleUrl: './identity-list.scss',
})
export class IdentityList {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly dialog = inject(LlDialog);
    private readonly router = inject(Router);
    private readonly meService = inject(MeService);

    protected readonly canManage = computed(() => this.meService.can('identities:manage'));

    protected readonly searchChanges = new Subject<string>();
    protected readonly search = signal('');
    /** Back to the first page when the search changes */
    protected readonly pageToken = linkedSignal<string, string | undefined>({
        source: this.search,
        computation: () => undefined,
    });

    protected readonly identities = resource({
        params: (): IdentitiesQuery => ({
            search: this.search() || undefined,
            pageToken: this.pageToken(),
        }),
        loader: ({ params }) => this.authApi.admin.kratos.identities.list(params),
    });

    protected readonly page = computed(() => (this.identities.hasValue() ? this.identities.value() : undefined));

    protected readonly name = identityName;

    constructor() {
        this.searchChanges
            .pipe(debounceTime(SEARCH_DELAY), distinctUntilChanged(), takeUntilDestroyed())
            .subscribe((search) => this.search.set(search.trim()));
    }

    protected verified({ addresses }: Identity) {
        return addresses.some(({ verified }) => verified);
    }

    protected create() {
        this.dialog.open<Identity>(IdentityCreateDialog).closed.subscribe((identity) => {
            if (identity) {
                this.router.navigate(['/admin/kratos/identities', identity.id]);
            }
        });
    }
}
