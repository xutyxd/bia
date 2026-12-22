import { JsonWebKey as HydraJsonWebKey } from '@ory/hydra-client-fetch';

import { JsonWebKey } from '../../../../package';

/**
 * Public part of a key. The admin API of Hydra also sends the private one: it is built field by field so that
 * nothing private (d, p, q, dp, dq, qi, k) can leave the server
 */
export function toPublicKey({ kid, alg, use, kty, crv, n, e, x, y, x5c }: HydraJsonWebKey): JsonWebKey {
    return { kid, alg, use, kty, crv, n, e, x, y, x5c };
}
