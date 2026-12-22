import { OAuth2LogoutRequest as HydraLogoutRequest } from '@ory/hydra-client-fetch';

import { OAuth2LogoutRequest } from '../../../../package';

import { toOAuth2FlowClient } from './to-oauth2-flow-client.function';

export function toOAuth2LogoutRequest(request: HydraLogoutRequest): OAuth2LogoutRequest {
    return {
        challenge: request.challenge ?? '',
        client: request.client && toOAuth2FlowClient(request.client),
        subject: request.subject || undefined,
        rpInitiated: request.rp_initiated === true,
    };
}
