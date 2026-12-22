import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';
import { getSessionService } from '@mocks/session-service.mock';

import { ISessionController } from '../interfaces';

import { SessionsController } from './sessions.controller';

describe('SessionsController', () => {
    const sessionService = getSessionService();
    const controller = new SessionsController(sessionService, {} as ISessionController, getOryErrorService());

    describe('SessionsController list', () => {
        it('should answer 500 when Kratos is down', async () => {
            const response = getResponse();
            sessionService.list.mockRejectedValue(new Error('Kratos is down'));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer a page', async () => {
            const response = getResponse();
            sessionService.list.mockResolvedValue({ data: [] });

            await controller.list(getRequest({ query: { active: 'true' } }), response);

            expect(sessionService.list).toHaveBeenCalledWith({ active: 'true' });
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ data: [] });
        });
    });
});
