import { Access, AccessArea } from '../src/package';

export function getAccessArea(overrides: Partial<AccessArea> = {}): AccessArea {
    return {
        area: 'clients',
        object: 'bia/clients',
        levels: ['view', 'manage', 'grant'],
        grants: [],
        parents: [],
        ...overrides,
    };
}

/** Ada views the clients, and Bea manages them and has a profile that views the messages */
export function getAccess(overrides: Partial<Access> = {}): Access {
    return {
        areas: [
            getAccessArea({
                area: 'messages',
                object: 'bia/messages',
                levels: ['view', 'grant'],
                grants: [{ level: 'view', holder: { profile: 'support' } }],
            }),
            getAccessArea({
                grants: [
                    { level: 'view', holder: { identity: { id: 'ada', name: 'ada@example.com' } } },
                    { level: 'manage', holder: { identity: { id: 'bea', name: 'bea@example.com' } } },
                    { level: 'view', holder: { identity: { id: 'bea', name: 'bea@example.com' } } },
                    { level: 'manage', holder: { subject: 'Group:sales' } },
                ],
            }),
        ],
        profiles: [
            {
                name: 'support',
                levels: { messages: 'view' },
                members: [{ identity: { id: 'bea', name: 'bea@example.com' } }, { subject: 'Group:support' }],
            },
        ],
        administrators: [{ identity: { id: 'root', name: 'root@example.com' } }],
        ...overrides,
    };
}
