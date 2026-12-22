import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';
import { getSessionService } from '@mocks/session-service.mock';

import { IdentitySessionsController } from './identity-sessions.controller';

describe('IdentitySessionsController', () => {
    const sessionService = getSessionService();
    const controller = new IdentitySessionsController(sessionService, getOryErrorService());
    const request = getRequest({ params: { identityId: 'user' }, query: { pageToken: 'token' } });

    describe('IdentitySessionsController list', () => {
        it('should answer 404 when the identity does not exist', async () => {
            const response = getResponse();
            sessionService.listByIdentity.mockRejectedValue(getOryError(404));

            await controller.list(request, response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer its sessions', async () => {
            const response = getResponse();
            sessionService.listByIdentity.mockResolvedValue({ data: [] });

            await controller.list(request, response);

            expect(sessionService.listByIdentity).toHaveBeenCalledWith('user', 'token');
            expect(response.send).toHaveBeenCalledWith({ data: [] });
        });
    });

    describe('IdentitySessionsController revoke', () => {
        it('should answer 404 when the identity does not exist', async () => {
            const response = getResponse();
            sessionService.revokeByIdentity.mockRejectedValue(getOryError(404));

            await controller.revoke(request, response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should revoke all its sessions', async () => {
            const response = getResponse();

            await controller.revoke(request, response);

            expect(sessionService.revokeByIdentity).toHaveBeenCalledWith('user');
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
