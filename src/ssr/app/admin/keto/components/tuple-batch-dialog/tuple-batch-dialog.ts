import { Component, computed, inject, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { DialogRef } from '@angular/cdk/dialog';

import { LlBadge } from '@litline/design/badge';
import { LlButton } from '@litline/design/button';
import { LlDialogActions, LlDialogClose, LlDialogContent, LlDialogHeader, LlDialogTitle } from '@litline/design/dialog';
import { LlFormField, LlHint, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';

import { RelationTuplePatch } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { parseTuple } from '../../functions/parse-tuple.function';
import { tupleText } from '../../functions/tuple-text.function';

interface IBatchLine {
    line: number;
    text: string;
    change?: RelationTuplePatch[number];
}

/** Several changes in one patch: Keto applies all of them or none. One tuple per line, `+` inserts and `-` deletes */
@Component({
    selector: 'app-tuple-batch-dialog',
    imports: [
        LlBadge,
        LlButton,
        LlDialogActions,
        LlDialogClose,
        LlDialogContent,
        LlDialogHeader, LlDialogTitle,
        LlFormField,
        LlHint,
        LlInput,
        LlLabel,
        TranslocoPipe,
    ],
    templateUrl: './tuple-batch-dialog.html',
    styleUrl: './tuple-batch-dialog.scss',
})
export class TupleBatchDialog {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
    private readonly errorTextService = inject(ErrorTextService);

    protected readonly text = signal('');
    protected readonly lines = computed<IBatchLine[]>(() =>
        this.text()
            .split('\n')
            .map((text, index) => ({ line: index + 1, text: text.trim() }))
            .filter(({ text }) => text && !text.startsWith('//'))
            .map((line) => {
                const action = line.text[0] === '-' ? 'delete' : 'insert';
                const tuple = parseTuple(line.text.replace(/^[+-]\s*/, ''));

                return { ...line, change: tuple && { action, tuple } };
            }),
    );
    protected readonly invalid = computed(() => this.lines().filter(({ change }) => !change));
    protected readonly tupleText = tupleText;

    protected readonly saving = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected async apply(event: Event) {
        event.preventDefault();

        const lines = this.lines();

        if (!lines.length || this.invalid().length || this.saving()) {
            return;
        }

        this.saving.set(true);
        this.error.set(undefined);

        try {
            await this.authApi.admin.keto.relationTuples.patch(
                lines.map(({ change }) => change as RelationTuplePatch[number]),
            );
            this.dialogRef.close(true);
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.saving.set(false);
        }
    }
}
