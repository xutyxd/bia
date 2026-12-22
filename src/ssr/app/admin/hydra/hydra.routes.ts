import { Routes } from '@angular/router';

export const HYDRA_ROUTES: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'clients',
    },
    {
        path: 'clients',
        loadComponent: () => import('./components/client-list/client-list').then((c) => c.ClientList),
    },
    {
        path: 'clients/new',
        loadComponent: () => import('./components/client-form/client-form').then((c) => c.ClientForm),
    },
    {
        path: 'clients/:clientId',
        loadComponent: () => import('./components/client-form/client-form').then((c) => c.ClientForm),
    },
    {
        path: 'consents',
        loadComponent: () => import('./components/consent-page/consent-page').then((c) => c.ConsentPage),
    },
    {
        path: 'keys',
        loadComponent: () => import('./components/key-list/key-list').then((c) => c.KeyList),
    },
    {
        path: 'trusted-issuers',
        loadComponent: () =>
            import('./components/trusted-issuer-list/trusted-issuer-list').then((c) => c.TrustedIssuerList),
    },
    {
        path: 'tokens',
        loadComponent: () =>
            import('./components/token-introspection/token-introspection').then((c) => c.TokenIntrospection),
    },
];
