import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { RelationTuple } from '@package';

import { IdentityRef } from '@admin/components/identity-ref/identity-ref';

import { subjectSetText } from '../../functions/tuple-text.function';

/** Subject of a tuple: an identity with its name, or a subject set that can be expanded */
@Component({
    selector: 'app-tuple-subject',
    imports: [IdentityRef, RouterLink],
    template: `
        @if (subjectSet(); as set) {
            <a
                class="app-code"
                routerLink="/admin/keto/expand"
                [queryParams]="{ namespace: set.namespace, object: set.object, relation: set.relation || null }"
                >{{ text() }}</a
            >
        } @else {
            <app-identity-ref [id]="subject().subjectId ?? ''" />
        }
    `,
})
export class TupleSubject {
    public readonly subject = input.required<Pick<RelationTuple, 'subjectId' | 'subjectSet'>>();

    protected readonly subjectSet = computed(() => this.subject().subjectSet);
    protected readonly text = computed(() => {
        const set = this.subjectSet();

        return set ? subjectSetText(set) : '';
    });
}
