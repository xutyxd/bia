import { Routes } from '@angular/router';

import { firstScreenGuard, permissionGuard } from '../guards/permission.guard';

export const HYDRA_ROUTES: Routes = [
    {
        path: '',
        pathMatch: 'full',
        canActivate: [firstScreenGuard('hydra')],
        children: [],
    },
    {
        path: 'clients',
        canActivate: [permissionGuard('clients:view')],
        loadComponent: () => import('./components/client-list/client-list').then((c) => c.ClientList),
    },
    {
        path: 'clients/new',
        canActivate: [permissionGuard('clients:manage')],
        loadComponent: () => import('./components/client-form/client-form').then((c) => c.ClientForm),
    },
    {
        path: 'clients/:clientId',
        canActivate: [permissionGuard('clients:view')],
        loadComponent: () => import('./components/client-form/client-form').then((c) => c.ClientForm),
    },
    {
        path: 'consents',
        canActivate: [permissionGuard('consents:view')],
        loadComponent: () => import('./components/consent-page/consent-page').then((c) => c.ConsentPage),
    },
    {
        path: 'keys',
        canActivate: [permissionGuard('keys:view')],
        loadComponent: () => import('./components/key-list/key-list').then((c) => c.KeyList),
    },
    {
        path: 'trusted-issuers',
        canActivate: [permissionGuard('trusted-issuers:view')],
        loadComponent: () =>
            import('./components/trusted-issuer-list/trusted-issuer-list').then((c) => c.TrustedIssuerList),
    },
    {
        path: 'tokens',
        canActivate: [permissionGuard('tokens:view')],
        loadComponent: () =>
            import('./components/token-introspection/token-introspection').then((c) => c.TokenIntrospection),
    },
];
