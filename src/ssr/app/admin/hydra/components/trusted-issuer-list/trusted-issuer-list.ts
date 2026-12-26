import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlBadge } from '@litline/design/badge';
import { LlButton } from '@litline/design/button';
import { LlDialog } from '@litline/design/dialog';
import { LlFormField, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';
import { LlTag } from '@litline/design/tag';

import { TrustedJwtIssuer } from '@package';

import { IdentityRef } from '@admin/components/identity-ref/identity-ref';
import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { TrustedIssuerDialog } from '../trusted-issuer-dialog/trusted-issuer-dialog';

import { MeService } from '../../../services/me.service';

/** Issuers whose JWTs Hydra exchanges for its own tokens (RFC 7523) */
@Component({
    selector: 'app-trusted-issuer-list',
    imports: [
        LlTag,
        Loading,
        LlBadge,
        LlButton,
        LlFormField,
        LlInput,
        LlLabel,
        DatePipe,
        FormsModule,
        IdentityRef,
        Pager,
        TranslocoPipe,
    ],
    templateUrl: './trusted-issuer-list.html',
})
export class TrustedIssuerList {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly dialog = inject(LlDialog);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly transloco = inject(TranslocoService);
    private readonly meService = inject(MeService);

    protected readonly canManage = computed(() => this.meService.can('trusted-issuers:manage'));

    protected issuerDraft = '';
    protected readonly issuer = signal('');
    protected readonly pageToken = linkedSignal<string, string | undefined>({
        source: this.issuer,
        computation: () => undefined,
    });
    protected readonly issuers = resource({
        params: () => ({ issuer: this.issuer() || undefined, pageToken: this.pageToken() }),
        loader: ({ params }) => this.authApi.admin.hydra.trustedIssuers.list(params),
    });
    protected readonly page = computed(() => (this.issuers.hasValue() ? this.issuers.value() : undefined));

    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected filter(event: Event) {
        event.preventDefault();
        this.issuer.set(this.issuerDraft.trim());
    }

    protected create() {
        this.dialog
            .open<TrustedJwtIssuer>(TrustedIssuerDialog, { width: '720px' })
            .closed.subscribe((issuer) => issuer && this.issuers.reload());
    }

    protected async delete({ id, issuer }: TrustedJwtIssuer) {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.trust.delete'),
            message: this.transloco.translate('admin.hydra.trust.delete_confirm', { issuer }),
            confirm: this.transloco.translate('admin.hydra.trust.delete'),
        });

        if (confirmed) {
            this.busy.set(true);
            this.error.set(undefined);

            try {
                await this.authApi.admin.hydra.trustedIssuers.delete(id);
                this.issuers.reload();
            } catch (error) {
                this.error.set(this.errorTextService.get(error));
            } finally {
                this.busy.set(false);
            }
        }
    }
}
