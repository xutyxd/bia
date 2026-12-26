import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlFormField, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';
import { LlTag } from '@litline/design/tag';

import { BiaApiError, OAuth2ClientPage } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';

import { MeService } from '../../../services/me.service';

interface IClientFilters {
    clientId: string;
    clientName: string;
    owner: string;
}

const NO_FILTERS: IClientFilters = { clientId: '', clientName: '', owner: '' };

@Component({
    selector: 'app-client-list',
    imports: [
        LlTag,
        Loading,
        LlButton,
        LlFormField,
        LlInput,
        LlLabel,
        DatePipe,
        FormsModule,
        Pager,
        RouterLink,
        TranslocoPipe,
    ],
    templateUrl: './client-list.html',
})
export class ClientList {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly meService = inject(MeService);

    protected readonly canManage = computed(() => this.meService.can('clients:manage'));

    /** What is written, applied with the button */
    protected readonly draft: IClientFilters = { ...NO_FILTERS };
    protected readonly filters = signal<IClientFilters>(NO_FILTERS);
    protected readonly pageToken = linkedSignal<IClientFilters, string | undefined>({
        source: this.filters,
        computation: () => undefined,
    });

    protected readonly clients = resource({
        params: () => ({ ...this.filters(), pageToken: this.pageToken() }),
        loader: async ({ params: { clientId, clientName, owner, pageToken } }): Promise<OAuth2ClientPage> => {
            if (!clientId) {
                return this.authApi.admin.hydra.clients.list({
                    clientName: clientName || undefined,
                    owner: owner || undefined,
                    pageToken,
                });
            }

            // Hydra filters by name and owner, an id is looked up
            try {
                return { data: [await this.authApi.admin.hydra.clients.get(clientId)] };
            } catch (error) {
                if (error instanceof BiaApiError && error.status === 404) {
                    return { data: [] };
                }

                throw error;
            }
        },
    });

    protected readonly page = computed(() => (this.clients.hasValue() ? this.clients.value() : undefined));
    protected readonly filtered = computed(() => Object.values(this.filters()).some(Boolean));

    protected apply(event: Event) {
        event.preventDefault();
        this.filters.set({
            clientId: this.draft.clientId.trim(),
            clientName: this.draft.clientName.trim(),
            owner: this.draft.owner.trim(),
        });
    }

    protected clear() {
        Object.assign(this.draft, NO_FILTERS);
        this.filters.set(NO_FILTERS);
    }
}
