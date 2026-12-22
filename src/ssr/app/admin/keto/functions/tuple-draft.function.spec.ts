import { newTupleDraft, toRelationTuple } from './tuple-draft.function';

describe('tupleDraft', () => {
    describe('newTupleDraft function', () => {
        it('should start empty, with a subject id', () => {
            expect(newTupleDraft()).toStrictEqual({
                namespace: '',
                object: '',
                relation: '',
                subjectMode: 'id',
                subjectId: '',
                subjectSetNamespace: '',
                subjectSetObject: '',
                subjectSetRelation: '',
            });
        });

        it('should keep the given values', () => {
            expect(newTupleDraft({ namespace: 'Group', subjectId: 'id' })).toMatchObject({
                namespace: 'Group',
                subjectId: 'id',
            });
        });
    });

    describe('toRelationTuple function', () => {
        it('should use only the subject id in id mode', () => {
            const draft = newTupleDraft({
                namespace: ' Group ',
                object: 'devs ',
                relation: 'members',
                subjectId: ' id ',
                subjectSetNamespace: 'Role',
            });

            expect(toRelationTuple(draft)).toStrictEqual({
                namespace: 'Group',
                object: 'devs',
                relation: 'members',
                subjectId: 'id',
            });
        });

        it('should use only the subject set in set mode', () => {
            const draft = newTupleDraft({
                namespace: 'Resource',
                object: 'doc',
                relation: 'viewers',
                subjectMode: 'set',
                subjectId: 'ignored',
                subjectSetNamespace: 'Group',
                subjectSetObject: ' devs',
                subjectSetRelation: '',
            });

            expect(toRelationTuple(draft)).toStrictEqual({
                namespace: 'Resource',
                object: 'doc',
                relation: 'viewers',
                subjectSet: { namespace: 'Group', object: 'devs', relation: '' },
            });
        });
    });
});
