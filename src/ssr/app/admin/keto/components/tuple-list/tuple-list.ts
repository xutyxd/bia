import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlButton, LlIconButton } from '@litline/design/button';
import { LlButtonToggle, LlButtonToggleGroup } from '@litline/design/button-toggle';
import { LlCheckbox } from '@litline/design/checkbox';
import { LlOption } from '@litline/design/core';
import { LlDialog } from '@litline/design/dialog';
import { LlFormField, LlLabel } from '@litline/design/form-field';
import { LlIcon } from '@litline/design/icon';
import { LlInput } from '@litline/design/input';
import { LlSelect } from '@litline/design/select';

import { RelationTuple, RelationTuplesQuery } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { Pager } from '@common/components/pager/pager';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { tupleText } from '../../functions/tuple-text.function';
import { KetoNamespacesService } from '../../services/keto-namespaces.service';

import { TupleBatchDialog } from '../tuple-batch-dialog/tuple-batch-dialog';
import { TupleDialog } from '../tuple-dialog/tuple-dialog';
import { TupleSubject } from '../tuple-subject/tuple-subject';

import { MeService } from '../../../services/me.service';

interface ITupleFilters {
    namespace: string;
    object: string;
    relation: string;
    subjectMode: '' | 'id' | 'set';
    subjectId: string;
    subjectSetNamespace: string;
    subjectSetObject: string;
    subjectSetRelation: string;
}

const NO_FILTERS: ITupleFilters = {
    namespace: '',
    object: '',
    relation: '',
    subjectMode: '',
    subjectId: '',
    subjectSetNamespace: '',
    subjectSetObject: '',
    subjectSetRelation: '',
};

function toQuery(filters: ITupleFilters): RelationTuplesQuery {
    const query: RelationTuplesQuery = {
        namespace: filters.namespace || undefined,
        object: filters.object || undefined,
        relation: filters.relation || undefined,
    };

    if (filters.subjectMode === 'id') {
        query.subjectId = filters.subjectId || undefined;
    } else if (filters.subjectMode === 'set') {
        query.subjectSetNamespace = filters.subjectSetNamespace || undefined;
        query.subjectSetObject = filters.subjectSetObject || undefined;
        // Empty is a relation too: the members of the object
        query.subjectSetRelation = filters.subjectSetRelation;
    }

    return query;
}

/** Explorer of the relation tuples of Keto, with every filter it supports */
@Component({
    selector: 'app-tuple-list',
    imports: [
        Loading,
        LlButton, LlIconButton,
        LlCheckbox,
        LlFormField,
        LlIcon,
        LlInput,
        LlLabel,
        LlOption,
        LlButtonToggle,
        LlButtonToggleGroup,
        LlSelect,
        FormsModule,
        Pager,
        RouterLink,
        TranslocoPipe,
        TupleSubject,
    ],
    templateUrl: './tuple-list.html',
    styleUrl: './tuple-list.scss',
})
export class TupleList {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly dialog = inject(LlDialog);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly transloco = inject(TranslocoService);
    private readonly meService = inject(MeService);
    protected readonly ketoNamespacesService = inject(KetoNamespacesService);

    protected readonly admin = computed(() => this.meService.admin());

    protected readonly draft: ITupleFilters = { ...NO_FILTERS };
    protected readonly filters = signal<ITupleFilters>(NO_FILTERS);
    protected readonly pageToken = linkedSignal<ITupleFilters, string | undefined>({
        source: this.filters,
        computation: () => undefined,
    });

    protected readonly tuples = resource({
        params: () => ({ ...toQuery(this.filters()), pageToken: this.pageToken() }),
        loader: ({ params }) => this.authApi.admin.keto.relationTuples.list(params),
    });
    protected readonly page = computed(() => (this.tuples.hasValue() ? this.tuples.value() : undefined));
    protected readonly filtered = computed(() => JSON.stringify(this.filters()) !== JSON.stringify(NO_FILTERS));

    /** Tuples chosen to delete together, by their text */
    protected readonly selected = linkedSignal<unknown, Map<string, RelationTuple>>({
        source: () => this.page(),
        computation: () => new Map(),
    });

    protected readonly busy = signal(false);
    protected readonly done = signal<string | undefined>(undefined);
    protected readonly error = signal<string | undefined>(undefined);

    protected readonly tupleText = tupleText;
    protected readonly namespaces = computed(() => this.ketoNamespacesService.namespaces().map(({ name }) => name));

    protected relations(namespace: string) {
        return this.ketoNamespacesService.relations(namespace).map(({ name }) => name);
    }

    protected apply(event: Event) {
        event.preventDefault();
        this.filters.set({ ...this.draft });
    }

    protected clear() {
        Object.assign(this.draft, NO_FILTERS);
        this.filters.set(NO_FILTERS);
    }

    protected select(tuple: RelationTuple, checked: boolean) {
        this.selected.update((selected) => {
            const next = new Map(selected);

            if (checked) {
                next.set(tupleText(tuple), tuple);
            } else {
                next.delete(tupleText(tuple));
            }

            return next;
        });
    }

    protected selectAll(checked: boolean) {
        this.selected.set(new Map(checked ? (this.page()?.data ?? []).map((tuple) => [tupleText(tuple), tuple]) : []));
    }

    private async run(action: () => Promise<unknown>, done: string) {
        this.busy.set(true);
        this.done.set(undefined);
        this.error.set(undefined);

        try {
            await action();
            this.done.set(this.transloco.translate(done));
            this.tuples.reload();
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.busy.set(false);
        }
    }

    protected async delete(tuples: RelationTuple[]) {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.keto.tuples.delete'),
            message:
                tuples.length === 1
                    ? this.transloco.translate('admin.keto.tuples.delete_confirm', { tuple: tupleText(tuples[0]) })
                    : this.transloco.translate('admin.keto.tuples.delete_many_confirm', { count: tuples.length }),
            confirm: this.transloco.translate('admin.keto.tuples.delete'),
        });

        if (confirmed) {
            await this.run(
                () =>
                    this.authApi.admin.keto.relationTuples.patch(tuples.map((tuple) => ({ action: 'delete', tuple }))),
                'admin.keto.tuples.deleted',
            );
        }
    }

    protected create() {
        this.dialog.open<RelationTuple>(TupleDialog, { width: '720px' }).closed.subscribe((tuple) => {
            if (tuple) {
                this.done.set(this.transloco.translate('admin.keto.tuples.created', { tuple: tupleText(tuple) }));
                this.tuples.reload();
            }
        });
    }

    protected batch() {
        this.dialog.open<boolean>(TupleBatchDialog, { width: '720px' }).closed.subscribe((applied) => {
            if (applied) {
                this.done.set(this.transloco.translate('admin.keto.batch.applied'));
                this.tuples.reload();
            }
        });
    }
}
