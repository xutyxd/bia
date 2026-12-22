import { Me } from '@package';

import { identityName } from '@common/functions/identity-name.function';

/** How to call the user: its name when the identity has one */
export function displayName(me: Me): string {
    const name = me.traits['name'] as { first?: string; last?: string } | undefined;
    const fullName = [name?.first, name?.last].filter(Boolean).join(' ');

    if (fullName) {
        return fullName;
    }

    const username = me.traits['username'];

    return typeof username === 'string' ? username : identityName(me);
}
