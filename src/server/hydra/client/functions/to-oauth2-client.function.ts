import { OAuth2Client as HydraClient } from '@ory/hydra-client-fetch';

import { OAuth2Client } from '../../../../package';

/** Hydra keeps scopes as one string separated by spaces */
export const splitScope = (scope?: string) => (scope || '').split(' ').filter(Boolean);

/** Without secrets: Hydra only sends the secret when it is created, and the registration token is not ours */
export function toOAuth2Client(client: HydraClient): OAuth2Client {
    return {
        clientId: client.client_id as string,
        clientName: client.client_name || undefined,
        owner: client.owner || undefined,
        logoUri: client.logo_uri || undefined,
        clientUri: client.client_uri || undefined,
        policyUri: client.policy_uri || undefined,
        tosUri: client.tos_uri || undefined,
        grantTypes: (client.grant_types || []) as OAuth2Client['grantTypes'],
        responseTypes: (client.response_types || []) as OAuth2Client['responseTypes'],
        tokenEndpointAuthMethod: (client.token_endpoint_auth_method ||
            'client_secret_basic') as OAuth2Client['tokenEndpointAuthMethod'],
        skipConsent: client.skip_consent === true,
        redirectUris: client.redirect_uris || [],
        postLogoutRedirectUris: client.post_logout_redirect_uris || [],
        allowedCorsOrigins: client.allowed_cors_origins || [],
        scope: splitScope(client.scope),
        audience: client.audience || [],
        jwks: client.jwks?.keys?.length
            ? { keys: client.jwks.keys as unknown as Record<string, unknown>[] }
            : undefined,
        jwksUri: client.jwks_uri || undefined,
        accessTokenStrategy: (client.access_token_strategy || undefined) as OAuth2Client['accessTokenStrategy'],
        backchannelLogoutUri: client.backchannel_logout_uri || undefined,
        frontchannelLogoutUri: client.frontchannel_logout_uri || undefined,
        metadata: (client.metadata as Record<string, unknown> | null) || {},
        createdAt: client.created_at?.toISOString(),
        updatedAt: client.updated_at?.toISOString(),
    };
}
