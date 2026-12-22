import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { Language } from './language.middleware';

describe('Language', () => {
    const middleware = new Language({ publicUrl: 'https://auth.xuty.dev' });

    it.each([
        ['without the param', { method: 'GET', path: '/login', query: {} }],
        ['of the API', { method: 'GET', path: '/api/me', query: { lang: 'en' } }],
        ['that are not GET', { method: 'POST', path: '/login', query: { lang: 'en' } }],
    ])('should let pass requests %s', (_, request) => {
        const response = getResponse();
        const next = vi.fn();

        middleware.handle(getRequest(request), response, next);

        expect(next).toHaveBeenCalled();
        expect(response.redirect).not.toHaveBeenCalled();
    });

    it('should keep the language and go back without the param', () => {
        const response = getResponse();
        const next = vi.fn();

        middleware.handle(
            getRequest({
                method: 'GET',
                path: '/login',
                query: { lang: 'en' },
                originalUrl: '/login?flow=1&lang=en',
            }),
            response,
            next,
        );

        expect(response.cookie).toHaveBeenCalledWith('bia-lang', 'en', expect.objectContaining({ path: '/', secure: true }));
        expect(response.redirect).toHaveBeenCalledWith(303, '/login?flow=1');
        expect(next).not.toHaveBeenCalled();
    });

    it('should ignore languages without screens', () => {
        const response = getResponse();

        middleware.handle(
            getRequest({ method: 'GET', path: '/settings', query: { lang: 'fr' }, originalUrl: '/settings?lang=fr' }),
            response,
            vi.fn(),
        );

        expect(response.cookie).not.toHaveBeenCalled();
        expect(response.redirect).toHaveBeenCalledWith(303, '/settings');
    });

    it('should not mark the cookie as secure in plain http (local)', () => {
        const response = getResponse();

        new Language({ publicUrl: 'http://localhost:4200' }).handle(
            getRequest({ method: 'GET', path: '/login', query: { lang: 'es' }, originalUrl: '/login?lang=es' }),
            response,
            vi.fn(),
        );

        expect(response.cookie).toHaveBeenCalledWith('bia-lang', 'es', expect.objectContaining({ secure: false }));
    });
});
