import { AccessIdentity, AccessLevels } from '@package';

/** Someone with some access: what it was given directly and its profiles */
export interface IAccessPerson {
    identity: AccessIdentity;
    levels: AccessLevels;
    profiles: string[];
}
