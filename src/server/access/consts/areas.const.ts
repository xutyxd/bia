import { AccessAreaName, AccessLevel } from '../../../package';

import { PERMISSIONS } from '../../auth/consts/permissions.const';

/** Every area with the levels it has, in the order of the permissions */
export const AREAS = PERMISSIONS.reduce((areas, permission) => {
    const [area, level] = permission.split(':') as [AccessAreaName, AccessLevel];

    return areas.set(area, [...(areas.get(area) ?? []), level]);
}, new Map<AccessAreaName, AccessLevel[]>());

/** Relations of `Resource` that give each level: `viewers_user`, `viewers_role`, `viewers_group`... */
export const LEVEL_RELATIONS: Record<AccessLevel, string> = { view: 'viewers', manage: 'editors', grant: 'owners' };
