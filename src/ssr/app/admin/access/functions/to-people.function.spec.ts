import { getAccess, getAccessArea } from '@mocks/access.mock';

import { toPeople } from './to-people.function';

describe('toPeople', () => {
    it('should say what each person has, with the highest level', () => {
        expect(toPeople(getAccess())).toStrictEqual([
            { identity: { id: 'ada', name: 'ada@example.com' }, levels: { clients: 'view' }, profiles: [] },
            { identity: { id: 'bea', name: 'bea@example.com' }, levels: { clients: 'manage' }, profiles: ['support'] },
        ]);
    });

    it('should sort by the id who has no name', () => {
        const people = toPeople({
            areas: [
                getAccessArea({
                    grants: [
                        { level: 'view', holder: { identity: { id: 'robot' } } },
                        { level: 'view', holder: { identity: { id: 'z', name: 'ada' } } },
                    ],
                }),
            ],
            profiles: [],
        });

        expect(people.map(({ identity }) => identity.id)).toStrictEqual(['z', 'robot']);
    });
});
