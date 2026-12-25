import { Permission } from '../../../package';

/** As a record, so TypeScript complains when one of the API is missing */
const permissions: Record<Permission, true> = {
    'identities:view': true,
    'identities:manage': true,
    'identities:grant': true,
    'sessions:view': true,
    'sessions:manage': true,
    'sessions:grant': true,
    'messages:view': true,
    'messages:grant': true,
    'clients:view': true,
    'clients:manage': true,
    'clients:grant': true,
    'consents:view': true,
    'consents:manage': true,
    'consents:grant': true,
    'keys:view': true,
    'keys:manage': true,
    'keys:grant': true,
    'trusted-issuers:view': true,
    'trusted-issuers:manage': true,
    'trusted-issuers:grant': true,
    'tokens:view': true,
    'tokens:grant': true,
    'tuples:view': true,
    'tuples:grant': true,
};

/** Every permission that can be granted apart. Administrators have all of them */
export const PERMISSIONS = Object.keys(permissions) as Permission[];

/** The ones that let give access to an area. Any of them opens the screen of accesses */
export const GRANT_PERMISSIONS = PERMISSIONS.filter((permission) => permission.endsWith(':grant'));
