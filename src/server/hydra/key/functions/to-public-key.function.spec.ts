import { getHydraKey } from '@mocks/hydra.mock';

import { toPublicKey } from './to-public-key.function';

describe('toPublicKey', () => {
    it.each(['d', 'p', 'q', 'dp', 'dq', 'qi', 'k'])('should never return the private field %s', (field) => {
        const key = toPublicKey(getHydraKey());

        expect(key).not.toHaveProperty(field);
    });

    it('should not return fields it does not know', () => {
        const key = toPublicKey({ ...getHydraKey(), unknown: 'private' } as ReturnType<typeof getHydraKey>);

        expect(JSON.stringify(key)).not.toContain('private');
    });

    it('should return the public part of an RSA key', () => {
        const key = toPublicKey(getHydraKey({ x5c: ['certificate'] }));

        expect(key).toStrictEqual({
            kid: 'key-id',
            alg: 'RS256',
            use: 'sig',
            kty: 'RSA',
            crv: undefined,
            n: 'modulus',
            e: 'AQAB',
            x: undefined,
            y: undefined,
            x5c: ['certificate'],
        });
    });

    it('should return the public part of an EC key', () => {
        const key = toPublicKey({
            kid: 'ec',
            alg: 'ES256',
            use: 'sig',
            kty: 'EC',
            crv: 'P-256',
            x: 'x',
            y: 'y',
            d: 'd',
        });

        expect(key).toMatchObject({ kty: 'EC', crv: 'P-256', x: 'x', y: 'y' });
        expect(key).not.toHaveProperty('d');
    });
});
