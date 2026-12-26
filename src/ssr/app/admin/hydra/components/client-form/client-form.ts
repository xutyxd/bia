import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlButtonToggle, LlButtonToggleGroup } from '@litline/design/button-toggle';
import { LlCheckbox } from '@litline/design/checkbox';
import { LlOption } from '@litline/design/core';
import { LlDialog } from '@litline/design/dialog';
import { LlFormField, LlHint, LlLabel } from '@litline/design/form-field';
import { LlIcon } from '@litline/design/icon';
import { LlInput } from '@litline/design/input';
import { LlSelect } from '@litline/design/select';
import { LlSlideToggle } from '@litline/design/slide-toggle';
import { LlTab, LlTabGroup } from '@litline/design/tabs';

import { CommonTokens } from '@common/common.tokens';
import { ListInput } from '@common/components/list-input/list-input';
import { Loading } from '@common/components/loading/loading';
import { TagInput } from '@common/components/tag-input/tag-input';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { AUTH_METHODS, GRANT_TYPES, RESPONSE_TYPES, USUAL_SCOPES } from '../../consts/oauth2-options.const';
import { newClientDraft, toClientDraft, toClientInput } from '../../functions/client-draft.function';
import { IClientSecret } from '../../interfaces/client-secret.interface';

import { ClientSecretDialog } from '../client-secret-dialog/client-secret-dialog';

import { MeService } from '../../../services/me.service';

/** Creates a client (without id) or edits one: everything Hydra lets configure, in tabs */
@Component({
    selector: 'app-client-form',
    imports: [
        Loading,
        LlButton,
        LlCheckbox,
        LlFormField,
        LlHint,
        LlIcon,
        LlInput,
        LlLabel,
        LlOption,
        LlButtonToggle,
        LlButtonToggleGroup,
        LlSelect,
        LlSlideToggle,
        LlTab,
        LlTabGroup,
        DatePipe,
        FormsModule,
        ListInput,
        RouterLink,
        TagInput,
        TranslocoPipe,
    ],
    templateUrl: './client-form.html',
    styleUrl: './client-form.scss',
})
export class ClientForm {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly dialog = inject(LlDialog);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly router = inject(Router);
    private readonly transloco = inject(TranslocoService);
    private readonly meService = inject(MeService);

    protected readonly readonly = computed(() => !this.meService.can('clients:manage'));

    /** Route param, missing when the client is new */
    public readonly clientId = input<string>();

    protected readonly clientResource = resource({
        params: () => this.clientId(),
        loader: ({ params }) => this.authApi.admin.hydra.clients.get(params),
    });
    protected readonly client = computed(() =>
        this.clientResource.hasValue() ? this.clientResource.value() : undefined,
    );
    protected readonly isNew = computed(() => !this.clientId());
    protected readonly draft = linkedSignal(() => {
        const client = this.client();

        return client ? toClientDraft(client) : newClientDraft();
    });

    protected readonly grantTypes = GRANT_TYPES;
    protected readonly responseTypes = RESPONSE_TYPES;
    protected readonly authMethods = AUTH_METHODS;
    protected readonly usualScopes = [...USUAL_SCOPES];

    protected readonly busy = signal(false);
    protected readonly saved = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected toggle(list: string[], value: string, checked: boolean) {
        const index = list.indexOf(value);

        if (checked && index < 0) {
            list.push(value);
        } else if (!checked && index >= 0) {
            list.splice(index, 1);
        }
    }

    /** Runs an action showing its error, only one at a time */
    private async run(action: () => Promise<unknown>) {
        if (this.busy()) {
            return;
        }

        this.busy.set(true);
        this.saved.set(false);
        this.error.set(undefined);

        try {
            await action();
        } catch (error) {
            this.error.set(
                error instanceof SyntaxError
                    ? this.transloco.translate('admin.hydra.client.invalid_json')
                    : this.errorTextService.get(error),
            );
        } finally {
            this.busy.set(false);
        }
    }

    private showSecret(secret: IClientSecret) {
        this.dialog.open(ClientSecretDialog, { data: secret, disableClose: true });
    }

    protected async save(event: Event) {
        event.preventDefault();

        await this.run(async () => {
            const body = toClientInput(this.draft());
            const clientId = this.clientId();

            if (!clientId) {
                const { client, clientSecret } = await this.authApi.admin.hydra.clients.create(body);

                if (clientSecret) {
                    this.showSecret({ clientId: client.clientId, clientSecret });
                }

                await this.router.navigate(['/admin/hydra/clients', client.clientId]);

                return;
            }

            this.clientResource.set(await this.authApi.admin.hydra.clients.update(clientId, body));
            this.saved.set(true);
        });
    }

    protected async rotateSecret() {
        const clientId = this.clientId() as string;
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.client.rotate'),
            message: this.transloco.translate('admin.hydra.client.rotate_confirm'),
            confirm: this.transloco.translate('admin.hydra.client.rotate'),
        });

        if (confirmed) {
            await this.run(async () => {
                const { clientSecret } = await this.authApi.admin.hydra.clients.rotateSecret(clientId);
                this.showSecret({ clientId, clientSecret });
            });
        }
    }

    protected async revokeTokens() {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.client.revoke_tokens'),
            message: this.transloco.translate('admin.hydra.client.revoke_tokens_confirm'),
            confirm: this.transloco.translate('admin.hydra.client.revoke_tokens'),
        });

        if (confirmed) {
            await this.run(async () => {
                await this.authApi.admin.hydra.clients.revokeTokens(this.clientId() as string);
                this.saved.set(true);
            });
        }
    }

    protected async delete() {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.client.delete'),
            message: this.transloco.translate('admin.hydra.client.delete_confirm', {
                name: this.client()?.clientName || this.clientId(),
            }),
            confirm: this.transloco.translate('admin.hydra.client.delete'),
        });

        if (confirmed) {
            await this.run(async () => {
                await this.authApi.admin.hydra.clients.delete(this.clientId() as string);
                await this.router.navigate(['/admin/hydra/clients']);
            });
        }
    }
}
