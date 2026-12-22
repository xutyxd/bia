import { Identity } from '../../../../package';

/** Standard claims of OpenID Connect the granted scopes give access to, from the traits of the identity */
export function toIdTokenClaims({ traits, addresses }: Identity, scopes: string[]): Record<string, unknown> {
    const claims: Record<string, unknown> = {};

    if (scopes.includes('email') && typeof traits['email'] === 'string') {
        const email = traits['email'];

        claims['email'] = email;
        claims['email_verified'] = addresses.some(
            ({ value, verified }) => verified && value.toLowerCase() === email.toLowerCase(),
        );
    }

    if (scopes.includes('profile')) {
        const { first, last } = (traits['name'] ?? {}) as { first?: string; last?: string };
        const name = [first, last].filter(Boolean).join(' ');
        const profile = {
            name: name || undefined,
            given_name: first || undefined,
            family_name: last || undefined,
            preferred_username: typeof traits['username'] === 'string' ? traits['username'] : undefined,
        };

        Object.entries(profile)
            .filter(([, value]) => value !== undefined)
            .forEach(([key, value]) => (claims[key] = value));
    }

    return claims;
}
