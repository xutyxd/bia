import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlBadge } from '@litline/design/badge';
import { LlButton } from '@litline/design/button';
import { LlFormField, LlHint, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';

import { PermissionCheckResult, RelationTuple } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { newTupleDraft, toRelationTuple } from '../../functions/tuple-draft.function';
import { subjectSetText, tupleText } from '../../functions/tuple-text.function';

import { TupleFields } from '../tuple-fields/tuple-fields';

interface ICheck extends PermissionCheckResult {
    tuple: RelationTuple;
}

const HISTORY_SIZE = 8;

/** Asks Keto the same question an application would, and how long it takes to answer */
@Component({
    selector: 'app-check-page',
    imports: [
        LlBadge,
        LlButton,
        LlFormField,
        LlHint,
        LlInput,
        LlLabel,
        FormsModule,
        TranslocoPipe,
        TupleFields,
    ],
    templateUrl: './check-page.html',
    styleUrl: './check-page.scss',
})
export class CheckPage {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly errorTextService = inject(ErrorTextService);

    protected readonly draft = newTupleDraft();
    protected maxDepth?: number;

    protected readonly result = signal<ICheck | undefined>(undefined);
    protected readonly results = computed(() => [this.result()].filter((result) => !!result));
    protected readonly history = signal<ICheck[]>([]);
    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected readonly tupleText = tupleText;

    protected subjectText({ subjectId, subjectSet }: RelationTuple) {
        return subjectSet ? subjectSetText(subjectSet) : subjectId;
    }

    protected async check(event: Event) {
        event.preventDefault();

        if (this.busy()) {
            return;
        }

        this.busy.set(true);
        this.error.set(undefined);

        try {
            const tuple = toRelationTuple(this.draft);
            const result = await this.authApi.admin.keto.check({ ...tuple, maxDepth: this.maxDepth || undefined });
            const check = { ...result, tuple };

            this.result.set(check);
            this.history.update((history) => [check, ...history].slice(0, HISTORY_SIZE));
        } catch (error) {
            this.result.set(undefined);
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.busy.set(false);
        }
    }
}
