import { GrantType, JsonWebKeyCreate, ResponseType, TokenEndpointAuthMethod } from '@package';

export const GRANT_TYPES: readonly GrantType[] = [
    'authorization_code',
    'refresh_token',
    'client_credentials',
    'implicit',
    'urn:ietf:params:oauth:grant-type:jwt-bearer',
];

export const RESPONSE_TYPES: readonly ResponseType[] = ['code', 'id_token', 'token'];

export const AUTH_METHODS: readonly TokenEndpointAuthMethod[] = [
    'client_secret_basic',
    'client_secret_post',
    'private_key_jwt',
    'none',
];

/** Asymmetric only: the public part of a key can be shown */
export const KEY_ALGORITHMS: readonly JsonWebKeyCreate['alg'][] = ['RS256', 'RS512', 'ES256', 'ES512', 'EdDSA'];

/** Scopes of OpenID Connect and Hydra */
export const USUAL_SCOPES: readonly string[] = ['openid', 'offline_access', 'offline', 'email', 'profile'];
