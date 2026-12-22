import { getIdentity } from '@mocks/identity.mock';

import { toIdTokenClaims } from './to-id-token-claims.function';

describe('toIdTokenClaims', () => {
    const identity = getIdentity({
        traits: { email: 'Ada@Example.com', username: 'ada', name: { first: 'Ada', last: 'Lovelace' } },
    });

    it('should give nothing without the scopes of the claims', () => {
        expect(toIdTokenClaims(identity, ['openid', 'offline_access'])).toStrictEqual({});
    });

    it('should give no email when the identity has none', () => {
        expect(toIdTokenClaims(getIdentity({ traits: {} }), ['email', 'profile'])).toStrictEqual({});
    });

    it('should tell when the email is not verified', () => {
        const unverified = getIdentity({ addresses: [{ value: 'ada@example.com', via: 'email', verified: false }] });

        expect(toIdTokenClaims(unverified, ['email'])).toStrictEqual({
            email: 'ada@example.com',
            email_verified: false,
        });
    });

    it('should give the email and whether it is verified', () => {
        expect(toIdTokenClaims(identity, ['email'])).toStrictEqual({
            email: 'Ada@Example.com',
            email_verified: true,
        });
    });

    it('should give the profile with the traits there are', () => {
        expect(toIdTokenClaims(identity, ['profile'])).toStrictEqual({
            name: 'Ada Lovelace',
            given_name: 'Ada',
            family_name: 'Lovelace',
            preferred_username: 'ada',
        });
        expect(toIdTokenClaims(getIdentity({ traits: { name: { first: 'Ada' } } }), ['profile'])).toStrictEqual({
            name: 'Ada',
            given_name: 'Ada',
        });
    });
});
