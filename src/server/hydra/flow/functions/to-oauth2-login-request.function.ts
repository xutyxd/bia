import { OAuth2LoginRequest as HydraLoginRequest } from '@ory/hydra-client-fetch';

import { OAuth2LoginRequest } from '../../../../package';

import { toOAuth2FlowClient } from './to-oauth2-flow-client.function';

export function toOAuth2LoginRequest(request: HydraLoginRequest): OAuth2LoginRequest {
    return {
        challenge: request.challenge,
        client: toOAuth2FlowClient(request.client),
        requestedScopes: request.requested_scope || [],
        skip: request.skip,
        // Hydra sends an empty subject when it does not know the user yet
        subject: request.subject || undefined,
    };
}
