import { needsLogin } from './needs-login.function';

describe('needsLogin', () => {
    const NOW = Date.parse('2026-01-01T10:00:00Z');
    const url = (query = '') => `http://localhost:4444/oauth2/auth?client_id=portal${query}`;
    const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

    it('should not ask when the url can not be read', () => {
        expect(needsLogin('not a url', undefined, NOW)).toBe(false);
    });

    it('should not ask when the application does not care how old the login is', () => {
        expect(needsLogin(url(), minutesAgo(600), NOW)).toBe(false);
        expect(needsLogin(url('&prompt=consent&max_age=abc'), minutesAgo(600), NOW)).toBe(false);
    });

    it('should ask when the session does not say when it logged in', () => {
        expect(needsLogin(url('&prompt=login'), undefined, NOW)).toBe(true);
    });

    it('should ask with prompt=login unless the user just logged in', () => {
        expect(needsLogin(url('&prompt=login'), minutesAgo(5), NOW)).toBe(true);
        expect(needsLogin(url('&prompt=consent%20login'), minutesAgo(0.5), NOW)).toBe(false);
    });

    it('should ask when the login is older than max_age', () => {
        expect(needsLogin(url('&max_age=300'), minutesAgo(10), NOW)).toBe(true);
        expect(needsLogin(url('&max_age=300'), minutesAgo(2), NOW)).toBe(false);
    });

    it('should not ask forever with max_age=0', () => {
        expect(needsLogin(url('&max_age=0'), minutesAgo(0.5), NOW)).toBe(false);
    });
});
