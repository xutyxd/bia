import { toAuditTuple } from './to-audit-tuple.function';

describe('toAuditTuple', () => {
    const tuple = { namespace: 'Role', object: 'admin', relation: 'members' };

    it.each([
        [{ subjectId: 'ada' }, 'ada'],
        [{ subjectSet: { namespace: 'Group', object: 'devs', relation: 'members' } }, 'Group:devs#members'],
        [{ subjectSet: { namespace: 'Group', object: 'devs', relation: '' } }, 'Group:devs'],
    ])('should write the subject like Keto (%#)', (subject, expected) => {
        expect(toAuditTuple({ ...tuple, ...subject })).toStrictEqual({
            tuple_namespace: 'Role',
            tuple_object: 'admin',
            tuple_relation: 'members',
            tuple_subject: expected,
        });
    });
});
