import { Me, MeSessions } from '@package';

/** Data of the panel. Each part is null when it can not be read, so the forms are always available */
export interface IAccount {
    me: Me | null;
    sessions: MeSessions | null;
}
