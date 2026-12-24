import { getAuthService, getCurrentSession } from '@mocks/auth-service.mock';
import { CHALLENGE, getHydraConsentRequest, getHydraError, SUBJECT } from '@mocks/hydra.mock';
import { getIdentity } from '@mocks/identity.mock';
import { getOAuth2FlowService } from '@mocks/oauth2-flow-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { IHTTPMiddleware } from '../../../crosscutting/http-server/interfaces';

import { toOAuth2ConsentRequest } from '../functions/to-oauth2-consent-request.function';

import { OAuth2FlowController } from './oauth2-flow.controller';

describe('OAuth2FlowController', () => {
    const HYDRA = 'http://hydra/next';
    const flowService = getOAuth2FlowService();
    const authService = getAuthService();
    const validateOrigin: IHTTPMiddleware = { handle: vi.fn() };
    const validateSession: IHTTPMiddleware = { handle: vi.fn() };
    const controller = new OAuth2FlowController(
        flowService,
        authService,
        validateOrigin,
        validateSession,
        getOryErrorService(),
    );
    const session = getCurrentSession({ identity: getIdentity({ id: SUBJECT }) });
    const consentRequest = toOAuth2ConsentRequest(getHydraConsentRequest());
    const query = { challenge: CHALLENGE };
    const body = { challenge: CHALLENGE };

    describe('OAuth2FlowController instance', () => {
        it('should only accept changes from our origins', () => {
            expect(controller.middlewares.before).toStrictEqual([validateOrigin]);
        });

        it('should require a session to log in and to consent', () => {
            const withSession = controller.routes
                .filter(({ middlewares }) => middlewares?.before?.includes(validateSession))
                .map(({ method, path }) => `${method} ${path}`);

            expect(withSession).toStrictEqual(['post /login/accept', 'get /consent', 'post /consent/accept']);
        });
    });

    describe('OAuth2FlowController getLogin', () => {
        it('should answer 404 when the request expired', async () => {
            const response = getResponse();
            flowService.getLogin.mockRejectedValue(getHydraError(404));

            await controller.getLogin(getRequest({ query }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the login request', async () => {
            const response = getResponse();
            flowService.getLogin.mockResolvedValue({ challenge: CHALLENGE });

            await controller.getLogin(getRequest({ query }), response);

            expect(flowService.getLogin).toHaveBeenCalledWith(CHALLENGE);
            expect(response.send).toHaveBeenCalledWith({ challenge: CHALLENGE });
        });
    });

    describe('OAuth2FlowController acceptLogin', () => {
        it('should answer 500 when Hydra is down', async () => {
            const response = getResponse({ session });
            flowService.acceptLogin.mockRejectedValue(new Error('Hydra is down'));

            await controller.acceptLogin(getRequest({ method: 'POST', body }), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should log in the user of the session', async () => {
            const response = getResponse({ session });
            flowService.acceptLogin.mockResolvedValue(HYDRA);

            await controller.acceptLogin(getRequest({ method: 'POST', body }), response);

            expect(flowService.acceptLogin).toHaveBeenCalledWith(CHALLENGE, session);
            expect(response.send).toHaveBeenCalledWith({ redirectTo: HYDRA });
        });
    });

    describe('OAuth2FlowController rejectLogin', () => {
        it('should deny the login', async () => {
            const response = getResponse();
            flowService.rejectLogin.mockResolvedValue(HYDRA);

            await controller.rejectLogin(getRequest({ method: 'POST', body }), response);

            expect(flowService.rejectLogin).toHaveBeenCalledWith(CHALLENGE);
            expect(response.send).toHaveBeenCalledWith({ redirectTo: HYDRA });
        });
    });

    describe('OAuth2FlowController getConsent', () => {
        it('should answer 403 when the consent belongs to another user', async () => {
            const response = getResponse({ session: getCurrentSession() });
            flowService.getConsent.mockResolvedValue(consentRequest);

            await controller.getConsent(getRequest({ query }), response);

            expect(response.status).toHaveBeenCalledWith(403);
        });

        it('should answer the consent request to its user', async () => {
            const response = getResponse({ session });
            flowService.getConsent.mockResolvedValue(consentRequest);

            await controller.getConsent(getRequest({ query }), response);

            expect(flowService.getConsent).toHaveBeenCalledWith(CHALLENGE);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(consentRequest);
        });
    });

    describe('OAuth2FlowController acceptConsent', () => {
        const consent = { ...body, grantScope: ['openid'], remember: true };

        it('should answer 404 when the request expired', async () => {
            const response = getResponse({ session });
            flowService.getConsent.mockRejectedValue(getHydraError(404));

            await controller.acceptConsent(getRequest({ method: 'POST', body: consent }), response);

            expect(response.status).toHaveBeenCalledWith(404);
            expect(flowService.acceptConsent).not.toHaveBeenCalled();
        });

        it('should never accept the consent of another user', async () => {
            const response = getResponse({ session: getCurrentSession() });
            flowService.getConsent.mockResolvedValue(consentRequest);

            await controller.acceptConsent(getRequest({ method: 'POST', body: consent }), response);

            expect(response.status).toHaveBeenCalledWith(403);
            expect(flowService.acceptConsent).not.toHaveBeenCalled();
        });

        it('should grant what the user chose', async () => {
            const response = getResponse({ session });
            flowService.getConsent.mockResolvedValue(consentRequest);
            flowService.acceptConsent.mockResolvedValue(HYDRA);

            await controller.acceptConsent(getRequest({ method: 'POST', body: consent }), response);

            expect(flowService.acceptConsent).toHaveBeenCalledWith(consentRequest, session.identity, ['openid'], true);
            expect(response.send).toHaveBeenCalledWith({ redirectTo: HYDRA });
            expect(response.locals['audit']).toStrictEqual([
                { target_client_id: consentRequest.client.clientId, scopes: 'openid', remember: true },
            ]);
        });
    });

    describe('OAuth2FlowController rejectConsent', () => {
        it('should deny the access', async () => {
            const response = getResponse();
            flowService.rejectConsent.mockResolvedValue(HYDRA);

            await controller.rejectConsent(getRequest({ method: 'POST', body }), response);

            expect(flowService.rejectConsent).toHaveBeenCalledWith(CHALLENGE);
            expect(response.send).toHaveBeenCalledWith({ redirectTo: HYDRA });
        });
    });

    describe('OAuth2FlowController getLogout', () => {
        it('should answer the logout request', async () => {
            const response = getResponse();
            flowService.getLogout.mockResolvedValue({ challenge: CHALLENGE, rpInitiated: false });

            await controller.getLogout(getRequest({ query }), response);

            expect(flowService.getLogout).toHaveBeenCalledWith(CHALLENGE);
            expect(response.send).toHaveBeenCalledWith({ challenge: CHALLENGE, rpInitiated: false });
        });
    });

    describe('OAuth2FlowController acceptLogout', () => {
        it('should answer 500 when Kratos is down', async () => {
            const response = getResponse();
            authService.session.mockRejectedValue(new Error('Kratos is down'));

            await controller.acceptLogout(getRequest({ method: 'POST', body }), response);

            expect(response.status).toHaveBeenCalledWith(500);
            expect(flowService.acceptLogout).not.toHaveBeenCalled();
        });

        it('should log out of Hydra and of the session of the browser', async () => {
            const response = getResponse();
            authService.session.mockResolvedValue(session);
            flowService.acceptLogout.mockResolvedValue(HYDRA);

            await controller.acceptLogout(getRequest({ method: 'POST', body, headers: { cookie: 'c' } }), response);

            expect(authService.session).toHaveBeenCalledWith('c');
            expect(flowService.acceptLogout).toHaveBeenCalledWith(CHALLENGE, session);
            expect(response.send).toHaveBeenCalledWith({ redirectTo: HYDRA });
        });
    });

    describe('OAuth2FlowController rejectLogout', () => {
        it('should stay logged in', async () => {
            const response = getResponse();
            flowService.rejectLogout.mockResolvedValue('https://auth.test/');

            await controller.rejectLogout(getRequest({ method: 'POST', body }), response);

            expect(flowService.rejectLogout).toHaveBeenCalledWith(CHALLENGE);
            expect(response.send).toHaveBeenCalledWith({ redirectTo: 'https://auth.test/' });
        });
    });
});
