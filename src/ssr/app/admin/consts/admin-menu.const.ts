import { Permission } from '@package';

import { GRANT_PERMISSIONS } from './grant-permissions.const';

interface IAdminMenuItem {
    path: string;
    label: string;
    icon: string;
    /** Needed to see the screen: any of them, if there are several */
    permission: Permission | Permission[];
}

interface IAdminMenuGroup {
    group: string;
    code: string;
    items: IAdminMenuItem[];
}

/** One group per product of Ory, and the one of Bia itself */
export const ADMIN_MENU: IAdminMenuGroup[] = [
    {
        group: 'kratos',
        code: 'K',
        items: [
            { path: 'kratos/identities', label: 'identities', icon: 'group', permission: 'identities:view' },
            { path: 'kratos/sessions', label: 'sessions', icon: 'computer', permission: 'sessions:view' },
            { path: 'kratos/messages', label: 'messages', icon: 'mail', permission: 'messages:view' },
        ],
    },
    {
        group: 'hydra',
        code: 'H',
        items: [
            { path: 'hydra/clients', label: 'clients', icon: 'apps', permission: 'clients:view' },
            { path: 'hydra/consents', label: 'consents', icon: 'verified_user', permission: 'consents:view' },
            { path: 'hydra/keys', label: 'keys', icon: 'key', permission: 'keys:view' },
            {
                path: 'hydra/trusted-issuers',
                label: 'trusted_issuers',
                icon: 'link',
                permission: 'trusted-issuers:view',
            },
            { path: 'hydra/tokens', label: 'tokens', icon: 'confirmation_number', permission: 'tokens:view' },
        ],
    },
    {
        group: 'keto',
        code: 'P',
        items: [
            { path: 'keto/graph', label: 'relation_graph', icon: 'account_tree', permission: 'tuples:view' },
            { path: 'keto/relation-tuples', label: 'relation_tuples', icon: 'list_alt', permission: 'tuples:view' },
            { path: 'keto/check', label: 'check', icon: 'check_circle', permission: 'tuples:view' },
            { path: 'keto/expand', label: 'expand', icon: 'lan', permission: 'tuples:view' },
            { path: 'keto/namespaces', label: 'namespaces', icon: 'layers', permission: 'tuples:view' },
        ],
    },
    {
        group: 'bia',
        code: 'B',
        items: [{ path: 'access', label: 'access', icon: 'admin_panel_settings', permission: GRANT_PERMISSIONS }],
    },
];
