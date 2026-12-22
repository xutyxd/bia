import { computed, inject, Injectable, resource } from '@angular/core';

import { KetoNamespace } from '@package';

import { CommonTokens } from '@common/common.tokens';

/**
 * Namespaces of the Ory Permission Language, to offer them in the forms. Without them (KETO_NAMESPACES_FILE not set)
 * the forms ask for free text
 */
@Injectable({ providedIn: 'root' })
export class KetoNamespacesService {
    private readonly authApi = inject(CommonTokens.AUTH_API);

    public readonly resource = resource({ loader: () => this.authApi.admin.keto.namespaces() });
    public readonly namespaces = computed<KetoNamespace[]>(() =>
        this.resource.hasValue() ? this.resource.value() : [],
    );

    public relations(namespace: string) {
        return this.namespaces().find(({ name }) => name === namespace)?.relations ?? [];
    }

    public permissions(namespace: string) {
        return this.namespaces().find(({ name }) => name === namespace)?.permissions ?? [];
    }
}
