import { Session as KratosSession } from '@ory/kratos-client-fetch';

import { Session } from '../../../../package';

import { toIdentity } from '../../identity/functions/to-identity.function';

export function toSession(session: KratosSession): Session {
    return {
        id: session.id,
        active: session.active === true,
        identity: session.identity && toIdentity(session.identity),
        methods: (session.authentication_methods || []).map(({ method }) => method as string).filter(Boolean),
        aal: session.authenticator_assurance_level as Session['aal'],
        devices: (session.devices || []).map(({ ip_address, location, user_agent }) => ({
            ipAddress: ip_address,
            location,
            userAgent: user_agent,
        })),
        authenticatedAt: session.authenticated_at?.toISOString(),
        expiresAt: session.expires_at?.toISOString(),
    };
}
