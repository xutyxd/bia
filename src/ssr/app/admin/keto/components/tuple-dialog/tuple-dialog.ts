import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { DialogRef } from '@angular/cdk/dialog';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84DialogActions, S84DialogClose, S84DialogContent, S84DialogHeader, S84DialogTitle, S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { RelationTuple } from '@package';

import { IdentityRef } from '@admin/components/identity-ref/identity-ref';
import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { newTupleDraft, toRelationTuple } from '../../functions/tuple-draft.function';
import { ITupleDraft } from '../../interfaces/tuple-draft.interface';

import { TupleFields } from '../tuple-fields/tuple-fields';

/** New tuple. With a subjectId in its data, the subject is that one */
@Component({
    selector: 'app-tuple-dialog',
    imports: [
        S84Button,
        S84DialogActions,
        S84DialogClose,
        S84DialogContent,
        S84DialogHeader, S84DialogTitle,
        FormsModule,
        IdentityRef,
        TranslocoPipe,
        TupleFields,
    ],
    templateUrl: './tuple-dialog.html',
    styleUrl: './tuple-dialog.scss',
})
export class TupleDialog {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly dialogRef = inject<DialogRef<RelationTuple>>(DialogRef);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly data = inject<Partial<ITupleDraft> | null>(S84_DIALOG_DATA, { optional: true });

    protected readonly draft = newTupleDraft(this.data ?? {});
    protected readonly fixedSubject = !!this.data?.subjectId;
    protected readonly saving = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected async save(event: Event) {
        event.preventDefault();

        if (this.saving()) {
            return;
        }

        this.saving.set(true);
        this.error.set(undefined);

        try {
            this.dialogRef.close(await this.authApi.admin.keto.relationTuples.create(toRelationTuple(this.draft)));
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.saving.set(false);
        }
    }
}
