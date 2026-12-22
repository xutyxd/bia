import { ExpandedPermissionTree } from '@ory/keto-client-fetch';

import { ExpandTree } from '../../../../package';

/** Keto only fills the subject of the tuple of each node */
export function toExpandTree({ type, tuple, children }: ExpandedPermissionTree): ExpandTree {
    return {
        type: type as ExpandTree['type'],
        subjectId: tuple?.subject_id || undefined,
        subjectSet: tuple?.subject_set || undefined,
        children: children?.length ? children.map(toExpandTree) : undefined,
    };
}
