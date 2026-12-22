import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { CORS } from './cors.middleware';

const ORIGIN = 'https://backoffice.xuty.dev';

describe('CORS', () => {
    const middleware = new CORS({ allowedOrigins: [ORIGIN] });
    const handle = (request: Parameters<typeof getRequest>[0]) => {
        const response = getResponse();
        const next = vi.fn();
        middleware.handle(getRequest(request), response, next);

        return { response, next };
    };

    describe('CORS handle', () => {
        it('should ignore what is not the api', () => {
            const { response, next } = handle({ path: '/login', headers: { origin: ORIGIN } });

            expect(response.header).not.toHaveBeenCalled();
            expect(next).toHaveBeenCalledOnce();
        });

        it.each([[{}], [{ origin: 'https://evil.dev' }], [{ origin: `${ORIGIN}.evil.dev` }]])(
            'should not allow to read the answer with %j',
            (headers) => {
                const { response, next } = handle({ path: '/api/me', headers });

                expect(response.header).not.toHaveBeenCalledWith('Access-Control-Allow-Origin', expect.anything());
                expect(next).toHaveBeenCalledOnce();
            },
        );

        it('should allow known origins to call with the session', () => {
            const { response, next } = handle({ path: '/api/me', headers: { origin: ORIGIN } });

            expect(response.header).toHaveBeenCalledWith('Access-Control-Allow-Origin', ORIGIN);
            expect(response.header).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
            expect(response.header).toHaveBeenCalledWith('Vary', 'Origin');
            expect(next).toHaveBeenCalledOnce();
        });

        it('should answer the preflight of known origins', () => {
            const { response, next } = handle({ method: 'OPTIONS', path: '/api/me', headers: { origin: ORIGIN } });

            expect(response.status).toHaveBeenCalledWith(204);
            expect(response.header).toHaveBeenCalledWith(
                'Access-Control-Allow-Methods',
                'GET, POST, PUT, PATCH, DELETE',
            );
            expect(next).not.toHaveBeenCalled();
        });
    });
});
