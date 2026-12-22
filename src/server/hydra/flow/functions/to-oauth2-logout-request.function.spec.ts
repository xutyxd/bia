import { CHALLENGE, getHydraLogoutRequest, SUBJECT } from '@mocks/hydra.mock';

import { toOAuth2LogoutRequest } from './to-oauth2-logout-request.function';

describe('toOAuth2LogoutRequest', () => {
    it('should work without client nor subject', () => {
        const request = toOAuth2LogoutRequest({});

        expect(request).toStrictEqual({ challenge: '', client: undefined, subject: undefined, rpInitiated: false });
    });

    it('should map the request', () => {
        const request = toOAuth2LogoutRequest(getHydraLogoutRequest());

        expect(request).toStrictEqual({
            challenge: CHALLENGE,
            client: expect.objectContaining({ clientId: 'portal', clientName: 'Portal' }),
            subject: SUBJECT,
            rpInitiated: true,
        });
    });
});
