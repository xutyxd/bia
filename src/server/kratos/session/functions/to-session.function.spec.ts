import { getKratosSession, IDENTITY_ID, SESSION_ID } from '@mocks/ory.mock';

import { toSession } from './to-session.function';

describe('toSession', () => {
    it('should map a session with the minimum data', () => {
        expect(toSession({ id: SESSION_ID })).toStrictEqual({
            id: SESSION_ID,
            active: false,
            identity: undefined,
            methods: [],
            aal: undefined,
            devices: [],
            authenticatedAt: undefined,
            expiresAt: undefined,
        });
    });

    it('should map identity, methods and devices', () => {
        const session = toSession(
            getKratosSession({
                authentication_methods: [{ method: 'password' }, {}],
                authenticator_assurance_level: 'aal2',
                devices: [{ id: 'device', ip_address: '10.0.0.1', location: 'ES', user_agent: 'Firefox' }],
            }),
        );

        expect(session.active).toBe(true);
        expect(session.identity?.id).toBe(IDENTITY_ID);
        expect(session.methods).toStrictEqual(['password']);
        expect(session.aal).toBe('aal2');
        expect(session.devices).toStrictEqual([{ ipAddress: '10.0.0.1', location: 'ES', userAgent: 'Firefox' }]);
    });
});
