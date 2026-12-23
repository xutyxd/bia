import { Permission } from '../../../package';

/** As a record, so TypeScript complains when one of the API is missing */
const permissions: Record<Permission, true> = {
    'identities:view': true,
    'identities:manage': true,
    'sessions:view': true,
    'sessions:manage': true,
    'messages:view': true,
    'clients:view': true,
    'clients:manage': true,
    'consents:view': true,
    'consents:manage': true,
    'keys:view': true,
    'keys:manage': true,
    'trusted-issuers:view': true,
    'trusted-issuers:manage': true,
    'tokens:view': true,
    'tuples:view': true,
};

/** Every permission that can be granted apart. Administrators have all of them */
export const PERMISSIONS = Object.keys(permissions) as Permission[];
