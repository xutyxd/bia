import { Permission } from '@package';

/** The ones that let give others access to an area: with any of them there is something to do in the accesses */
export const GRANT_PERMISSIONS: Permission[] = [
    'identities:grant',
    'sessions:grant',
    'messages:grant',
    'clients:grant',
    'consents:grant',
    'keys:grant',
    'trusted-issuers:grant',
    'tokens:grant',
    'tuples:grant',
];
