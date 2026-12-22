import { ExpandTree, KetoNamespace, RelationTuple } from '../src/package';

/** What the API answers for a tuple (not what Keto answers: that is in keto-ory.mock.ts) */
export function getRelationTuple(overrides: Partial<RelationTuple> = {}): RelationTuple {
    return { namespace: 'Group', object: 'devs', relation: 'members', subjectId: 'ada', ...overrides };
}

/** Same model as the OPL of xuty-dev: users in groups, groups in roles */
export function getKetoNamespaces(): KetoNamespace[] {
    return [
        { name: 'User', relations: [], permissions: [] },
        {
            name: 'Group',
            relations: [
                { name: 'members', subjects: [{ namespace: 'User' }] },
                { name: 'owners', subjects: [{ namespace: 'Group', relation: 'members' }] },
            ],
            permissions: ['manage'],
        },
        { name: 'Role', relations: [{ name: 'grants', subjects: [] }], permissions: [] },
    ];
}

export function getExpandTree(overrides: Partial<ExpandTree> = {}): ExpandTree {
    return {
        type: 'union',
        subjectSet: { namespace: 'Group', object: 'devs', relation: 'members' },
        children: [
            { type: 'leaf', subjectId: 'ada' },
            {
                type: 'unspecified',
                subjectSet: { namespace: 'Group', object: 'ops', relation: '' },
                children: [{ type: 'leaf', subjectId: 'bea' }],
            },
        ],
        ...overrides,
    };
}
