import { AccessHolder, RelationTuple } from '../../../package';

import { toAuditTuple } from '../../keto/relation-tuple/functions/to-audit-tuple.function';

/** Who a tuple gives something to. The profiles of the application are its roles: `Role:bia/<profile>` */
export function toHolder(application: string, tuple: RelationTuple): AccessHolder {
    const { subjectId, subjectSet } = tuple;

    if (!subjectSet) {
        return { identity: { id: subjectId ?? '' } };
    }

    const prefix = `${application}/`;

    return subjectSet.namespace === 'Role' && !subjectSet.relation && subjectSet.object.startsWith(prefix)
        ? { profile: subjectSet.object.slice(prefix.length) }
        : { subject: toAuditTuple(tuple).tuple_subject };
}
