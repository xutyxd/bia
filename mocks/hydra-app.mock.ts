import {
    ConsentSession,
    IntrospectedToken,
    JsonWebKey,
    JsonWebKeySet,
    OAuth2Client,
    TrustedJwtIssuer,
} from '../src/package';

/** Id of an identity, as Hydra knows the users */
export const HYDRA_SUBJECT = '097034f5-fcda-4a80-8b9d-d4d303f56c9f';

/** What the API answers for a client (not what Hydra answers: that is in hydra.mock.ts) */
export function getOAuth2Client(overrides: Partial<OAuth2Client> = {}): OAuth2Client {
    return {
        clientId: 'portal',
        clientName: 'Portal',
        owner: 'energy',
        grantTypes: ['client_credentials'],
        responseTypes: ['token'],
        tokenEndpointAuthMethod: 'client_secret_basic',
        skipConsent: false,
        redirectUris: [],
        postLogoutRedirectUris: [],
        allowedCorsOrigins: [],
        scope: ['reports:read'],
        audience: [],
        metadata: {},
        createdAt: '2026-01-01T10:00:00.000Z',
        updatedAt: '2026-01-02T10:00:00.000Z',
        ...overrides,
    };
}

export function getConsentSession(overrides: Partial<ConsentSession> = {}): ConsentSession {
    return {
        clientId: 'portal',
        clientName: 'Portal',
        logoUri: 'https://portal.test/logo.png',
        grantedScopes: ['openid', 'offline'],
        grantedAudience: ['https://api.test'],
        handledAt: '2026-01-01T10:00:00.000Z',
        remember: true,
        rememberFor: 0,
        ...overrides,
    };
}

export function getJsonWebKey(overrides: Partial<JsonWebKey> = {}): JsonWebKey {
    return { kid: 'key-id', alg: 'ES256', use: 'sig', kty: 'EC', crv: 'P-256', x: 'x', y: 'y', ...overrides };
}

export function getJsonWebKeySet(overrides: Partial<JsonWebKeySet> = {}): JsonWebKeySet {
    return { set: 'hydra.openid.id-token', keys: [getJsonWebKey()], ...overrides };
}

export function getTrustedJwtIssuer(overrides: Partial<TrustedJwtIssuer> = {}): TrustedJwtIssuer {
    return {
        id: 'trusted-id',
        issuer: 'https://idp.test',
        subject: 'robot',
        allowAnySubject: false,
        scope: ['reports:read'],
        expiresAt: '2027-01-01T10:00:00.000Z',
        createdAt: '2026-01-01T10:00:00.000Z',
        publicKey: { set: 'https://idp.test', kid: 'idp-key' },
        ...overrides,
    };
}

export function getIntrospectedToken(overrides: Partial<IntrospectedToken> = {}): IntrospectedToken {
    return {
        active: true,
        subject: 'robot',
        clientId: 'portal',
        scope: ['openid', 'reports:read'],
        audience: ['https://api.test'],
        issuer: 'https://auth.test',
        tokenType: 'Bearer',
        tokenUse: 'access_token',
        expiresAt: '2026-01-01T11:00:00.000Z',
        issuedAt: '2026-01-01T10:00:00.000Z',
        ext: { team: 'energy' },
        ...overrides,
    };
}
