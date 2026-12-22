import { OAuth2Client } from '@ory/hydra-client-fetch';

import { OAuth2FlowClient } from '../../../../package';

/** Only what the user needs to know who asks: never its configuration */
export function toOAuth2FlowClient(client?: OAuth2Client): OAuth2FlowClient {
    return {
        clientId: client?.client_id ?? '',
        clientName: client?.client_name || undefined,
        owner: client?.owner || undefined,
        logoUri: client?.logo_uri || undefined,
        clientUri: client?.client_uri || undefined,
        policyUri: client?.policy_uri || undefined,
        tosUri: client?.tos_uri || undefined,
    };
}
