import { getHydraError } from '@mocks/hydra.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';
import { getTokenService } from '@mocks/token-service.mock';

import { TokensController } from './tokens.controller';

describe('TokensController', () => {
    const tokenService = getTokenService();
    const controller = new TokensController(tokenService, getOryErrorService());

    describe('TokensController introspect', () => {
        it('should answer 500 when Hydra is down', async () => {
            const response = getResponse();
            tokenService.introspect.mockRejectedValue(new Error('Hydra is down'));

            await controller.introspect(getRequest({ method: 'POST', body: { token: 'token' } }), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer the error of Hydra', async () => {
            const response = getResponse();
            tokenService.introspect.mockRejectedValue(getHydraError(400));

            await controller.introspect(getRequest({ method: 'POST', body: { token: 'token' } }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer 200 for a token that is not active', async () => {
            const response = getResponse();
            tokenService.introspect.mockResolvedValue({ active: false });

            await controller.introspect(getRequest({ method: 'POST', body: { token: 'token' } }), response);

            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ active: false });
        });

        it('should answer the introspected token', async () => {
            const response = getResponse();
            const body = { token: 'token', scope: 'openid' };
            tokenService.introspect.mockResolvedValue({ active: true, subject: 'ada' });

            await controller.introspect(getRequest({ method: 'POST', body }), response);

            expect(tokenService.introspect).toHaveBeenCalledWith(body);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ active: true, subject: 'ada' });
        });
    });
});
