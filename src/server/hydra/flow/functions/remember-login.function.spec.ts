import { rememberLogin } from './remember-login.function';

describe('rememberLogin', () => {
    const NOW = Date.parse('2026-01-01T10:00:00Z');

    it('should not remember without expiration', () => {
        expect(rememberLogin(undefined, NOW)).toStrictEqual({ remember: false });
    });

    it('should not remember a session that already expired', () => {
        expect(rememberLogin('2026-01-01T09:00:00Z', NOW)).toStrictEqual({ remember: false });
    });

    it('should remember it while the session lasts', () => {
        expect(rememberLogin('2026-01-01T11:00:00.900Z', NOW)).toStrictEqual({ remember: true, remember_for: 3600 });
    });
});
