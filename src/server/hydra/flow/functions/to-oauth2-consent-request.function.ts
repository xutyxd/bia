import { OAuth2ConsentRequest as HydraConsentRequest } from '@ory/hydra-client-fetch';

import { OAuth2ConsentRequest } from '../../../../package';

import { toOAuth2FlowClient } from './to-oauth2-flow-client.function';

export function toOAuth2ConsentRequest(request: HydraConsentRequest): OAuth2ConsentRequest {
    return {
        challenge: request.challenge,
        client: toOAuth2FlowClient(request.client),
        requestedScopes: request.requested_scope || [],
        requestedAudience: request.requested_access_token_audience || [],
        subject: request.subject ?? '',
        // Already granted before, or a first party client that does not ask
        skip: request.skip === true || request.client?.skip_consent === true,
    };
}
