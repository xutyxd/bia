import { KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';

import { toRelationship } from './to-relationship.function';

const TUPLE = { namespace: 'Role', object: 'admin', relation: 'members_user' };

describe('toRelationship', () => {
    it('should keep only the subject set when the tuple has both subjects', () => {
        const subjectSet = { namespace: 'Group', object: 'devs', relation: 'members_user' };

        const relationship = toRelationship({ ...TUPLE, subjectId: KETO_SUBJECT_ID, subjectSet });

        expect(relationship).toStrictEqual({ ...TUPLE, subject_set: subjectSet });
    });

    it('should map a tuple with a subject id', () => {
        const relationship = toRelationship({ ...TUPLE, subjectId: KETO_SUBJECT_ID });

        expect(relationship).toStrictEqual({ ...TUPLE, subject_id: KETO_SUBJECT_ID });
    });

    it('should map a tuple with a subject set', () => {
        const subjectSet = { namespace: 'Group', object: 'devs', relation: '' };

        const relationship = toRelationship({ ...TUPLE, subjectSet });

        expect(relationship).toStrictEqual({ ...TUPLE, subject_set: subjectSet });
    });
});
