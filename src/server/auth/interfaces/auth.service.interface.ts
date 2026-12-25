import { Permission } from '../../../package';

import { ICurrentSession } from './current-session.interface';

export interface IAuthService {
    /** Session of the cookie, if it is valid */
    session: (cookie?: string) => Promise<ICurrentSession | undefined>;
    /** Has every permission, and what is only for administrators */
    isAdmin: (identityId: string) => Promise<boolean>;
    /** Has the permission or, if there are several, any of them */
    can: (identityId: string, permission: Permission | Permission[]) => Promise<boolean>;
    permissions: (identityId: string) => Promise<{ admin: boolean; permissions: Permission[] }>;
    /** Whether an identity can do, at least, everything that another one can */
    covers: (identityId: string, otherId: string) => Promise<boolean>;
}
