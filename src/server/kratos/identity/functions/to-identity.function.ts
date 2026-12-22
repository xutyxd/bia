import { Identity as KratosIdentity } from '@ory/kratos-client-fetch';

import { Identity } from '../../../../package';

export function toIdentity(identity: KratosIdentity): Identity {
    return {
        id: identity.id,
        schemaId: identity.schema_id,
        state: identity.state === 'inactive' ? 'inactive' : 'active',
        traits: identity.traits || {},
        addresses: (identity.verifiable_addresses || []).map(({ value, via, verified }) => ({ value, via, verified })),
        createdAt: identity.created_at?.toISOString(),
        updatedAt: identity.updated_at?.toISOString(),
    };
}
