import { computed, signal } from '@angular/core';

import { Me, Permission } from '../src/package';

import { getAdmin } from './identity.mock';

/** Who the user of the administration is: an administrator until the test says otherwise */
export function getMeService(me: Me = getAdmin()) {
    const state = signal(me);

    return {
        me: state,
        admin: computed(() => state().admin),
        can: (permission: Permission | Permission[]) =>
            [permission].flat().some((wanted) => state().permissions.includes(wanted)),
    };
}
