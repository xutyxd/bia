import { CLIENT_ID, getHydraConsentSession } from '@mocks/hydra.mock';

import { toConsentSession } from './to-consent-session.function';

describe('toConsentSession', () => {
    it('should map a session with the minimum data', () => {
        const session = toConsentSession({});

        expect(session).toStrictEqual({
            clientId: undefined,
            clientName: undefined,
            logoUri: undefined,
            grantedScopes: [],
            grantedAudience: [],
            handledAt: undefined,
            remember: false,
            rememberFor: undefined,
        });
    });

    it('should map the client, what was granted and when', () => {
        const session = toConsentSession(getHydraConsentSession());

        expect(session).toStrictEqual({
            clientId: CLIENT_ID,
            clientName: 'Edge PDF API',
            logoUri: 'https://example.com/logo.png',
            grantedScopes: ['openid', 'offline'],
            grantedAudience: ['https://api.example.com'],
            handledAt: '2026-01-01T10:00:00.000Z',
            remember: true,
            rememberFor: 0,
        });
    });
});
