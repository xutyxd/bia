import { getAuthService } from '@mocks/auth-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { ValidateTarget } from './validate-target.middleware';

describe('ValidateTarget', () => {
    const authService = getAuthService();
    const middleware = new ValidateTarget(authService, getOryErrorService());
    const locals = { session: { identity: { id: 'me' } } };
    const request = getRequest({ params: { identityId: 'other' } });

    describe('ValidateTarget handle', () => {
        it('should answer 403 when the identity can do more', async () => {
            const response = getResponse(locals);
            const next = vi.fn();
            authService.covers.mockResolvedValue(false);

            await middleware.handle(request, response, next);

            expect(authService.covers).toHaveBeenCalledWith('me', 'other');
            expect(response.status).toHaveBeenCalledWith(403);
            expect(next).not.toHaveBeenCalled();
        });

        it('should not let in when it can not be checked', async () => {
            const response = getResponse(locals);
            const next = vi.fn();
            authService.covers.mockRejectedValue(new Error('Keto is down'));

            await middleware.handle(request, response, next);

            expect(response.status).toHaveBeenCalledWith(500);
            expect(next).not.toHaveBeenCalled();
        });

        it('should continue otherwise', async () => {
            const next = vi.fn();
            authService.covers.mockResolvedValue(true);

            await middleware.handle(request, getResponse(locals), next);

            expect(next).toHaveBeenCalledOnce();
        });
    });
});
