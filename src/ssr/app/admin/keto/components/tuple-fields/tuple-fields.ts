import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButtonToggle, LlButtonToggleGroup } from '@litline/design/button-toggle';
import { LlOption } from '@litline/design/core';
import { LlFormField, LlHint, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';
import { LlSelect } from '@litline/design/select';

import { ITupleDraft } from '../../interfaces/tuple-draft.interface';
import { KetoNamespacesService } from '../../services/keto-namespaces.service';

/** Namespace of the identities in the Ory Permission Language */
const USER = 'User';

/** namespace:object#relation@subject. Lists what the namespaces declare, free text when they are unknown */
@Component({
    selector: 'app-tuple-fields',
    imports: [
        LlFormField,
        LlHint,
        LlInput,
        LlLabel,
        LlOption,
        LlButtonToggle,
        LlButtonToggleGroup,
        LlSelect,
        FormsModule,
        TranslocoPipe,
    ],
    templateUrl: './tuple-fields.html',
    styleUrl: './tuple-fields.scss',
})
export class TupleFields {
    protected readonly ketoNamespacesService = inject(KetoNamespacesService);

    public readonly draft = input.required<ITupleDraft>();
    /** Permissions too (check), not only relations */
    public readonly permissions = input(false);
    /** The subject is given (an identity): it is not asked */
    public readonly fixedSubject = input(false);

    protected readonly namespaces = computed(() => this.ketoNamespacesService.namespaces().map(({ name }) => name));

    protected relations(namespace: string) {
        const all = this.ketoNamespacesService.relations(namespace);
        // An identity is a User: only what accepts users, when the model says it
        const forUsers = all.filter(({ subjects }) => subjects.some((subject) => subject.namespace === USER));
        const relations = (this.fixedSubject() && forUsers.length ? forUsers : all).map(({ name }) => name);

        return this.permissions() ? [...relations, ...this.ketoNamespacesService.permissions(namespace)] : relations;
    }

    /** Namespaces a relation accepts as subject sets */
    protected subjectNamespaces(namespace: string, relation: string) {
        const subjects = this.ketoNamespacesService
            .relations(namespace)
            .find(({ name }) => name === relation)?.subjects;

        return subjects?.length ? subjects.map((subject) => subject.namespace) : this.namespaces();
    }
}
