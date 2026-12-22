import { Session } from '../../../package';

/** Sessions of the identity that owns the cookie */
export interface IMySessionService {
    listOthers: (cookie?: string) => Promise<Session[]>;
    revokeOthers: (cookie?: string) => Promise<void>;
    revoke: (id: string, cookie?: string) => Promise<void>;
}
