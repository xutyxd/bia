import { getIdentityService } from '@mocks/identity-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { IIdentityController } from '../interfaces';

import { IdentitiesController } from './identities.controller';

describe('IdentitiesController', () => {
    const identityService = getIdentityService();
    const identityController = {} as IIdentityController;
    const controller = new IdentitiesController(identityService, identityController, getOryErrorService());

    describe('IdentitiesController instance', () => {
        it('should nest the controller of one identity', () => {
            expect(controller.subControllers).toStrictEqual([identityController]);
        });
    });

    describe('IdentitiesController list', () => {
        it('should answer the error of Kratos', async () => {
            const response = getResponse();
            identityService.list.mockRejectedValue(getOryError(400));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer a page', async () => {
            const response = getResponse();
            const page = { data: [], nextPageToken: 'next' };
            identityService.list.mockResolvedValue(page);

            await controller.list(getRequest({ query: { search: 'ada' } }), response);

            expect(identityService.list).toHaveBeenCalledWith({ search: 'ada' });
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(page);
        });
    });

    describe('IdentitiesController create', () => {
        it('should answer 409 when it already exists', async () => {
            const response = getResponse();
            identityService.create.mockRejectedValue(getOryError(409));

            await controller.create(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(409);
        });

        it('should answer the new identity', async () => {
            const response = getResponse();
            const body = { schemaId: 'default', traits: {} };
            identityService.create.mockResolvedValue({ id: 'id' });

            await controller.create(getRequest({ body }), response);

            expect(identityService.create).toHaveBeenCalledWith(body);
            expect(response.status).toHaveBeenCalledWith(201);
            expect(response.send).toHaveBeenCalledWith({ id: 'id' });
        });
    });
});
