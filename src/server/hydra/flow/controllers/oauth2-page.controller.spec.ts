import { getAuthService, getCurrentSession } from '@mocks/auth-service.mock';
import { CHALLENGE, getHydraError, getHydraHandledError } from '@mocks/hydra.mock';
import { getLoggerService } from '@mocks/logger-service.mock';
import { getOAuth2FlowService } from '@mocks/oauth2-flow-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { OAuth2PageController } from './oauth2-page.controller';

describe('OAuth2PageController', () => {
    const authService = getAuthService();
    const flowService = getOAuth2FlowService();
    const controller = new OAuth2PageController(getLoggerService(), authService, flowService);
    const session = getCurrentSession();
    const cookie = { cookie: 'session=1' };

    describe('OAuth2PageController instance', () => {
        it('should have a route for each screen Hydra sends to', () => {
            expect(controller.routes.map(({ path }) => path)).toStrictEqual([
                '/login',
                '/registration',
                '/consent',
                '/logout',
            ]);
        });
    });

    describe('OAuth2PageController login', () => {
        it('should let Angular explain that there is no challenge', async () => {
            const next = vi.fn();

            await controller.login(getRequest({ query: { login_challenge: '' } }), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
            expect(flowService.login).not.toHaveBeenCalled();
        });

        it('should let Angular explain the error', async () => {
            const next = vi.fn();
            flowService.login.mockRejectedValue(getHydraError(404));

            await controller.login(getRequest({ query: { login_challenge: CHALLENGE } }), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
        });

        it('should continue where Hydra says when the request was already used', async () => {
            const response = getResponse();
            const next = vi.fn();
            flowService.login.mockRejectedValue(getHydraHandledError('http://hydra/next'));

            await controller.login(getRequest({ query: { login_challenge: CHALLENGE } }), response, next);

            expect(response.header).toHaveBeenCalledWith('Location', 'http://hydra/next');
            expect(next).not.toHaveBeenCalled();
            expect(response.locals['audit']).toStrictEqual([]);
        });

        it.each([
            ['/login?return_to=x', []],
            ['http://hydra/next?client_id=app', [{ target_client_id: 'app' }]],
        ])('should only audit a login that Hydra took (%s)', async (redirectTo, expected) => {
            const response = getResponse();
            flowService.login.mockResolvedValue(redirectTo);

            await controller.login(getRequest({ query: { login_challenge: CHALLENGE } }), response, vi.fn());

            expect(response.locals['audit']).toStrictEqual(expected);
        });

        it('should go where the login of the session takes', async () => {
            const response = getResponse();
            authService.session.mockResolvedValue(session);
            flowService.login.mockResolvedValue('http://hydra/next');

            await controller.login(
                getRequest({ query: { login_challenge: CHALLENGE }, headers: cookie }),
                response,
                vi.fn(),
            );

            expect(authService.session).toHaveBeenCalledWith('session=1');
            expect(flowService.login).toHaveBeenCalledWith(CHALLENGE, session);
            expect(response.status).toHaveBeenCalledWith(303);
            expect(response.header).toHaveBeenCalledWith('Location', 'http://hydra/next');
        });
    });

    describe('OAuth2PageController registration', () => {
        it('should go to the registration of Kratos', () => {
            const response = getResponse();
            flowService.registrationUrl.mockReturnValue('/registration?return_to=x');

            controller.registration(getRequest({ query: { login_challenge: CHALLENGE } }), response);

            expect(flowService.registrationUrl).toHaveBeenCalledWith(CHALLENGE);
            expect(response.header).toHaveBeenCalledWith('Location', '/registration?return_to=x');
        });
    });

    describe('OAuth2PageController consent', () => {
        it('should let Angular explain that there is no challenge', async () => {
            const next = vi.fn();

            await controller.consent(getRequest(), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
        });

        it('should let Angular explain the error', async () => {
            const next = vi.fn();
            authService.session.mockRejectedValue(new Error('Kratos is down'));

            await controller.consent(getRequest({ query: { consent_challenge: CHALLENGE } }), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
        });

        it('should let Angular ask the user', async () => {
            const next = vi.fn();
            authService.session.mockResolvedValue(session);
            flowService.consent.mockResolvedValue(undefined);

            await controller.consent(getRequest({ query: { consent_challenge: CHALLENGE } }), getResponse(), next);

            expect(flowService.consent).toHaveBeenCalledWith(CHALLENGE, session);
            expect(next).toHaveBeenCalledOnce();
        });

        it('should go on when the consent needs no screen', async () => {
            const response = getResponse();
            const next = vi.fn();
            flowService.consent.mockResolvedValue('http://hydra/next');

            await controller.consent(getRequest({ query: { consent_challenge: CHALLENGE } }), response, next);

            expect(response.header).toHaveBeenCalledWith('Location', 'http://hydra/next');
            expect(next).not.toHaveBeenCalled();
        });
    });

    describe('OAuth2PageController logout', () => {
        it('should let Angular explain that there is no challenge', async () => {
            const next = vi.fn();

            await controller.logout(getRequest(), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
        });

        it('should let Angular explain the error', async () => {
            const next = vi.fn();
            flowService.logout.mockRejectedValue(getHydraError(404));

            await controller.logout(getRequest({ query: { logout_challenge: CHALLENGE } }), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
        });

        it('should let Angular ask the user', async () => {
            const next = vi.fn();
            authService.session.mockResolvedValue(session);
            flowService.logout.mockResolvedValue(undefined);

            await controller.logout(getRequest({ query: { logout_challenge: CHALLENGE } }), getResponse(), next);

            expect(flowService.logout).toHaveBeenCalledWith(CHALLENGE, session);
            expect(next).toHaveBeenCalledOnce();
        });

        it('should go on when the logout needs no screen', async () => {
            const response = getResponse();
            const next = vi.fn();
            flowService.logout.mockResolvedValue('http://hydra/next');

            await controller.logout(getRequest({ query: { logout_challenge: CHALLENGE } }), response, next);

            expect(response.header).toHaveBeenCalledWith('Location', 'http://hydra/next');
            expect(next).not.toHaveBeenCalled();
        });
    });
});
