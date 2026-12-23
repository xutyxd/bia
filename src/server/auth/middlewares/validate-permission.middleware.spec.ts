import { getAuthService } from '@mocks/auth-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { ValidatePermission } from './validate-permission.middleware';

describe('ValidatePermission', () => {
    const authService = getAuthService();
    const validatePermission = new ValidatePermission(authService, getOryErrorService());
    const locals = { session: { identity: { id: 'id' } } };

    describe('ValidatePermission for', () => {
        it('should answer 403 without the permission', async () => {
            const response = getResponse(locals);
            const next = vi.fn();
            authService.can.mockResolvedValue(false);

            await validatePermission.for('clients:view').handle(getRequest(), response, next);

            expect(response.status).toHaveBeenCalledWith(403);
            expect(next).not.toHaveBeenCalled();
        });

        it('should not let in when the permission can not be checked', async () => {
            const response = getResponse(locals);
            const next = vi.fn();
            authService.can.mockRejectedValue(new Error('Keto is down'));

            await validatePermission.for('clients:view').handle(getRequest(), response, next);

            expect(response.status).toHaveBeenCalledWith(500);
            expect(next).not.toHaveBeenCalled();
        });

        it('should continue with the permission', async () => {
            const next = vi.fn();
            authService.can.mockResolvedValue(true);

            await validatePermission.for('clients:view').handle(getRequest(), getResponse(locals), next);

            expect(authService.can).toHaveBeenCalledWith('id', 'clients:view');
            expect(next).toHaveBeenCalledOnce();
        });

        it.each([
            [true, 1],
            [false, 0],
        ])('should require an administrator without a permission (%s)', async (admin, calls) => {
            const next = vi.fn();
            authService.isAdmin.mockResolvedValue(admin);

            await validatePermission.for().handle(getRequest(), getResponse(locals), next);

            expect(authService.can).not.toHaveBeenCalled();
            expect(next).toHaveBeenCalledTimes(calls);
        });
    });
});
