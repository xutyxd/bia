import { Component, computed, effect, inject, input, resource } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlOption } from '@litline/design/core';
import { LlFormField, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';
import { LlSelect } from '@litline/design/select';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';

import { KetoNamespacesService } from '../../services/keto-namespaces.service';

import { ExpandNode } from '../expand-node/expand-node';

/** Who has a relation with an object and through which tuples. The question lives in the url, to share it */
@Component({
    selector: 'app-expand-page',
    imports: [
        Loading,
        LlButton,
        LlFormField,
        LlInput,
        LlLabel,
        LlOption,
        LlSelect,
        ExpandNode,
        FormsModule,
        TranslocoPipe,
    ],
    templateUrl: './expand-page.html',
})
export class ExpandPage {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly router = inject(Router);
    protected readonly ketoNamespacesService = inject(KetoNamespacesService);

    /** Query params */
    public readonly namespace = input<string>();
    public readonly object = input<string>();
    public readonly relation = input<string>();
    public readonly maxDepth = input<string>();

    protected readonly draft = { namespace: '', object: '', relation: '', maxDepth: '' };

    protected readonly tree = resource({
        params: () => {
            const [namespace, object, relation] = [this.namespace(), this.object(), this.relation()];

            return namespace && object && relation
                ? { namespace, object, relation, maxDepth: this.maxDepth() }
                : undefined;
        },
        loader: ({ params }) =>
            this.authApi.admin.keto.expand({ ...params, maxDepth: Number(params.maxDepth) || undefined }),
    });
    protected readonly namespaces = computed(() => this.ketoNamespacesService.namespaces().map(({ name }) => name));

    constructor() {
        // The form shows the question of the url
        effect(() => {
            Object.assign(this.draft, {
                namespace: this.namespace() ?? '',
                object: this.object() ?? '',
                relation: this.relation() ?? '',
                maxDepth: this.maxDepth() ?? '',
            });
        });
    }

    protected relations(namespace: string) {
        return this.ketoNamespacesService.relations(namespace).map(({ name }) => name);
    }

    protected expand(event: Event) {
        event.preventDefault();

        const { namespace, object, relation, maxDepth } = this.draft;

        this.router.navigate([], {
            queryParams: {
                namespace: namespace.trim(),
                object: object.trim(),
                relation: relation.trim(),
                maxDepth: String(maxDepth ?? '').trim() || null,
            },
        });
    }
}
