import { getAuthService, getCurrentSession } from '@mocks/auth-service.mock';
import { getLoggerService } from '@mocks/logger-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { ValidateAdminPage } from './validate-admin-page.middleware';

describe('ValidateAdminPage', () => {
    const authService = getAuthService();
    const middleware = new ValidateAdminPage({ publicUrl: 'https://auth.test' }, getLoggerService(), authService);
    const request = getRequest({ headers: { cookie: 'session=1' }, originalUrl: '/guides/keto.html' });
    const session = getCurrentSession();

    async function run() {
        const response = getResponse();
        const next = vi.fn();
        await middleware.handle(request, response, next);

        return { response, next };
    }

    describe('ValidateAdminPage handle', () => {
        it('should ask to log in and come back without a session', async () => {
            authService.session.mockResolvedValue(undefined);

            const { response, next } = await run();

            expect(response.header).toHaveBeenCalledWith(
                'Location',
                '/login?return_to=https%3A%2F%2Fauth.test%2Fguides%2Fketo.html',
            );
            expect(authService.isAdmin).not.toHaveBeenCalled();
            expect(next).not.toHaveBeenCalled();
        });

        it('should not let in without the permission', async () => {
            authService.session.mockResolvedValue(session);
            authService.isAdmin.mockResolvedValue(false);

            const { response, next } = await run();

            expect(response.header).toHaveBeenCalledWith('Location', '/forbidden');
            expect(next).not.toHaveBeenCalled();
        });

        it('should not let in when the permission can not be checked', async () => {
            authService.session.mockResolvedValue(session);
            authService.isAdmin.mockRejectedValue(new Error('Keto is down'));

            const { response, next } = await run();

            expect(response.header).toHaveBeenCalledWith('Location', '/error');
            expect(next).not.toHaveBeenCalled();
        });

        it('should continue with the permission', async () => {
            authService.session.mockResolvedValue(session);
            authService.isAdmin.mockResolvedValue(true);

            const { response, next } = await run();

            expect(authService.session).toHaveBeenCalledWith('session=1');
            expect(authService.isAdmin).toHaveBeenCalledWith(session.identity.id);
            expect(response.header).not.toHaveBeenCalled();
            expect(next).toHaveBeenCalledOnce();
        });
    });
});
