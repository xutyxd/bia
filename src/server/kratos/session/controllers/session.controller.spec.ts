import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';
import { getSessionService } from '@mocks/session-service.mock';

import { SessionController } from './session.controller';

describe('SessionController', () => {
    const sessionService = getSessionService();
    const controller = new SessionController(sessionService, getOryErrorService());
    const request = getRequest({ params: { sessionId: 'session' } });

    describe('SessionController revoke', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            sessionService.revoke.mockRejectedValue(getOryError(404));

            await controller.revoke(request, response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should revoke the session', async () => {
            const response = getResponse();

            await controller.revoke(request, response);

            expect(sessionService.revoke).toHaveBeenCalledWith('session');
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
