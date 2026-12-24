import { CLIENT_ID, getHydraError } from '@mocks/hydra.mock';
import { getOAuth2ClientService } from '@mocks/oauth2-client-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { OAuth2ClientController } from './oauth2-client.controller';

describe('OAuth2ClientController', () => {
    const oauth2ClientService = getOAuth2ClientService();
    const controller = new OAuth2ClientController(oauth2ClientService, getOryErrorService());
    const params = { clientId: CLIENT_ID };

    describe('OAuth2ClientController get', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            oauth2ClientService.get.mockRejectedValue(getHydraError(404));

            await controller.get(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the client', async () => {
            const response = getResponse();
            oauth2ClientService.get.mockResolvedValue({ clientId: CLIENT_ID });

            await controller.get(getRequest({ params }), response);

            expect(oauth2ClientService.get).toHaveBeenCalledWith(CLIENT_ID);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ clientId: CLIENT_ID });
        });
    });

    describe('OAuth2ClientController update', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            oauth2ClientService.update.mockRejectedValue(getHydraError(404));

            await controller.update(getRequest({ params, body: {} }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer 400 when Hydra rejects the client', async () => {
            const response = getResponse();
            oauth2ClientService.update.mockRejectedValue(getHydraError(400));

            await controller.update(getRequest({ params, body: {} }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should update the client of the path, never the one of the body', async () => {
            const response = getResponse();
            oauth2ClientService.get.mockResolvedValue({ clientId: CLIENT_ID, clientName: 'Name' });
            oauth2ClientService.update.mockResolvedValue({ clientId: CLIENT_ID, clientName: 'Renamed' });

            await controller.update(
                getRequest({ params, body: { clientId: 'other', clientName: 'Renamed' } }),
                response,
            );

            expect(oauth2ClientService.update).toHaveBeenCalledWith(CLIENT_ID, { clientName: 'Renamed' });
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ clientId: CLIENT_ID, clientName: 'Renamed' });
            expect(response.locals['audit']).toStrictEqual([{ changed: 'clientName' }]);
        });
    });

    describe('OAuth2ClientController delete', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            oauth2ClientService.delete.mockRejectedValue(getHydraError(404));

            await controller.delete(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should delete the client', async () => {
            const response = getResponse();

            await controller.delete(getRequest({ params }), response);

            expect(oauth2ClientService.delete).toHaveBeenCalledWith(CLIENT_ID);
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });

    describe('OAuth2ClientController rotateSecret', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            oauth2ClientService.rotateSecret.mockRejectedValue(getHydraError(404));

            await controller.rotateSecret(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the new secret', async () => {
            const response = getResponse();
            oauth2ClientService.rotateSecret.mockResolvedValue({ clientSecret: 'secret' });

            await controller.rotateSecret(getRequest({ params }), response);

            expect(oauth2ClientService.rotateSecret).toHaveBeenCalledWith(CLIENT_ID);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ clientSecret: 'secret' });
        });
    });

    describe('OAuth2ClientController revokeTokens', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            oauth2ClientService.revokeTokens.mockRejectedValue(getHydraError(404));

            await controller.revokeTokens(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should revoke the tokens of the client', async () => {
            const response = getResponse();

            await controller.revokeTokens(getRequest({ params }), response);

            expect(oauth2ClientService.revokeTokens).toHaveBeenCalledWith(CLIENT_ID);
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
