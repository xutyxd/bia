import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlDialog } from '@litline/design/dialog';
import { LlIcon } from '@litline/design/icon';
import { LlSlideToggle } from '@litline/design/slide-toggle';
import { LlTab, LlTabContent, LlTabGroup } from '@litline/design/tabs';
import { LL_VIEWER } from '@litline/design/viewer';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';
import { identityName } from '@common/functions/identity-name.function';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { SubjectConsents } from '../../../hydra/components/subject-consents/subject-consents';
import { SubjectTuples } from '../../../keto/components/subject-tuples/subject-tuples';

import { identityFields } from '../../functions/identity-fields.function';
import { createIdentityForm, identityTraits } from '../../functions/identity-form.function';
import { MeService } from '../../../services/me.service';

import { IdentityFields } from '../identity-fields/identity-fields';
import { RecoveryCodeDialog } from '../recovery-code-dialog/recovery-code-dialog';
import { SessionTable } from '../session-table/session-table';

@Component({
    selector: 'app-identity-detail',
    imports: [
        ...LL_VIEWER,
        DatePipe,
        Loading,
        LlButton,
        LlIcon,
        LlSlideToggle,
        LlTab,
        LlTabContent,
        LlTabGroup,
        IdentityFields,
        Pager,
        RouterLink,
        SessionTable,
        SubjectConsents,
        SubjectTuples,
        TranslocoPipe,
    ],
    templateUrl: './identity-detail.html',
    styleUrl: './identity-detail.scss',
})
export class IdentityDetail {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly dialog = inject(LlDialog);
    private readonly meService = inject(MeService);
    private readonly router = inject(Router);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly transloco = inject(TranslocoService);

    protected readonly admin = computed(() => this.meService.admin());
    protected readonly canManage = computed(() => this.meService.can('identities:manage'));
    protected readonly canViewSessions = computed(() => this.meService.can('sessions:view'));
    protected readonly canManageSessions = computed(() => this.meService.can('sessions:manage'));
    protected readonly canViewConsents = computed(() => this.meService.can('consents:view'));
    protected readonly canViewTuples = computed(() => this.meService.can('tuples:view'));

    /** Route param */
    public readonly identityId = input.required<string>();

    protected readonly identityResource = resource({
        params: () => this.identityId(),
        loader: ({ params }) => this.authApi.admin.kratos.identities.get(params),
    });
    protected readonly schemasResource = resource({ loader: () => this.authApi.admin.kratos.schemas.list() });

    protected readonly sessionsPageToken = signal<string | undefined>(undefined);
    protected readonly sessionsResource = resource({
        params: () =>
            this.canViewSessions() ? { id: this.identityId(), pageToken: this.sessionsPageToken() } : undefined,
        loader: ({ params: { id, pageToken } }) => this.authApi.admin.kratos.identities.sessions(id, { pageToken }),
    });

    protected readonly identity = computed(() =>
        this.identityResource.hasValue() ? this.identityResource.value() : undefined,
    );
    protected readonly sessions = computed(() =>
        this.sessionsResource.hasValue() ? this.sessionsResource.value() : undefined,
    );
    protected readonly loadError = computed(() => this.identityResource.error() ?? this.schemasResource.error());

    protected readonly name = computed(() => {
        const identity = this.identity();

        return identity ? identityName(identity) : '';
    });
    protected readonly isMe = computed(() => this.meService.me()?.id === this.identityId());

    protected readonly fields = computed(() => {
        const schemas = this.schemasResource.hasValue() ? this.schemasResource.value() : [];
        const schema = schemas.find(({ id }) => id === this.identity()?.schemaId);

        return schema ? identityFields(schema) : [];
    });
    protected readonly form = computed(() => {
        const form = createIdentityForm(this.fields(), this.identity()?.traits);

        if (!this.canManage()) {
            form.disable();
        }

        return form;
    });
    protected readonly active = linkedSignal(() => this.identity()?.state === 'active');

    protected readonly busy = signal(false);
    protected readonly saved = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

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
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.busy.set(false);
        }
    }

    protected async save(event: Event) {
        event.preventDefault();

        const form = this.form();
        form.markAllAsTouched();

        if (form.invalid) {
            return;
        }

        await this.run(async () => {
            const identity = await this.authApi.admin.kratos.identities.update(this.identityId(), {
                traits: identityTraits(form, this.identity()?.traits),
                state: this.active() ? 'active' : 'inactive',
            });
            this.identityResource.set(identity);
            // A deactivated identity loses its sessions
            this.sessionsResource.reload();
            this.saved.set(true);
        });
    }

    protected async recover() {
        await this.run(async () => {
            const data = await this.authApi.admin.kratos.identities.createRecoveryCode(this.identityId());
            this.dialog.open(RecoveryCodeDialog, { data });
        });
    }

    protected async revokeSessions() {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.identity.revoke_all'),
            message: this.transloco.translate('admin.identity.revoke_all_confirm', { name: this.name() }),
            confirm: this.transloco.translate('admin.identity.revoke_all'),
        });

        if (confirmed) {
            await this.run(async () => {
                await this.authApi.admin.kratos.identities.revokeSessions(this.identityId());
                this.sessionsPageToken.set(undefined);
                this.sessionsResource.reload();
            });
        }
    }

    protected async delete() {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.identity.danger'),
            message: this.transloco.translate('admin.identity.delete_confirm', { name: this.name() }),
            confirm: this.transloco.translate('admin.identity.delete'),
        });

        if (confirmed) {
            await this.run(async () => {
                await this.authApi.admin.kratos.identities.delete(this.identityId());
                await this.router.navigate(['/admin/kratos/identities']);
            });
        }
    }
}
