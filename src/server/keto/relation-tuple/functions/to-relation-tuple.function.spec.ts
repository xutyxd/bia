import { getKetoRelationship, KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';

import { toRelationTuple } from './to-relation-tuple.function';

describe('toRelationTuple', () => {
    it('should keep only the subject set when Keto sends both subjects', () => {
        const subjectSet = { namespace: 'Group', object: 'devs', relation: 'members_user' };

        const tuple = toRelationTuple(getKetoRelationship({ subject_set: subjectSet }));

        expect(tuple).toStrictEqual({
            namespace: 'Role',
            object: 'admin',
            relation: 'members_user',
            subjectSet,
        });
    });

    it('should map a tuple with a subject id', () => {
        const tuple = toRelationTuple(getKetoRelationship());

        expect(tuple).toStrictEqual({
            namespace: 'Role',
            object: 'admin',
            relation: 'members_user',
            subjectId: KETO_SUBJECT_ID,
        });
    });

    it('should map a tuple with a subject set', () => {
        const subjectSet = { namespace: 'Group', object: 'devs', relation: '' };

        const tuple = toRelationTuple(getKetoRelationship({ subject_id: undefined, subject_set: subjectSet }));

        expect(tuple).toStrictEqual({
            namespace: 'Role',
            object: 'admin',
            relation: 'members_user',
            subjectSet,
        });
    });
});
