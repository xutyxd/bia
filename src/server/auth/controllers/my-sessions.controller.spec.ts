import { getSession } from '@mocks/identity.mock';
import { getMySessionService } from '@mocks/my-session-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { MySessionsController } from './my-sessions.controller';

describe('MySessionsController', () => {
    const mySessionService = getMySessionService();
    const controller = new MySessionsController(mySessionService, getOryErrorService());
    const request = getRequest({ headers: { cookie: 'cookie' }, params: { sessionId: 'other' } });

    describe('MySessionsController list', () => {
        it('should answer 500 when Kratos is down', async () => {
            const response = getResponse({ session: getSession() });
            mySessionService.listOthers.mockRejectedValue(new Error('Kratos is down'));

            await controller.list(request, response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should tell the session of the request from the others', async () => {
            const response = getResponse({ session: getSession() });
            const { identity: _identity, ...current } = getSession();
            const others = [getSession({ id: 'other', identity: undefined })];
            mySessionService.listOthers.mockResolvedValue(others);

            await controller.list(request, response);

            expect(mySessionService.listOthers).toHaveBeenCalledWith('cookie');
            expect(response.send).toHaveBeenCalledWith({ current, others });
        });
    });

    describe('MySessionsController revokeOthers', () => {
        it('should answer 500 when Kratos is down', async () => {
            const response = getResponse();
            mySessionService.revokeOthers.mockRejectedValue(new Error('Kratos is down'));

            await controller.revokeOthers(request, response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should revoke them', async () => {
            const response = getResponse();

            await controller.revokeOthers(request, response);

            expect(mySessionService.revokeOthers).toHaveBeenCalledWith('cookie');
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });

    describe('MySessionsController revoke', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            mySessionService.revoke.mockRejectedValue(getOryError(404));

            await controller.revoke(request, response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should revoke it', async () => {
            const response = getResponse();

            await controller.revoke(request, response);

            expect(mySessionService.revoke).toHaveBeenCalledWith('other', 'cookie');
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
