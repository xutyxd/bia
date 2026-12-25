import { AccessLevel, RelationTuple } from '../../../package';

import { planLevel } from './plan-level.function';

const OBJECT = 'bia/clients';
const tuple = (relation: string): RelationTuple => ({
    namespace: 'Resource',
    object: OBJECT,
    relation,
    subjectId: 'ada',
});

describe('planLevel', () => {
    it.each<[string[], AccessLevel | 'none', string[]]>([
        [[], 'none', []],
        [[], 'view', ['insert viewers_user']],
        [['viewers_user'], 'view', []],
        [['viewers_user'], 'manage', ['delete viewers_user', 'insert editors_user']],
        [['owners_user'], 'manage', ['delete owners_user', 'insert editors_user']],
        [['viewers_user', 'viewers_user', 'editors_user'], 'none', ['delete viewers_user', 'delete editors_user']],
        [['viewers_user', 'editors_user'], 'manage', ['delete viewers_user']],
        [['parents'], 'none', []],
    ])('should go from %j to %s', (current, level, expected) => {
        const plan = planLevel(OBJECT, { kind: 'user', subjectId: 'ada' }, level, current.map(tuple));

        expect(plan.map(({ action, tuple: { relation } }) => `${action} ${relation}`)).toStrictEqual(expected);
        plan.forEach((change) => expect(change.tuple).toStrictEqual(tuple(change.tuple.relation)));
    });

    it('should use the relations of the roles for a profile', () => {
        const subjectSet = { namespace: 'Role', object: 'bia/support', relation: '' };

        expect(planLevel(OBJECT, { kind: 'role', subjectSet }, 'grant', [])).toStrictEqual([
            { action: 'insert', tuple: { namespace: 'Resource', object: OBJECT, relation: 'owners_role', subjectSet } },
        ]);
    });
});
