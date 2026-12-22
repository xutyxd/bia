import { Routes } from '@angular/router';

export const KRATOS_ROUTES: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'identities',
    },
    {
        path: 'identities',
        loadComponent: () => import('./components/identity-list/identity-list').then((c) => c.IdentityList),
    },
    {
        path: 'identities/:identityId',
        loadComponent: () => import('./components/identity-detail/identity-detail').then((c) => c.IdentityDetail),
    },
    {
        path: 'sessions',
        loadComponent: () => import('./components/session-list/session-list').then((c) => c.SessionList),
    },
    {
        path: 'messages',
        loadComponent: () => import('./components/message-list/message-list').then((c) => c.MessageList),
    },
];
