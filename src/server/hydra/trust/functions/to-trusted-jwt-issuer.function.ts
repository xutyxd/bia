import { TrustedOAuth2JwtGrantIssuer } from '@ory/hydra-client-fetch';

import { TrustedJwtIssuer } from '../../../../package';

export function toTrustedJwtIssuer(issuer: TrustedOAuth2JwtGrantIssuer): TrustedJwtIssuer {
    return {
        id: issuer.id as string,
        issuer: issuer.issuer as string,
        subject: issuer.subject || undefined,
        allowAnySubject: issuer.allow_any_subject === true,
        scope: issuer.scope || [],
        expiresAt: issuer.expires_at?.toISOString(),
        createdAt: issuer.created_at?.toISOString(),
        publicKey: issuer.public_key && { set: issuer.public_key.set, kid: issuer.public_key.kid },
    };
}
