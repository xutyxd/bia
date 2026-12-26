import { OAuth2Api } from '@ory/hydra-client-fetch';

import { getCurrentSession } from '@mocks/auth-service.mock';
import {
    CHALLENGE,
    getHydraConsentRequest,
    getHydraFlowClient,
    getHydraLoginRequest,
    getHydraLogoutRequest,
    SUBJECT,
} from '@mocks/hydra.mock';
import { getIdentity } from '@mocks/identity.mock';

import { toOAuth2ConsentRequest } from '../functions/to-oauth2-consent-request.function';

import { OAuth2FlowService } from './oauth2-flow.service';

describe('OAuth2FlowService', () => {
    const HYDRA = 'http://hydra/oauth2/auth?verifier=v';
    const oauth2Api = {
        getOAuth2LoginRequest: vi.fn(),
        acceptOAuth2LoginRequest: vi.fn(),
        rejectOAuth2LoginRequest: vi.fn(),
        getOAuth2ConsentRequest: vi.fn(),
        acceptOAuth2ConsentRequest: vi.fn(),
        rejectOAuth2ConsentRequest: vi.fn(),
        getOAuth2LogoutRequest: vi.fn(),
        acceptOAuth2LogoutRequest: vi.fn(),
        rejectOAuth2LogoutRequest: vi.fn(),
    };
    const identityApi = { disableSession: vi.fn() };
    const service = new OAuth2FlowService(
        { publicUrl: 'https://auth.test' },
        oauth2Api as unknown as OAuth2Api,
        identityApi,
    );
    const session = getCurrentSession({
        identity: getIdentity({ id: SUBJECT }),
        authenticatedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
    const returnTo = (screen: string, query: string) =>
        encodeURIComponent(`https://auth.test/oauth2/${screen}?${query}`);

    beforeEach(() => {
        oauth2Api.acceptOAuth2LoginRequest.mockResolvedValue({ redirect_to: HYDRA });
        oauth2Api.rejectOAuth2LoginRequest.mockResolvedValue({ redirect_to: HYDRA });
        oauth2Api.acceptOAuth2ConsentRequest.mockResolvedValue({ redirect_to: HYDRA });
        oauth2Api.rejectOAuth2ConsentRequest.mockResolvedValue({ redirect_to: HYDRA });
        oauth2Api.acceptOAuth2LogoutRequest.mockResolvedValue({ redirect_to: HYDRA });
    });

    describe('OAuth2FlowService getLogin', () => {
        it('should fail when Hydra does not know the challenge', async () => {
            oauth2Api.getOAuth2LoginRequest.mockRejectedValue(new Error('Not found'));

            await expect(service.getLogin(CHALLENGE)).rejects.toThrow('Not found');
        });

        it('should answer the login request', async () => {
            oauth2Api.getOAuth2LoginRequest.mockResolvedValue(getHydraLoginRequest());

            const request = await service.getLogin(CHALLENGE);

            expect(request.client.clientId).toBe('portal');
            expect(oauth2Api.getOAuth2LoginRequest).toHaveBeenCalledWith({ loginChallenge: CHALLENGE });
        });
    });

    describe('OAuth2FlowService login', () => {
        it('should send to the login of Kratos without session, and come back', async () => {
            oauth2Api.getOAuth2LoginRequest.mockResolvedValue(getHydraLoginRequest());

            const url = await service.login(CHALLENGE);

            expect(url).toBe(`/login?return_to=${returnTo('login', `login_challenge=${CHALLENGE}`)}`);
            expect(oauth2Api.acceptOAuth2LoginRequest).not.toHaveBeenCalled();
        });

        it('should ask for the password again when the application wants a fresh login', async () => {
            const request_url = 'http://hydra/oauth2/auth?prompt=login';
            oauth2Api.getOAuth2LoginRequest.mockResolvedValue(getHydraLoginRequest({ request_url }));
            const old = getCurrentSession({ authenticatedAt: '2026-01-01T10:00:00Z' });

            const url = await service.login(CHALLENGE, old);

            expect(url).toBe(`/login?return_to=${returnTo('login', `login_challenge=${CHALLENGE}`)}&refresh=true`);
            expect(oauth2Api.acceptOAuth2LoginRequest).not.toHaveBeenCalled();
        });

        it('should accept as it is what Hydra already knows', async () => {
            oauth2Api.getOAuth2LoginRequest.mockResolvedValue(getHydraLoginRequest({ skip: true, subject: SUBJECT }));

            await expect(service.login(CHALLENGE)).resolves.toBe(HYDRA);

            expect(oauth2Api.acceptOAuth2LoginRequest).toHaveBeenCalledWith({
                loginChallenge: CHALLENGE,
                acceptOAuth2LoginRequest: { subject: SUBJECT },
            });
        });

        it('should accept the user of the session', async () => {
            oauth2Api.getOAuth2LoginRequest.mockResolvedValue(getHydraLoginRequest());

            await expect(service.login(CHALLENGE, session)).resolves.toBe(HYDRA);

            expect(oauth2Api.acceptOAuth2LoginRequest).toHaveBeenCalledWith({
                loginChallenge: CHALLENGE,
                acceptOAuth2LoginRequest: {
                    subject: SUBJECT,
                    remember: true,
                    remember_for: expect.any(Number),
                    amr: ['password'],
                    identity_provider_session_id: 'session-id',
                },
            });
        });
    });

    describe('OAuth2FlowService rejectLogin', () => {
        it('should deny the access to the application', async () => {
            await expect(service.rejectLogin(CHALLENGE)).resolves.toBe(HYDRA);

            expect(oauth2Api.rejectOAuth2LoginRequest).toHaveBeenCalledWith({
                loginChallenge: CHALLENGE,
                rejectOAuth2Request: expect.objectContaining({ error: 'access_denied' }),
            });
        });
    });

    describe('OAuth2FlowService registrationUrl', () => {
        it('should only register without challenge', () => {
            expect(service.registrationUrl()).toBe('/registration');
        });

        it('should register and come back to the login', () => {
            expect(service.registrationUrl(CHALLENGE)).toBe(
                `/registration?return_to=${returnTo('login', `login_challenge=${CHALLENGE}`)}`,
            );
        });
    });

    describe('OAuth2FlowService consent', () => {
        it('should send to the login without session', async () => {
            const url = await service.consent(CHALLENGE);

            expect(url).toBe(`/login?return_to=${returnTo('consent', `consent_challenge=${CHALLENGE}`)}`);
            expect(oauth2Api.getOAuth2ConsentRequest).not.toHaveBeenCalled();
        });

        it('should let the user decide what was not consented yet', async () => {
            oauth2Api.getOAuth2ConsentRequest.mockResolvedValue(getHydraConsentRequest());

            await expect(service.consent(CHALLENGE, session)).resolves.toBeUndefined();
        });

        it('should never accept the consent of another user', async () => {
            oauth2Api.getOAuth2ConsentRequest.mockResolvedValue(
                getHydraConsentRequest({ skip: true, subject: 'other' }),
            );

            await expect(service.consent(CHALLENGE, session)).resolves.toBeUndefined();
            expect(oauth2Api.acceptOAuth2ConsentRequest).not.toHaveBeenCalled();
        });

        it('should grant what was asked when it was already consented', async () => {
            oauth2Api.getOAuth2ConsentRequest.mockResolvedValue(getHydraConsentRequest({ skip: true }));

            await expect(service.consent(CHALLENGE, session)).resolves.toBe(HYDRA);

            expect(oauth2Api.acceptOAuth2ConsentRequest).toHaveBeenCalledWith({
                consentChallenge: CHALLENGE,
                acceptOAuth2ConsentRequest: expect.objectContaining({
                    grant_scope: ['openid', 'email', 'offline_access'],
                    remember: false,
                }),
            });
        });
    });

    describe('OAuth2FlowService acceptConsent', () => {
        const request = toOAuth2ConsentRequest(getHydraConsentRequest());

        it('should grant only scopes the application asked for, without remembering', async () => {
            await service.acceptConsent(request, session.identity, ['openid', 'admin'], false);

            expect(oauth2Api.acceptOAuth2ConsentRequest).toHaveBeenCalledWith({
                consentChallenge: CHALLENGE,
                acceptOAuth2ConsentRequest: {
                    grant_scope: ['openid'],
                    grant_access_token_audience: ['https://api.example.com'],
                    remember: false,
                    session: { id_token: {} },
                },
            });
        });

        it('should remember the consent and give the claims of the scopes', async () => {
            await expect(service.acceptConsent(request, session.identity, ['openid', 'email'], true)).resolves.toBe(
                HYDRA,
            );

            expect(oauth2Api.acceptOAuth2ConsentRequest).toHaveBeenCalledWith({
                consentChallenge: CHALLENGE,
                acceptOAuth2ConsentRequest: {
                    grant_scope: ['openid', 'email'],
                    grant_access_token_audience: ['https://api.example.com'],
                    remember: true,
                    remember_for: 0,
                    session: { id_token: { email: 'ada@example.com', email_verified: true } },
                },
            });
        });
    });

    describe('OAuth2FlowService rejectConsent', () => {
        it('should deny the access to the application', async () => {
            await expect(service.rejectConsent(CHALLENGE)).resolves.toBe(HYDRA);

            expect(oauth2Api.rejectOAuth2ConsentRequest).toHaveBeenCalledWith({
                consentChallenge: CHALLENGE,
                rejectOAuth2Request: expect.objectContaining({ error: 'access_denied' }),
            });
        });
    });

    describe('OAuth2FlowService getLogout', () => {
        it('should answer the logout request', async () => {
            oauth2Api.getOAuth2LogoutRequest.mockResolvedValue(getHydraLogoutRequest());

            await expect(service.getLogout(CHALLENGE)).resolves.toMatchObject({ subject: SUBJECT, rpInitiated: true });
            expect(oauth2Api.getOAuth2LogoutRequest).toHaveBeenCalledWith({ logoutChallenge: CHALLENGE });
        });
    });

    describe('OAuth2FlowService logout', () => {
        const client = getHydraFlowClient({ skip_logout_consent: true });

        it.each([
            ['the client does not skip it', {}, session],
            ['no application asks for it', { client, rp_initiated: false }, session],
            ['the session is of somebody else', { client, subject: 'other' }, session],
        ])('should ask the user when %s', async (_, request, current) => {
            oauth2Api.acceptOAuth2LogoutRequest.mockClear();
            oauth2Api.getOAuth2LogoutRequest.mockResolvedValue(getHydraLogoutRequest(request));

            await expect(service.logout(CHALLENGE, current)).resolves.toBeUndefined();
            expect(oauth2Api.acceptOAuth2LogoutRequest).not.toHaveBeenCalled();
        });

        it.each([
            ['also of Kratos', session],
            ['when there is no session anymore', undefined],
        ])('should log out without asking when the client skips it, %s', async (_, current) => {
            identityApi.disableSession.mockReset();
            oauth2Api.getOAuth2LogoutRequest.mockResolvedValue(getHydraLogoutRequest({ client }));

            await expect(service.logout(CHALLENGE, current)).resolves.toBe(HYDRA);
            expect(identityApi.disableSession).toHaveBeenCalledTimes(current ? 1 : 0);
            expect(oauth2Api.acceptOAuth2LogoutRequest).toHaveBeenCalledWith({ logoutChallenge: CHALLENGE });
        });
    });

    describe('OAuth2FlowService acceptLogout', () => {
        it('should not log out of Hydra when the session of Kratos can not be closed', async () => {
            identityApi.disableSession.mockRejectedValue(new Error('Kratos is down'));

            await expect(service.acceptLogout(CHALLENGE, session)).rejects.toThrow('Kratos is down');
            expect(oauth2Api.acceptOAuth2LogoutRequest).not.toHaveBeenCalled();
        });

        it('should only log out of Hydra without session', async () => {
            await expect(service.acceptLogout(CHALLENGE)).resolves.toBe(HYDRA);

            expect(identityApi.disableSession).not.toHaveBeenCalled();
        });

        it('should close the session of Kratos too', async () => {
            await expect(service.acceptLogout(CHALLENGE, session)).resolves.toBe(HYDRA);

            expect(identityApi.disableSession).toHaveBeenCalledWith({ id: 'session-id' });
            expect(oauth2Api.acceptOAuth2LogoutRequest).toHaveBeenCalledWith({ logoutChallenge: CHALLENGE });
        });
    });

    describe('OAuth2FlowService rejectLogout', () => {
        it('should stay logged in and go to the start of the app', async () => {
            await expect(service.rejectLogout(CHALLENGE)).resolves.toBe('https://auth.test/');

            expect(oauth2Api.rejectOAuth2LogoutRequest).toHaveBeenCalledWith({ logoutChallenge: CHALLENGE });
        });
    });
});
