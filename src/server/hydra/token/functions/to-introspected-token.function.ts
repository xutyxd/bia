import { IntrospectedOAuth2Token } from '@ory/hydra-client-fetch';

import { IntrospectedToken } from '../../../../package';

import { splitScope } from '../../client/functions/to-oauth2-client.function';

/** Seconds since 1970, as OAuth2 sends dates */
const toDate = (seconds?: number) => (seconds ? new Date(seconds * 1000).toISOString() : undefined);

export function toIntrospectedToken(token: IntrospectedOAuth2Token): IntrospectedToken {
    if (!token.active) {
        // Nothing else is told about a token that is not active
        return { active: false };
    }

    return {
        active: true,
        subject: token.sub,
        clientId: token.client_id,
        scope: splitScope(token.scope),
        audience: token.aud,
        issuer: token.iss,
        tokenType: token.token_type,
        tokenUse: token.token_use,
        username: token.username,
        expiresAt: toDate(token.exp),
        issuedAt: toDate(token.iat),
        notBefore: toDate(token.nbf),
        ext: token.ext as Record<string, unknown> | undefined,
    };
}
