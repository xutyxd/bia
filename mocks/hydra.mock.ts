import {
    JsonWebKey,
    OAuth2Client,
    OAuth2ConsentRequest,
    OAuth2ConsentSession,
    OAuth2LoginRequest,
    OAuth2LogoutRequest,
    ResponseError,
    TrustedOAuth2JwtGrantIssuer,
} from '@ory/hydra-client-fetch';

export const CLIENT_ID = 'bia-web';
export const SUBJECT = '9f1c0b3e-6d1c-4f0e-9d57-0c3b8a6f2f10';
export const CHALLENGE = 'challenge-of-hydra';
export const TRUSTED_ISSUER_ID = '5d2e7c1a-3b4f-4a6e-8c9d-1e2f3a4b5c6d';

export function getHydraClient(overrides: Partial<OAuth2Client> = {}): OAuth2Client {
    return {
        client_id: CLIENT_ID,
        client_name: 'Edge PDF API',
        grant_types: ['client_credentials'],
        response_types: ['token'],
        token_endpoint_auth_method: 'client_secret_basic',
        scope: 'reports:read reports:write',
        audience: ['https://api.example.com'],
        redirect_uris: [],
        metadata: { team: 'edge' },
        created_at: new Date('2026-01-01T10:00:00Z'),
        updated_at: new Date('2026-01-02T10:00:00Z'),
        ...overrides,
    };
}

export function getHydraConsentSession(overrides: Partial<OAuth2ConsentSession> = {}): OAuth2ConsentSession {
    return {
        consent_request: {
            challenge: 'challenge',
            client: { client_id: CLIENT_ID, client_name: 'Edge PDF API', logo_uri: 'https://example.com/logo.png' },
        },
        grant_scope: ['openid', 'offline'],
        grant_access_token_audience: ['https://api.example.com'],
        handled_at: new Date('2026-01-01T10:00:00Z'),
        remember: true,
        remember_for: 0,
        ...overrides,
    };
}

export function getHydraTrustedIssuer(
    overrides: Partial<TrustedOAuth2JwtGrantIssuer> = {},
): TrustedOAuth2JwtGrantIssuer {
    return {
        id: TRUSTED_ISSUER_ID,
        issuer: 'https://issuer.example.com',
        subject: 'ada@example.com',
        allow_any_subject: false,
        scope: ['reports:read'],
        expires_at: new Date('2027-01-01T10:00:00Z'),
        created_at: new Date('2026-01-01T10:00:00Z'),
        public_key: { set: 'https://issuer.example.com', kid: 'issuer-key' },
        ...overrides,
    };
}

/** What the admin API of Hydra sends for a key: also its private part */
export function getHydraKey(overrides: Partial<JsonWebKey> = {}): JsonWebKey {
    return {
        kid: 'key-id',
        alg: 'RS256',
        use: 'sig',
        kty: 'RSA',
        n: 'modulus',
        e: 'AQAB',
        d: 'private-exponent',
        p: 'first-prime',
        q: 'second-prime',
        dp: 'first-exponent',
        dq: 'second-exponent',
        qi: 'coefficient',
        k: 'symmetric',
        ...overrides,
    };
}

/** Error thrown by the Hydra client when the answer is not ok: Hydra answers `{ error, error_description }` */
export function getHydraError(status: number, description = 'Hydra error') {
    return new ResponseError(
        new Response(JSON.stringify({ error: 'error', error_description: description }), { status }),
    );
}

/** Client of an OAuth2 flow, with the fields the user sees */
export function getHydraFlowClient(overrides: Partial<OAuth2Client> = {}): OAuth2Client {
    return getHydraClient({
        client_id: 'portal',
        client_name: 'Portal',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        redirect_uris: ['https://portal.example.com/callback'],
        logo_uri: 'https://portal.example.com/logo.png',
        policy_uri: 'https://portal.example.com/privacy',
        tos_uri: 'https://portal.example.com/terms',
        client_uri: 'https://portal.example.com',
        skip_consent: false,
        ...overrides,
    });
}

export function getHydraLoginRequest(overrides: Partial<OAuth2LoginRequest> = {}): OAuth2LoginRequest {
    return {
        challenge: CHALLENGE,
        client: getHydraFlowClient(),
        request_url: 'http://localhost:4444/oauth2/auth?client_id=portal&scope=openid',
        requested_scope: ['openid', 'email'],
        requested_access_token_audience: [],
        skip: false,
        subject: '',
        ...overrides,
    };
}

export function getHydraConsentRequest(overrides: Partial<OAuth2ConsentRequest> = {}): OAuth2ConsentRequest {
    return {
        challenge: CHALLENGE,
        client: getHydraFlowClient(),
        requested_scope: ['openid', 'email', 'offline_access'],
        requested_access_token_audience: ['https://api.example.com'],
        skip: false,
        subject: SUBJECT,
        ...overrides,
    };
}

export function getHydraLogoutRequest(overrides: Partial<OAuth2LogoutRequest> = {}): OAuth2LogoutRequest {
    return {
        challenge: CHALLENGE,
        client: getHydraFlowClient(),
        rp_initiated: true,
        subject: SUBJECT,
        sid: 'sid',
        ...overrides,
    };
}

/** What Hydra answers for a request that was already accepted or rejected */
export function getHydraHandledError(redirectTo?: string) {
    return new ResponseError(
        new Response(JSON.stringify(redirectTo ? { redirect_to: redirectTo } : {}), { status: 410 }),
    );
}
