import { CHALLENGE, getHydraConsentRequest, getHydraFlowClient, SUBJECT } from '@mocks/hydra.mock';

import { toOAuth2ConsentRequest } from './to-oauth2-consent-request.function';

describe('toOAuth2ConsentRequest', () => {
    it('should not skip what the user has not consented yet', () => {
        const request = toOAuth2ConsentRequest(
            getHydraConsentRequest({
                client: undefined,
                subject: undefined,
                requested_scope: undefined,
                requested_access_token_audience: undefined,
                skip: undefined,
            }),
        );

        expect(request).toStrictEqual({
            challenge: CHALLENGE,
            client: expect.objectContaining({ clientId: '' }),
            requestedScopes: [],
            requestedAudience: [],
            subject: '',
            skip: false,
        });
    });

    it('should map the request', () => {
        const request = toOAuth2ConsentRequest(getHydraConsentRequest());

        expect(request).toStrictEqual({
            challenge: CHALLENGE,
            client: expect.objectContaining({ clientId: 'portal' }),
            requestedScopes: ['openid', 'email', 'offline_access'],
            requestedAudience: ['https://api.example.com'],
            subject: SUBJECT,
            skip: false,
        });
    });

    it('should skip what the user already consented', () => {
        expect(toOAuth2ConsentRequest(getHydraConsentRequest({ skip: true })).skip).toBe(true);
    });

    it('should skip clients that do not ask for consent', () => {
        const client = getHydraFlowClient({ skip_consent: true });

        expect(toOAuth2ConsentRequest(getHydraConsentRequest({ client })).skip).toBe(true);
    });
});
