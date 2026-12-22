import { Relationship } from '@ory/keto-client-fetch';

import { RelationTuple } from '../../../../package';

export function toRelationTuple({ namespace, object, relation, subject_id, subject_set }: Relationship): RelationTuple {
    return subject_set
        ? { namespace, object, relation, subjectSet: subject_set }
        : { namespace, object, relation, subjectId: subject_id };
}
