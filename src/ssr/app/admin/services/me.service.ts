import { computed, inject, Injectable, signal } from '@angular/core';

import { Me, Permission } from '@package';

import { CommonTokens } from '@common/common.tokens';

/** Identity of the current session, kept while the user moves between screens */
@Injectable({ providedIn: 'root' })
export class MeService {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly meState = signal<Me | undefined>(undefined);

    public readonly me = this.meState.asReadonly();

    /** What only administrators can do: giving permissions and recovery codes */
    public readonly admin = computed(() => this.meState()?.admin === true);

    public can(permission: Permission) {
        return this.meState()?.permissions.includes(permission) === true;
    }

    public async load() {
        const me = await this.authApi.me.get();
        this.meState.set(me);

        return me;
    }
}
