import { CHALLENGE, getHydraLoginRequest, SUBJECT } from '@mocks/hydra.mock';

import { toOAuth2LoginRequest } from './to-oauth2-login-request.function';

describe('toOAuth2LoginRequest', () => {
    it('should leave out the subject Hydra does not know yet', () => {
        const request = toOAuth2LoginRequest(getHydraLoginRequest({ requested_scope: undefined }));

        expect(request.subject).toBeUndefined();
        expect(request.requestedScopes).toStrictEqual([]);
    });

    it('should map the request', () => {
        const request = toOAuth2LoginRequest(getHydraLoginRequest({ skip: true, subject: SUBJECT }));

        expect(request).toStrictEqual({
            challenge: CHALLENGE,
            client: expect.objectContaining({ clientId: 'portal', clientName: 'Portal' }),
            requestedScopes: ['openid', 'email'],
            skip: true,
            subject: SUBJECT,
        });
    });
});
