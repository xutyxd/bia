import { RelationTuple } from '@package';

import { ITupleDraft } from '../interfaces/tuple-draft.interface';

export function newTupleDraft(values: Partial<ITupleDraft> = {}): ITupleDraft {
    return {
        namespace: '',
        object: '',
        relation: '',
        subjectMode: 'id',
        subjectId: '',
        subjectSetNamespace: '',
        subjectSetObject: '',
        subjectSetRelation: '',
        ...values,
    };
}

export function toRelationTuple(draft: ITupleDraft): RelationTuple {
    const tuple = { namespace: draft.namespace.trim(), object: draft.object.trim(), relation: draft.relation.trim() };

    return draft.subjectMode === 'set'
        ? {
              ...tuple,
              subjectSet: {
                  namespace: draft.subjectSetNamespace.trim(),
                  object: draft.subjectSetObject.trim(),
                  relation: draft.subjectSetRelation.trim(),
              },
          }
        : { ...tuple, subjectId: draft.subjectId.trim() };
}
