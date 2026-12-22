import { CLIENT_ID, getHydraClient } from '@mocks/hydra.mock';

import { splitScope, toOAuth2Client } from './to-oauth2-client.function';

describe('splitScope', () => {
    it.each([[undefined], ['']])('should return no scopes for %j', (scope) => {
        expect(splitScope(scope)).toStrictEqual([]);
    });

    it('should split by spaces and ignore the empty ones', () => {
        expect(splitScope(' openid  offline ')).toStrictEqual(['openid', 'offline']);
    });
});

describe('toOAuth2Client', () => {
    it('should map a client with the minimum data and the defaults', () => {
        const client = toOAuth2Client({ client_id: CLIENT_ID, metadata: null });

        expect(client).toStrictEqual({
            clientId: CLIENT_ID,
            clientName: undefined,
            owner: undefined,
            logoUri: undefined,
            clientUri: undefined,
            policyUri: undefined,
            tosUri: undefined,
            grantTypes: [],
            responseTypes: [],
            tokenEndpointAuthMethod: 'client_secret_basic',
            skipConsent: false,
            redirectUris: [],
            postLogoutRedirectUris: [],
            allowedCorsOrigins: [],
            scope: [],
            audience: [],
            jwks: undefined,
            jwksUri: undefined,
            accessTokenStrategy: undefined,
            backchannelLogoutUri: undefined,
            frontchannelLogoutUri: undefined,
            metadata: {},
            createdAt: undefined,
            updatedAt: undefined,
        });
    });

    it('should not expose the secret nor the registration token', () => {
        const client = toOAuth2Client(
            getHydraClient({ client_secret: 'client-secret-value', registration_access_token: 'registration-value' }),
        );

        expect(client).not.toHaveProperty('clientSecret');
        expect(JSON.stringify(client)).not.toContain('client-secret-value');
        expect(JSON.stringify(client)).not.toContain('registration-value');
    });

    it('should ignore an empty key set', () => {
        const client = toOAuth2Client(getHydraClient({ jwks: { keys: [] } }));

        expect(client.jwks).toBeUndefined();
    });

    it('should map scopes, keys, metadata and dates', () => {
        const keys = [{ kty: 'RSA', kid: 'key-id', alg: 'RS256', use: 'sig' }];

        const client = toOAuth2Client(
            getHydraClient({ jwks: { keys }, skip_consent: true, access_token_strategy: 'jwt' }),
        );

        expect(client.scope).toStrictEqual(['reports:read', 'reports:write']);
        expect(client.jwks).toStrictEqual({ keys });
        expect(client.metadata).toStrictEqual({ team: 'edge' });
        expect(client.skipConsent).toBe(true);
        expect(client.accessTokenStrategy).toBe('jwt');
        expect(client.createdAt).toBe('2026-01-01T10:00:00.000Z');
        expect(client.updatedAt).toBe('2026-01-02T10:00:00.000Z');
    });
});
