import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84ButtonToggle, S84ButtonToggleGroup } from '@xutyxd/shell-84/button-toggle';
import { S84_CARD } from '@xutyxd/shell-84/card';
import { S84Checkbox } from '@xutyxd/shell-84/checkbox';
import { S84Option } from '@xutyxd/shell-84/core';
import { S84Dialog } from '@xutyxd/shell-84/dialog';
import { S84FormField, S84Hint, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84Input } from '@xutyxd/shell-84/input';
import { S84Select } from '@xutyxd/shell-84/select';
import { S84SlideToggle } from '@xutyxd/shell-84/slide-toggle';
import { S84Tab, S84TabGroup } from '@xutyxd/shell-84/tabs';

import { CommonTokens } from '@common/common.tokens';
import { ListInput } from '@common/components/list-input/list-input';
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
        S84Button,
        ...S84_CARD,
        S84Checkbox,
        S84FormField,
        S84Hint,
        S84Icon,
        S84Input,
        S84Label,
        S84Option,
        S84ButtonToggle,
        S84ButtonToggleGroup,
        S84Select,
        S84SlideToggle,
        S84Tab,
        S84TabGroup,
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
    private readonly dialog = inject(S84Dialog);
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
