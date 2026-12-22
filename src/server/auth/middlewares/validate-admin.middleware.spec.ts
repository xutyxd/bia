import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { ValidateAdmin } from './validate-admin.middleware';

describe('ValidateAdmin', () => {
    const authService = { session: vi.fn(), isAdmin: vi.fn() };
    const middleware = new ValidateAdmin(authService, getOryErrorService());
    const locals = { session: { identity: { id: 'id' } } };

    describe('ValidateAdmin handle', () => {
        it('should answer 403 without the permission', async () => {
            const response = getResponse(locals);
            const next = vi.fn();
            authService.isAdmin.mockResolvedValue(false);

            await middleware.handle(getRequest(), response, next);

            expect(response.status).toHaveBeenCalledWith(403);
            expect(next).not.toHaveBeenCalled();
        });

        it('should not let in when the permission can not be checked', async () => {
            const response = getResponse(locals);
            const next = vi.fn();
            authService.isAdmin.mockRejectedValue(new Error('Keto is down'));

            await middleware.handle(getRequest(), response, next);

            expect(response.status).toHaveBeenCalledWith(500);
            expect(next).not.toHaveBeenCalled();
        });

        it('should continue with the permission', async () => {
            const next = vi.fn();
            authService.isAdmin.mockResolvedValue(true);

            await middleware.handle(getRequest(), getResponse(locals), next);

            expect(authService.isAdmin).toHaveBeenCalledWith('id');
            expect(next).toHaveBeenCalledOnce();
        });
    });
});
