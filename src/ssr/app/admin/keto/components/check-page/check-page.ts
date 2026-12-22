import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84_CARD } from '@xutyxd/shell-84/card';
import { S84FormField, S84Hint, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84Input } from '@xutyxd/shell-84/input';

import { PermissionCheckResult, RelationTuple } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { newTupleDraft, toRelationTuple } from '../../functions/tuple-draft.function';
import { tupleText } from '../../functions/tuple-text.function';

import { TupleFields } from '../tuple-fields/tuple-fields';

interface ICheck extends PermissionCheckResult {
    tuple: RelationTuple;
}

const HISTORY_SIZE = 8;

/** Asks Keto the same question an application would, and how long it takes to answer */
@Component({
    selector: 'app-check-page',
    imports: [
        S84Badge,
        S84Button,
        ...S84_CARD,
        S84FormField,
        S84Hint,
        S84Icon,
        S84Input,
        S84Label,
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
    protected readonly history = signal<ICheck[]>([]);
    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected readonly tupleText = tupleText;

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
