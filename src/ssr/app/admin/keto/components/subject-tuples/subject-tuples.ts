import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlDialog } from '@litline/design/dialog';
import { LlIcon } from '@litline/design/icon';

import { RelationTuple } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { tupleText } from '../../functions/tuple-text.function';

import { TupleDialog } from '../tuple-dialog/tuple-dialog';

import { MeService } from '../../../services/me.service';

/** Tuples whose subject is an identity: what it was given directly, not through its groups or roles */
@Component({
    selector: 'app-subject-tuples',
    imports: [Loading, LlButton, LlIcon, Pager, RouterLink, TranslocoPipe],
    templateUrl: './subject-tuples.html',
})
export class SubjectTuples {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly dialog = inject(LlDialog);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly meService = inject(MeService);
    private readonly transloco = inject(TranslocoService);

    protected readonly admin = computed(() => this.meService.admin());

    public readonly subjectId = input.required<string>();

    protected readonly pageToken = linkedSignal<string, string | undefined>({
        source: this.subjectId,
        computation: () => undefined,
    });
    protected readonly tuples = resource({
        params: () => ({ subjectId: this.subjectId(), pageToken: this.pageToken() }),
        loader: ({ params }) => this.authApi.admin.keto.relationTuples.list(params),
    });
    protected readonly page = computed(() => (this.tuples.hasValue() ? this.tuples.value() : undefined));

    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected create() {
        this.dialog
            .open<RelationTuple>(TupleDialog, { data: { subjectId: this.subjectId() }, width: '720px' })
            .closed.subscribe((tuple) => tuple && this.tuples.reload());
    }

    protected async revoke(tuple: RelationTuple) {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.keto.tuples.revoke'),
            message: this.transloco.translate('admin.keto.tuples.delete_confirm', { tuple: tupleText(tuple) }),
            confirm: this.transloco.translate('admin.keto.tuples.revoke'),
        });

        if (confirmed) {
            this.busy.set(true);
            this.error.set(undefined);

            try {
                await this.authApi.admin.keto.relationTuples.delete(tuple);
                this.tuples.reload();
            } catch (error) {
                this.error.set(this.errorTextService.get(error));
            } finally {
                this.busy.set(false);
            }
        }
    }
}
