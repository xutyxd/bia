import { getAuthService } from '@mocks/auth-service.mock';
import { getMe, getSession } from '@mocks/identity.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { IMySessionsController } from '../interfaces';

import { MeController } from './me.controller';

describe('MeController', () => {
    const authService = getAuthService();
    const validateOrigin = { handle: vi.fn() };
    const validateSession = { handle: vi.fn() };
    const mySessionsController = {} as IMySessionsController;

    const controller = new MeController(
        authService,
        validateOrigin,
        validateSession,
        mySessionsController,
        getOryErrorService(),
    );

    describe('MeController instance', () => {
        it('should require a session and a known origin, also for the sessions', () => {
            expect(controller.middlewares.before).toStrictEqual([validateOrigin, validateSession]);
            expect(controller.subControllers).toStrictEqual([mySessionsController]);
        });
    });

    describe('MeController get', () => {
        it('should answer 500 when the permission can not be checked', async () => {
            const response = getResponse({ session: getSession() });
            authService.permissions.mockRejectedValue(new Error('Keto is down'));

            await controller.get(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer the identity and what it can do', async () => {
            const response = getResponse({ session: getSession() });
            authService.permissions.mockResolvedValue({ admin: false, permissions: ['clients:view'] });

            await controller.get(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(getMe({ permissions: ['clients:view'] }));
        });
    });
});
