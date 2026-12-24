import { KetoNamespace, RelationTuple } from '../src/package';

import { parseTuple } from '../src/ssr/app/admin/keto/functions/parse-tuple.function';

/** People in groups, groups in roles, roles on applications, and resources that inherit from each other */
export function getGraphNamespaces(): KetoNamespace[] {
    const [user, group, role, resource] = ['User', 'Group', 'Role', 'Resource'].map((namespace) => [{ namespace }]);

    return [
        { name: 'User', relations: [], permissions: [] },
        {
            name: 'Group',
            relations: [
                { name: 'members_user', subjects: user },
                { name: 'members_group', subjects: group },
            ],
            permissions: [],
        },
        {
            name: 'Role',
            relations: [
                { name: 'members_user', subjects: user },
                { name: 'members_group', subjects: group },
            ],
            permissions: [],
        },
        { name: 'Application', relations: [{ name: 'app.use', subjects: role }], permissions: ['use', 'audit'] },
        {
            name: 'Resource',
            relations: [
                { name: 'editors_user', subjects: user },
                { name: 'viewers_user', subjects: user },
                { name: 'viewers_group', subjects: group },
                { name: 'parents', subjects: resource },
            ],
            permissions: ['read', 'update'],
        },
    ];
}

/** Tuples in the notation of Keto. By default ada and bea in a group that uses an application and reads a folder */
export function getGraphTuples(
    texts: string[] = [
        'Group:acme#members_user@ada',
        'Group:acme#members_user@bea',
        'Role:member#members_group@Group:acme',
        'Application:portal#app.use@Role:member',
        'Resource:docs#viewers_group@Group:acme',
        'Resource:docs/2026#parents@Resource:docs',
        'Resource:docs/2026#editors_user@bea',
    ],
): RelationTuple[] {
    return texts.map((text) => parseTuple(text)!);
}
