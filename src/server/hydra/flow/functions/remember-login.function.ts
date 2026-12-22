/**
 * Hydra remembers the login while the session of Kratos lasts, never longer: once it expires,
 * applications send the user to log in again.
 */
export function rememberLogin(expiresAt?: string, now = Date.now()): { remember: boolean; remember_for?: number } {
    const seconds = expiresAt ? Math.floor((Date.parse(expiresAt) - now) / 1000) : 0;

    return seconds > 0 ? { remember: true, remember_for: seconds } : { remember: false };
}
