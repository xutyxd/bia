import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84ButtonToggle, S84ButtonToggleGroup } from '@xutyxd/shell-84/button-toggle';
import { S84Option } from '@xutyxd/shell-84/core';
import { S84FormField, S84Hint, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Input } from '@xutyxd/shell-84/input';
import { S84Select } from '@xutyxd/shell-84/select';

import { ITupleDraft } from '../../interfaces/tuple-draft.interface';
import { KetoNamespacesService } from '../../services/keto-namespaces.service';

/** Namespace of the identities in the Ory Permission Language */
const USER = 'User';

/** namespace:object#relation@subject. Lists what the namespaces declare, free text when they are unknown */
@Component({
    selector: 'app-tuple-fields',
    imports: [
        S84FormField,
        S84Hint,
        S84Input,
        S84Label,
        S84Option,
        S84ButtonToggle,
        S84ButtonToggleGroup,
        S84Select,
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
