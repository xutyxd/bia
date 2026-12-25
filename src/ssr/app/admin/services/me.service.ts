import { computed, inject, Injectable, signal } from '@angular/core';

import { Me, Permission } from '@package';

import { CommonTokens } from '@common/common.tokens';

/** Identity of the current session, kept while the user moves between screens */
@Injectable({ providedIn: 'root' })
export class MeService {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly meState = signal<Me | undefined>(undefined);

    public readonly me = this.meState.asReadonly();

    /** What only administrators can do: writing tuples, profiles, naming who grants an area and recovery codes */
    public readonly admin = computed(() => this.meState()?.admin === true);

    /** Has the permission or, if there are several, any of them */
    public can(permission: Permission | Permission[]) {
        return [permission].flat().some((wanted) => this.meState()?.permissions.includes(wanted));
    }

    public async load() {
        const me = await this.authApi.me.get();
        this.meState.set(me);

        return me;
    }
}
