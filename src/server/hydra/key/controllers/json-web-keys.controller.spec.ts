import { getHydraError } from '@mocks/hydra.mock';
import { getJsonWebKeyService } from '@mocks/json-web-key-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { JsonWebKeysController } from './json-web-keys.controller';

describe('JsonWebKeysController', () => {
    const jsonWebKeyService = getJsonWebKeyService();
    const controller = new JsonWebKeysController(jsonWebKeyService, getOryErrorService());

    describe('JsonWebKeysController list', () => {
        it('should answer 500 when Hydra is down', async () => {
            const response = getResponse();
            jsonWebKeyService.listSets.mockRejectedValue(new Error('Hydra is down'));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer the sets', async () => {
            const response = getResponse();
            const sets = [{ set: 'hydra.openid.id-token', keys: [] }];
            jsonWebKeyService.listSets.mockResolvedValue(sets);

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(sets);
        });
    });

    describe('JsonWebKeysController create', () => {
        it('should answer 409 when the kid already exists', async () => {
            const response = getResponse();
            jsonWebKeyService.create.mockRejectedValue(getHydraError(409));

            await controller.create(getRequest({ params: { set: 'set' }, body: {} }), response);

            expect(response.status).toHaveBeenCalledWith(409);
        });

        it('should answer the new key', async () => {
            const response = getResponse();
            const body = { alg: 'RS256', use: 'sig' };
            jsonWebKeyService.create.mockResolvedValue({ kid: 'key-id' });

            await controller.create(getRequest({ params: { set: 'set' }, body }), response);

            expect(jsonWebKeyService.create).toHaveBeenCalledWith('set', body);
            expect(response.status).toHaveBeenCalledWith(201);
            expect(response.send).toHaveBeenCalledWith({ kid: 'key-id' });
        });
    });

    describe('JsonWebKeysController delete', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            jsonWebKeyService.delete.mockRejectedValue(getHydraError(404));

            await controller.delete(getRequest({ params: { set: 'set', kid: 'key-id' } }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should delete the key', async () => {
            const response = getResponse();

            await controller.delete(getRequest({ params: { set: 'set', kid: 'key-id' } }), response);

            expect(jsonWebKeyService.delete).toHaveBeenCalledWith('set', 'key-id');
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
