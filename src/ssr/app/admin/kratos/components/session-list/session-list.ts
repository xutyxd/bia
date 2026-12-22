import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84ButtonToggle, S84ButtonToggleGroup } from '@xutyxd/shell-84/button-toggle';
import { S84_CARD } from '@xutyxd/shell-84/card';

import { SessionsQuery } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Pager } from '@common/components/pager/pager';

import { SessionTable } from '../session-table/session-table';

@Component({
    selector: 'app-session-list',
    imports: [S84Button, ...S84_CARD, S84ButtonToggle, S84ButtonToggleGroup, Pager, SessionTable, TranslocoPipe],
    templateUrl: './session-list.html',
    styleUrl: './session-list.scss',
})
export class SessionList {
    private readonly authApi = inject(CommonTokens.AUTH_API);

    protected readonly filter = signal<unknown>('active');
    /** Back to the first page when the filter changes */
    protected readonly pageToken = linkedSignal<unknown, string | undefined>({
        source: this.filter,
        computation: () => undefined,
    });

    protected readonly sessions = resource({
        params: (): SessionsQuery => ({
            active: this.filter() === 'active' ? 'true' : undefined,
            pageToken: this.pageToken(),
        }),
        loader: ({ params }) => this.authApi.admin.kratos.sessions.list(params),
    });

    protected readonly page = computed(() => (this.sessions.hasValue() ? this.sessions.value() : undefined));
}
