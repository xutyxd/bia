import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlTag } from '@litline/design/tag';

import { ConsentSession } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { MeService } from '../../../services/me.service';

/** Applications a user gave access to through Hydra, and the way to take it back */
@Component({
    selector: 'app-subject-consents',
    imports: [LlTag, Loading, LlButton, DatePipe, Pager, RouterLink, TranslocoPipe],
    templateUrl: './subject-consents.html',
    styleUrl: './subject-consents.scss',
})
export class SubjectConsents {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly transloco = inject(TranslocoService);
    private readonly meService = inject(MeService);

    protected readonly canManage = computed(() => this.meService.can('consents:manage'));
    protected readonly canViewClients = computed(() => this.meService.can('clients:view'));

    /** Id of the identity */
    public readonly subject = input.required<string>();

    protected readonly pageToken = linkedSignal<string, string | undefined>({
        source: this.subject,
        computation: () => undefined,
    });
    protected readonly consents = resource({
        params: () => ({ subject: this.subject(), pageToken: this.pageToken() }),
        loader: ({ params: { subject, pageToken } }) =>
            this.authApi.admin.hydra.subjects.consents(subject, { pageToken }),
    });
    protected readonly page = computed(() => (this.consents.hasValue() ? this.consents.value() : undefined));

    protected readonly busy = signal(false);
    protected readonly done = signal<string | undefined>(undefined);
    protected readonly error = signal<string | undefined>(undefined);

    private async run(action: () => Promise<unknown>, done: string) {
        this.busy.set(true);
        this.done.set(undefined);
        this.error.set(undefined);

        try {
            await action();
            this.done.set(this.transloco.translate(done));
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.busy.set(false);
        }
    }

    protected async revoke({ clientId, clientName }: ConsentSession) {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.consents.revoke'),
            message: this.transloco.translate('admin.hydra.consents.revoke_confirm', { name: clientName || clientId }),
            confirm: this.transloco.translate('admin.hydra.consents.revoke'),
        });

        if (confirmed) {
            await this.run(async () => {
                await this.authApi.admin.hydra.subjects.revokeConsents(this.subject(), clientId);
                this.consents.reload();
            }, 'admin.hydra.consents.revoked');
        }
    }

    protected async revokeAll() {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.consents.revoke_all'),
            message: this.transloco.translate('admin.hydra.consents.revoke_all_confirm'),
            confirm: this.transloco.translate('admin.hydra.consents.revoke_all'),
        });

        if (confirmed) {
            await this.run(async () => {
                await this.authApi.admin.hydra.subjects.revokeConsents(this.subject());
                this.pageToken.set(undefined);
                this.consents.reload();
            }, 'admin.hydra.consents.revoked');
        }
    }

    protected async revokeLogin() {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.consents.logout'),
            message: this.transloco.translate('admin.hydra.consents.logout_confirm'),
            confirm: this.transloco.translate('admin.hydra.consents.logout'),
        });

        if (confirmed) {
            await this.run(
                () => this.authApi.admin.hydra.subjects.revokeLoginSessions(this.subject()),
                'admin.hydra.consents.logged_out',
            );
        }
    }
}
