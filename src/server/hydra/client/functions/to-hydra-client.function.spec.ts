import { CLIENT_ID } from '@mocks/hydra.mock';

import { toHydraClient } from './to-hydra-client.function';

describe('toHydraClient', () => {
    it('should leave missing what is not sent, so Hydra takes its default', () => {
        const client = toHydraClient({});

        expect(Object.values(client).every((value) => value === undefined)).toBe(true);
        expect(client.scope).toBeUndefined();
    });

    it('should send empty texts as missing', () => {
        const client = toHydraClient({
            clientName: '',
            owner: '',
            logoUri: '',
            clientUri: '',
            policyUri: '',
            tosUri: '',
            jwksUri: '',
            backchannelLogoutUri: '',
            frontchannelLogoutUri: '',
        });

        expect(Object.values(client).every((value) => value === undefined)).toBe(true);
    });

    it('should join the scopes with spaces', () => {
        const client = toHydraClient({ scope: ['openid', 'offline', 'reports:read'] });

        expect(client.scope).toBe('openid offline reports:read');
    });

    it('should map every field and pass metadata through', () => {
        const metadata = { team: 'edge', tags: ['pdf'] };
        const jwks = { keys: [{ kty: 'RSA', kid: 'key-id', n: 'modulus', e: 'AQAB' }] };

        const client = toHydraClient({
            clientId: CLIENT_ID,
            clientName: 'Edge PDF API',
            owner: 'edge',
            logoUri: 'https://example.com/logo.png',
            clientUri: 'https://example.com',
            policyUri: 'https://example.com/policy',
            tosUri: 'https://example.com/tos',
            grantTypes: ['authorization_code', 'refresh_token'],
            responseTypes: ['code'],
            tokenEndpointAuthMethod: 'private_key_jwt',
            skipConsent: true,
            redirectUris: ['https://example.com/callback'],
            postLogoutRedirectUris: ['https://example.com/logout'],
            allowedCorsOrigins: ['https://example.com'],
            scope: ['openid'],
            audience: ['https://api.example.com'],
            jwks,
            jwksUri: 'https://example.com/jwks.json',
            accessTokenStrategy: 'jwt',
            backchannelLogoutUri: 'https://example.com/back',
            frontchannelLogoutUri: 'https://example.com/front',
            metadata,
        });

        expect(client).toStrictEqual({
            client_id: CLIENT_ID,
            client_name: 'Edge PDF API',
            owner: 'edge',
            logo_uri: 'https://example.com/logo.png',
            client_uri: 'https://example.com',
            policy_uri: 'https://example.com/policy',
            tos_uri: 'https://example.com/tos',
            grant_types: ['authorization_code', 'refresh_token'],
            response_types: ['code'],
            token_endpoint_auth_method: 'private_key_jwt',
            skip_consent: true,
            redirect_uris: ['https://example.com/callback'],
            post_logout_redirect_uris: ['https://example.com/logout'],
            allowed_cors_origins: ['https://example.com'],
            scope: 'openid',
            audience: ['https://api.example.com'],
            jwks,
            jwks_uri: 'https://example.com/jwks.json',
            access_token_strategy: 'jwt',
            backchannel_logout_uri: 'https://example.com/back',
            frontchannel_logout_uri: 'https://example.com/front',
            metadata,
        });
        expect(client.metadata).toBe(metadata);
    });
});
