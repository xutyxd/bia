import { inject, Injectable, signal } from '@angular/core';

import { Me } from '@package';

import { CommonTokens } from '@common/common.tokens';

/** Identity of the current session, kept while the user moves between screens */
@Injectable({ providedIn: 'root' })
export class MeService {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly meState = signal<Me | undefined>(undefined);

    public readonly me = this.meState.asReadonly();

    public async load() {
        const me = await this.authApi.me.get();
        this.meState.set(me);

        return me;
    }
}
