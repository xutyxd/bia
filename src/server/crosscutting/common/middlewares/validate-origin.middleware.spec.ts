import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { ValidateOrigin } from './validate-origin.middleware';

describe('ValidateOrigin', () => {
    const middleware = new ValidateOrigin({
        publicUrl: 'https://auth.xuty.dev/',
        allowedOrigins: ['https://backoffice.xuty.dev'],
    });

    describe('ValidateOrigin handle', () => {
        it.each([
            ['another subdomain', { origin: 'https://other.xuty.dev' }],
            ['an opaque origin', { origin: 'null' }],
            ['no origin', {}],
        ])('should reject a change sent from %s', (_name, headers) => {
            const response = getResponse();
            const next = vi.fn();

            middleware.handle(getRequest({ method: 'DELETE', headers }), response, next);

            expect(response.status).toHaveBeenCalledWith(403);
            expect(next).not.toHaveBeenCalled();
        });

        it.each([
            ['our own pages', 'https://auth.xuty.dev'],
            ['an allowed frontend', 'https://backoffice.xuty.dev'],
        ])('should accept a change sent from %s', (_name, origin) => {
            const response = getResponse();
            const next = vi.fn();
            const request = getRequest({ method: 'POST', headers: { origin } });

            middleware.handle(request, response, next);

            expect(next).toHaveBeenCalledOnce();
            expect(response.status).not.toHaveBeenCalled();
        });

        it('should accept reads without origin', () => {
            const next = vi.fn();

            middleware.handle(getRequest({ method: 'GET' }), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
        });
    });
});
