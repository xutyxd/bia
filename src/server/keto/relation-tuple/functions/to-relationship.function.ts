import { Relationship } from '@ory/keto-client-fetch';

import { RelationTuple } from '../../../../package';

export function toRelationship({ namespace, object, relation, subjectId, subjectSet }: RelationTuple): Relationship {
    return subjectSet
        ? { namespace, object, relation, subject_set: subjectSet }
        : { namespace, object, relation, subject_id: subjectId };
}
