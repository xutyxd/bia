import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84ButtonToggle, S84ButtonToggleGroup } from '@xutyxd/shell-84/button-toggle';
import { S84_CARD } from '@xutyxd/shell-84/card';
import { S84Color } from '@xutyxd/shell-84/core';

import { MessagesQuery, MessageStatus } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Pager } from '@common/components/pager/pager';

@Component({
    selector: 'app-message-list',
    imports: [S84Badge, S84Button, ...S84_CARD, S84ButtonToggle, S84ButtonToggleGroup, DatePipe, Pager, TranslocoPipe],
    templateUrl: './message-list.html',
    styleUrl: './message-list.scss',
})
export class MessageList {
    private readonly authApi = inject(CommonTokens.AUTH_API);

    protected readonly filter = signal<unknown>('all');
    /** Back to the first page when the filter changes */
    protected readonly pageToken = linkedSignal<unknown, string | undefined>({
        source: this.filter,
        computation: () => undefined,
    });

    protected readonly messages = resource({
        params: (): MessagesQuery => ({
            status: this.filter() === 'all' ? undefined : (this.filter() as MessageStatus),
            pageToken: this.pageToken(),
        }),
        loader: ({ params }) => this.authApi.admin.kratos.messages.list(params),
    });

    protected readonly page = computed(() => (this.messages.hasValue() ? this.messages.value() : undefined));

    protected readonly tones: Record<MessageStatus, S84Color> = {
        queued: 'neutral',
        processing: 'neutral',
        sent: 'primary',
        abandoned: 'error',
    };
}
