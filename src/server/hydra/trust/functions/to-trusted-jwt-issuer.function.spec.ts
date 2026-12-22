import { getHydraTrustedIssuer, TRUSTED_ISSUER_ID } from '@mocks/hydra.mock';

import { toTrustedJwtIssuer } from './to-trusted-jwt-issuer.function';

describe('toTrustedJwtIssuer', () => {
    it('should map an issuer with the minimum data', () => {
        const issuer = toTrustedJwtIssuer({ id: TRUSTED_ISSUER_ID, issuer: 'https://issuer.example.com' });

        expect(issuer).toStrictEqual({
            id: TRUSTED_ISSUER_ID,
            issuer: 'https://issuer.example.com',
            subject: undefined,
            allowAnySubject: false,
            scope: [],
            expiresAt: undefined,
            createdAt: undefined,
            publicKey: undefined,
        });
    });

    it('should return only the reference of the public key', () => {
        const issuer = toTrustedJwtIssuer(
            getHydraTrustedIssuer({
                public_key: { set: 'set', kid: 'kid', d: 'private' } as ReturnType<
                    typeof getHydraTrustedIssuer
                >['public_key'],
            }),
        );

        expect(issuer.publicKey).toStrictEqual({ set: 'set', kid: 'kid' });
    });

    it('should map subject, scopes and dates', () => {
        const issuer = toTrustedJwtIssuer(getHydraTrustedIssuer());

        expect(issuer).toStrictEqual({
            id: TRUSTED_ISSUER_ID,
            issuer: 'https://issuer.example.com',
            subject: 'ada@example.com',
            allowAnySubject: false,
            scope: ['reports:read'],
            expiresAt: '2027-01-01T10:00:00.000Z',
            createdAt: '2026-01-01T10:00:00.000Z',
            publicKey: { set: 'https://issuer.example.com', kid: 'issuer-key' },
        });
    });
});
