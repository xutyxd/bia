import { getKratosIdentity, IDENTITY_ID } from '@mocks/ory.mock';

import { toIdentity } from './to-identity.function';

describe('toIdentity', () => {
    it('should map an identity with the minimum data', () => {
        const identity = toIdentity({ id: IDENTITY_ID, schema_id: 'default', schema_url: '', traits: undefined });

        expect(identity).toStrictEqual({
            id: IDENTITY_ID,
            schemaId: 'default',
            state: 'active',
            traits: {},
            addresses: [],
            createdAt: undefined,
            updatedAt: undefined,
        });
    });

    it('should not expose credentials nor private metadata', () => {
        const identity = toIdentity(
            getKratosIdentity({ credentials: { password: {} }, metadata_admin: { note: 'private' } }),
        );

        expect(identity).not.toHaveProperty('credentials');
        expect(JSON.stringify(identity)).not.toContain('private');
    });

    it('should map state and addresses', () => {
        const address = { value: 'ada@example.com', via: 'email', verified: true, status: 'completed' } as const;

        const identity = toIdentity(getKratosIdentity({ state: 'inactive', verifiable_addresses: [address] }));

        expect(identity.state).toBe('inactive');
        expect(identity.addresses).toStrictEqual([{ value: 'ada@example.com', via: 'email', verified: true }]);
        expect(identity.createdAt).toBe('2026-01-01T10:00:00.000Z');
    });
});
