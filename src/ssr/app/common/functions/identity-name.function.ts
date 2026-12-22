import { Identity } from '@package';

/** What identifies an identity for a person: its schema decides which traits exist */
export function identityName({ id, traits }: Pick<Identity, 'id' | 'traits'>): string {
    const name = traits['email'] ?? traits['username'];

    return typeof name === 'string' ? name : id;
}
