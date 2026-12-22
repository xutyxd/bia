import { JsonWebKeySet, OAuth2Client as HydraClient } from '@ory/hydra-client-fetch';

import { OAuth2ClientInput } from '../../../../package';

/** Configuration of a client as Hydra wants it. Empty texts are sent as missing: what is missing takes the default of Hydra */
export function toHydraClient(input: OAuth2ClientInput): HydraClient {
    return {
        client_id: input.clientId,
        client_name: input.clientName || undefined,
        owner: input.owner || undefined,
        logo_uri: input.logoUri || undefined,
        client_uri: input.clientUri || undefined,
        policy_uri: input.policyUri || undefined,
        tos_uri: input.tosUri || undefined,
        grant_types: input.grantTypes,
        response_types: input.responseTypes,
        token_endpoint_auth_method: input.tokenEndpointAuthMethod,
        skip_consent: input.skipConsent,
        redirect_uris: input.redirectUris,
        post_logout_redirect_uris: input.postLogoutRedirectUris,
        allowed_cors_origins: input.allowedCorsOrigins,
        scope: input.scope?.join(' '),
        audience: input.audience,
        jwks: input.jwks as unknown as JsonWebKeySet | undefined,
        jwks_uri: input.jwksUri || undefined,
        access_token_strategy: input.accessTokenStrategy,
        backchannel_logout_uri: input.backchannelLogoutUri || undefined,
        frontchannel_logout_uri: input.frontchannelLogoutUri || undefined,
        metadata: input.metadata,
    };
}
