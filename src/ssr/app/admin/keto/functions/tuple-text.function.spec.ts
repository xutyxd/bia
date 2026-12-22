import { subjectSetText, tupleText } from './tuple-text.function';

describe('tupleText', () => {
    describe('subjectSetText function', () => {
        it('should leave the relation out when it is empty', () => {
            expect(subjectSetText({ namespace: 'Group', object: 'devs', relation: '' })).toBe('Group:devs');
        });

        it('should write the relation', () => {
            expect(subjectSetText({ namespace: 'Group', object: 'devs', relation: 'members' })).toBe(
                'Group:devs#members',
            );
        });
    });

    describe('tupleText function', () => {
        it('should write a tuple with a subject id', () => {
            const tuple = { namespace: 'Group', object: 'devs', relation: 'members', subjectId: 'id' };

            expect(tupleText(tuple)).toBe('Group:devs#members@id');
        });

        it('should write a tuple with a subject set', () => {
            const subjectSet = { namespace: 'Group', object: 'devs', relation: 'members' };

            expect(tupleText({ namespace: 'Resource', object: 'doc', relation: 'viewers', subjectSet })).toBe(
                'Resource:doc#viewers@Group:devs#members',
            );
        });
    });
});
