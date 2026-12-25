import { RelationTuple } from '../../../package';

import { canGrant } from './can-grant.function';

describe('canGrant', () => {
    const role = { namespace: 'Role', object: 'bia/support', relation: '' };
    const tuple: RelationTuple = {
        namespace: 'Resource',
        object: 'bia/clients',
        relation: 'viewers_user',
        subjectId: 'ada',
    };

    it.each<[string, Partial<RelationTuple>, boolean]>([
        ['view', {}, true],
        ['manage', { relation: 'editors_user' }, true],
        ['grant', { relation: 'owners_user' }, false],
        ['another area', { object: 'bia/keys' }, false],
        ['another application', { object: 'shop/clients' }, false],
        ['every area', { object: 'bia' }, false],
        ['what it inherits from', { relation: 'parents' }, false],
        ['a profile', { relation: 'viewers_role', subjectId: undefined, subjectSet: role }, false],
        ['a set as a person', { subjectId: undefined, subjectSet: role }, false],
        ['a member of a role', { namespace: 'Role', object: 'bia/clients', relation: 'members_user' }, false],
        ['administrators', { namespace: 'Application', object: 'bia', relation: 'app.configure' }, false],
    ])('should decide who can give %s', (_name, overrides, expected) => {
        // Managing an area is not being able to give it
        const permissions = ['clients:grant', 'keys:view', 'keys:manage'] as const;

        expect(canGrant('bia', [...permissions], { ...tuple, ...overrides })).toBe(expected);
    });
});
