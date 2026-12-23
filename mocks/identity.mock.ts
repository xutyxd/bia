import { PERMISSIONS } from '../src/server/auth/consts/permissions.const';

import { Identity, IdentitySchema, Me, Session } from '../src/package';

export function getIdentity(overrides: Partial<Identity> = {}): Identity {
    return {
        id: 'identity-id',
        schemaId: 'default',
        state: 'active',
        traits: { email: 'ada@example.com', username: 'ada' },
        addresses: [{ value: 'ada@example.com', via: 'email', verified: true }],
        createdAt: '2026-01-01T10:00:00.000Z',
        ...overrides,
    };
}

export function getMe(overrides: Partial<Me> = {}): Me {
    const { id, traits, addresses, createdAt } = getIdentity();

    return { id, traits, addresses, createdAt, admin: false, permissions: [], ...overrides };
}

export function getAdmin(overrides: Partial<Me> = {}): Me {
    return getMe({ admin: true, permissions: [...PERMISSIONS], ...overrides });
}

export function getSession(overrides: Partial<Session> = {}): Session {
    return {
        id: 'session-id',
        active: true,
        identity: getIdentity(),
        methods: ['password'],
        devices: [{ ipAddress: '10.0.0.1', userAgent: 'Firefox' }],
        authenticatedAt: '2026-01-01T10:00:00.000Z',
        expiresAt: '2026-01-02T10:00:00.000Z',
        ...overrides,
    };
}

/** Same shape as the identity schema of xuty-dev */
export function getIdentitySchema(): IdentitySchema {
    return {
        id: 'default',
        schema: {
            type: 'object',
            properties: {
                traits: {
                    type: 'object',
                    properties: {
                        email: { type: 'string', format: 'email', title: 'Email address', minLength: 3 },
                        username: { type: 'string', title: 'Username', pattern: '^[a-z]+$', maxLength: 32 },
                        name: { type: 'object', properties: { first: { type: 'string', title: 'First name' } } },
                        age: { type: 'integer' },
                        newsletter: { type: 'boolean', title: 'Newsletter' },
                        tags: { type: 'array' },
                    },
                    required: ['email', 'username', 'newsletter'],
                },
            },
        },
    };
}
