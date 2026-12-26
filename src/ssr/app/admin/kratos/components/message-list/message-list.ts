import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlBadge } from '@litline/design/badge';
import { LlButton } from '@litline/design/button';
import { LlButtonToggle, LlButtonToggleGroup } from '@litline/design/button-toggle';
import { LlColor } from '@litline/design/core';

import { MessagesQuery, MessageStatus } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';

@Component({
    selector: 'app-message-list',
    imports: [Loading, LlBadge, LlButton, LlButtonToggle, LlButtonToggleGroup, DatePipe, Pager, TranslocoPipe],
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

    protected readonly tones: Record<MessageStatus, LlColor> = {
        queued: 'neutral',
        processing: 'neutral',
        sent: 'success',
        abandoned: 'error',
    };
}
