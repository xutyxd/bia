import { OAuth2ConsentSession } from '@ory/hydra-client-fetch';

import { ConsentSession } from '../../../../package';

export function toConsentSession(session: OAuth2ConsentSession): ConsentSession {
    const client = session.consent_request?.client;

    return {
        clientId: client?.client_id as string,
        clientName: client?.client_name || undefined,
        logoUri: client?.logo_uri || undefined,
        grantedScopes: session.grant_scope || [],
        grantedAudience: session.grant_access_token_audience || [],
        handledAt: session.handled_at?.toISOString(),
        remember: session.remember === true,
        rememberFor: session.remember_for,
    };
}
