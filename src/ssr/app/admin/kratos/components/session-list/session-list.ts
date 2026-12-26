import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlButtonToggle, LlButtonToggleGroup } from '@litline/design/button-toggle';

import { SessionsQuery } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';

import { SessionTable } from '../session-table/session-table';

@Component({
    selector: 'app-session-list',
    imports: [Loading, LlButton, LlButtonToggle, LlButtonToggleGroup, Pager, SessionTable, TranslocoPipe],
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
