import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';

import { Session } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { identityName } from '@common/functions/identity-name.function';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { MeService } from '../../../services/me.service';

@Component({
    selector: 'app-session-table',
    imports: [S84Badge, S84Button, DatePipe, RouterLink, TranslocoPipe],
    templateUrl: './session-table.html',
})
export class SessionTable {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly transloco = inject(TranslocoService);
    private readonly meService = inject(MeService);

    protected readonly canManage = computed(() => this.meService.can('sessions:manage'));
    protected readonly canViewIdentities = computed(() => this.meService.can('identities:view'));

    public readonly sessions = input.required<Session[]>();
    /** Shows who owns each session */
    public readonly withIdentity = input(false);
    public readonly revoked = output<void>();

    protected readonly error = signal<string | undefined>(undefined);
    protected readonly name = identityName;

    protected async revoke({ id }: Session) {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.sessions.revoke'),
            message: this.transloco.translate('admin.sessions.revoke_confirm'),
            confirm: this.transloco.translate('admin.sessions.revoke'),
        });

        if (!confirmed) {
            return;
        }

        this.error.set(undefined);

        try {
            await this.authApi.admin.kratos.sessions.revoke(id);
            this.revoked.emit();
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        }
    }
}
