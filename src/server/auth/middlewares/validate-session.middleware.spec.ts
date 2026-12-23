import { getAuthService } from '@mocks/auth-service.mock';
import { getSession } from '@mocks/identity.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { ValidateSession } from './validate-session.middleware';

describe('ValidateSession', () => {
    const authService = getAuthService();
    const middleware = new ValidateSession(authService, getOryErrorService());

    describe('ValidateSession handle', () => {
        it('should answer 401 without session', async () => {
            const response = getResponse();
            const next = vi.fn();
            authService.session.mockResolvedValue(undefined);

            await middleware.handle(getRequest(), response, next);

            expect(response.status).toHaveBeenCalledWith(401);
            expect(next).not.toHaveBeenCalled();
        });

        it('should answer 500 when the session can not be checked', async () => {
            const response = getResponse();
            const next = vi.fn();
            authService.session.mockRejectedValue(new Error('Kratos is down'));

            await middleware.handle(getRequest(), response, next);

            expect(response.status).toHaveBeenCalledWith(500);
            expect(next).not.toHaveBeenCalled();
        });

        it('should continue and share the session', async () => {
            const response = getResponse();
            const next = vi.fn();
            const session = getSession();
            authService.session.mockResolvedValue(session);

            await middleware.handle(getRequest({ headers: { cookie: 'cookie' } }), response, next);

            expect(authService.session).toHaveBeenCalledWith('cookie');
            expect(response.locals['session']).toBe(session);
            expect(next).toHaveBeenCalledOnce();
        });
    });
});
