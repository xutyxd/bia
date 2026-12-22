import { ICurrentSession } from './current-session.interface';

export interface IAuthService {
    /** Session of the cookie, if it is valid */
    session: (cookie?: string) => Promise<ICurrentSession | undefined>;
    isAdmin: (identityId: string) => Promise<boolean>;
}
