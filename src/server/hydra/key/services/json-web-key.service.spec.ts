import { JwkApi } from '@ory/hydra-client-fetch';

import { getHydraError, getHydraKey } from '@mocks/hydra.mock';

import { JsonWebKeyService } from './json-web-key.service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('JsonWebKeyService', () => {
    const jwkApi = {
        getJsonWebKeySet: vi.fn(),
        createJsonWebKeySet: vi.fn(),
        deleteJsonWebKey: vi.fn(),
    };
    const environment = { hydraKeySets: ['hydra.openid.id-token', 'hydra.jwt.access-token'] };
    const service = new JsonWebKeyService(jwkApi as unknown as JwkApi, environment);

    describe('JsonWebKeyService listSets', () => {
        it('should fail when Hydra fails with other than 404', async () => {
            jwkApi.getJsonWebKeySet.mockRejectedValue(getHydraError(500));

            await expect(service.listSets()).rejects.toThrow();
        });

        it('should fail when Hydra can not be reached', async () => {
            jwkApi.getJsonWebKeySet.mockRejectedValue(new TypeError('fetch failed'));

            await expect(service.listSets()).rejects.toThrow('fetch failed');
        });

        it('should return no keys for a set Hydra did not create yet', async () => {
            jwkApi.getJsonWebKeySet.mockRejectedValueOnce(getHydraError(404));
            jwkApi.getJsonWebKeySet.mockResolvedValueOnce({ keys: [getHydraKey()] });

            const sets = await service.listSets();

            expect(sets[0]).toStrictEqual({ set: 'hydra.openid.id-token', keys: [] });
            expect(sets[1].keys).toHaveLength(1);
        });

        it('should return no keys when Hydra sends none', async () => {
            jwkApi.getJsonWebKeySet.mockResolvedValue({});

            const sets = await service.listSets();

            expect(sets).toStrictEqual([
                { set: 'hydra.openid.id-token', keys: [] },
                { set: 'hydra.jwt.access-token', keys: [] },
            ]);
        });

        it('should return the public keys of every set of the environment', async () => {
            jwkApi.getJsonWebKeySet.mockResolvedValue({ keys: [getHydraKey()] });

            const sets = await service.listSets();

            expect(sets.map(({ set }) => set)).toStrictEqual(environment.hydraKeySets);
            expect(sets[0].keys[0].kid).toBe('key-id');
            expect(sets[0].keys[0]).not.toHaveProperty('d');
            expect(jwkApi.getJsonWebKeySet).toHaveBeenCalledWith({ set: 'hydra.openid.id-token' });
            expect(jwkApi.getJsonWebKeySet).toHaveBeenCalledWith({ set: 'hydra.jwt.access-token' });
        });
    });

    describe('JsonWebKeyService create', () => {
        it('should fail when Hydra fails', async () => {
            jwkApi.createJsonWebKeySet.mockRejectedValue(getHydraError(400));

            await expect(service.create('hydra.openid.id-token', { alg: 'RS256', use: 'sig' })).rejects.toThrow();
        });

        it('should generate the kid when it is missing', async () => {
            jwkApi.createJsonWebKeySet.mockImplementation(async ({ createJsonWebKeySet }) => ({
                keys: [getHydraKey({ kid: createJsonWebKeySet.kid })],
            }));

            const key = await service.create('hydra.openid.id-token', { alg: 'RS256', use: 'sig' });

            expect(key.kid).toMatch(UUID);
            expect(jwkApi.createJsonWebKeySet).toHaveBeenCalledWith({
                set: 'hydra.openid.id-token',
                createJsonWebKeySet: { alg: 'RS256', use: 'sig', kid: key.kid },
            });
        });

        it('should return the new key among the ones of the set', async () => {
            jwkApi.createJsonWebKeySet.mockResolvedValue({
                keys: [getHydraKey({ kid: 'old' }), getHydraKey({ kid: 'new' })],
            });

            const key = await service.create('hydra.openid.id-token', { alg: 'RS256', use: 'sig', kid: 'new' });

            expect(key.kid).toBe('new');
            expect(key).not.toHaveProperty('d');
        });

        it('should return the first key when Hydra changes the kid', async () => {
            jwkApi.createJsonWebKeySet.mockResolvedValue({ keys: [getHydraKey({ kid: 'other' })] });

            const key = await service.create('hydra.openid.id-token', { alg: 'ES256', use: 'sig', kid: 'new' });

            expect(key.kid).toBe('other');
        });
    });

    describe('JsonWebKeyService delete', () => {
        it('should delete the key of the set', async () => {
            await service.delete('hydra.openid.id-token', 'key-id');

            expect(jwkApi.deleteJsonWebKey).toHaveBeenCalledWith({ set: 'hydra.openid.id-token', kid: 'key-id' });
        });
    });
});
