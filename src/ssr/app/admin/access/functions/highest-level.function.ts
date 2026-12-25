import { AccessLevel } from '@package';

/** From the lowest to the highest: each one includes the previous ones */
export const LEVELS: AccessLevel[] = ['view', 'manage', 'grant'];

export function highestLevel(levels: (AccessLevel | 'none' | undefined)[]): AccessLevel | undefined {
    return LEVELS.filter((level) => levels.includes(level)).at(-1);
}
