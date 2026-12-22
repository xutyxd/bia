/** A login of the last minute always counts: otherwise `max_age=0` would ask for the password forever */
const RECENT_LOGIN = 60;

/**
 * Whether the application asks for a fresher login than the one of the session (`prompt=login` or `max_age`).
 * Hydra can not tell, because it takes the moment the login is accepted as the time of the authentication.
 */
export function needsLogin(requestUrl: string, authenticatedAt?: string, now = Date.now()): boolean {
    let params: URLSearchParams;

    try {
        params = new URL(requestUrl).searchParams;
    } catch {
        return false;
    }

    const asksLogin = (params.get('prompt') ?? '').split(' ').includes('login');
    const maxAge = Number(params.get('max_age') ?? Number.NaN);

    if (!asksLogin && !Number.isFinite(maxAge)) {
        return false;
    }

    if (!authenticatedAt) {
        return true;
    }

    const limit = Math.max(asksLogin ? 0 : maxAge, RECENT_LOGIN);

    return (now - Date.parse(authenticatedAt)) / 1000 > limit;
}
