import { CLIENT_ID, getHydraError } from '@mocks/hydra.mock';
import { getOAuth2ClientService } from '@mocks/oauth2-client-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { IOAuth2ClientController } from '../interfaces';

import { OAuth2ClientsController } from './oauth2-clients.controller';

describe('OAuth2ClientsController', () => {
    const oauth2ClientService = getOAuth2ClientService();
    const oauth2ClientController = {} as IOAuth2ClientController;
    const controller = new OAuth2ClientsController(oauth2ClientService, oauth2ClientController, getOryErrorService());

    describe('OAuth2ClientsController instance', () => {
        it('should nest the controller of one client', () => {
            expect(controller.subControllers).toStrictEqual([oauth2ClientController]);
        });
    });

    describe('OAuth2ClientsController list', () => {
        it('should answer 500 when Hydra is down', async () => {
            const response = getResponse();
            oauth2ClientService.list.mockRejectedValue(new Error('Hydra is down'));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer a page', async () => {
            const response = getResponse();
            const page = { data: [], nextPageToken: 'next' };
            oauth2ClientService.list.mockResolvedValue(page);

            await controller.list(getRequest({ query: { owner: 'edge' } }), response);

            expect(oauth2ClientService.list).toHaveBeenCalledWith({ owner: 'edge' });
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(page);
        });
    });

    describe('OAuth2ClientsController create', () => {
        it('should answer 400 when Hydra rejects the client', async () => {
            const response = getResponse();
            oauth2ClientService.create.mockRejectedValue(getHydraError(400, 'redirect_uris is invalid'));

            await controller.create(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer 409 when it already exists', async () => {
            const response = getResponse();
            oauth2ClientService.create.mockRejectedValue(getHydraError(409));

            await controller.create(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(409);
        });

        it('should answer the new client with its secret', async () => {
            const response = getResponse();
            const body = { clientId: CLIENT_ID, grantTypes: ['client_credentials'] };
            const created = { client: { clientId: CLIENT_ID }, clientSecret: 'secret' };
            oauth2ClientService.create.mockResolvedValue(created);

            await controller.create(getRequest({ body }), response);

            expect(oauth2ClientService.create).toHaveBeenCalledWith(body);
            expect(response.status).toHaveBeenCalledWith(201);
            expect(response.send).toHaveBeenCalledWith(created);
        });
    });
});
