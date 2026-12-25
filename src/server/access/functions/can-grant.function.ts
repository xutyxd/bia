import { Permission, RelationTuple } from '../../../package';

import { AREAS, LEVEL_RELATIONS } from '../consts/areas.const';

/**
 * Whether someone who is not an administrator can write or delete a tuple: only the ones that let a person view or
 * manage an area it can grant. Who else can grant it, the profiles and any other tuple are for administrators
 */
export function canGrant(
    application: string,
    permissions: Permission[],
    { namespace, object, relation, subjectId }: RelationTuple,
): boolean {
    const allowed = [`${LEVEL_RELATIONS.view}_user`, `${LEVEL_RELATIONS.manage}_user`];

    return (
        namespace === 'Resource' &&
        !!subjectId &&
        allowed.includes(relation) &&
        [...AREAS.keys()].some((area) => object === `${application}/${area}` && permissions.includes(`${area}:grant`))
    );
}
