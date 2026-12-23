import { inject, Injectable, PendingTasks, Signal, signal, WritableSignal } from '@angular/core';

import { Identity } from '@package';

import { CommonTokens } from '@common/common.tokens';

import { MeService } from './me.service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Most ids the API resolves in one call */
const BATCH_SIZE = 100;

/**
 * Who an id is. Hydra (subject) and Keto (subject_id) only know the id of the identity: the ids asked while a screen
 * renders are resolved together, in one call, and remembered
 */
@Injectable({ providedIn: 'root' })
export class IdentityNamesService {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly meService = inject(MeService);
    private readonly pendingTasks = inject(PendingTasks);

    /** undefined while resolving, null when it is not an identity */
    private readonly identities = new Map<string, WritableSignal<Identity | null | undefined>>();
    private readonly pending = new Set<string>();
    private scheduled = false;

    public get(id: string): Signal<Identity | null | undefined> {
        let identity = this.identities.get(id);

        if (!identity) {
            // Without permission to see identities, an id is all there is to show
            const resolvable = UUID.test(id) && this.meService.can('identities:view');
            identity = signal(resolvable ? undefined : null);
            this.identities.set(id, identity);

            if (resolvable) {
                this.pending.add(id);
                this.schedule();
            }
        }

        return identity.asReadonly();
    }

    private schedule() {
        if (!this.scheduled) {
            this.scheduled = true;
            queueMicrotask(() => this.pendingTasks.run(() => this.resolve()));
        }
    }

    private async resolve() {
        const ids = [...this.pending];

        this.scheduled = false;
        this.pending.clear();

        for (let start = 0; start < ids.length; start += BATCH_SIZE) {
            const batch = ids.slice(start, start + BATCH_SIZE);

            try {
                const { data } = await this.authApi.admin.kratos.identities.list({ ids: batch });
                const found = new Map(data.map((identity) => [identity.id, identity]));

                batch.forEach((id) => this.identities.get(id)?.set(found.get(id) ?? null));
            } catch {
                // Shown as an id: it is asked again the next time
                batch.forEach((id) => {
                    this.identities.get(id)?.set(null);
                    this.identities.delete(id);
                });
            }
        }
    }
}
