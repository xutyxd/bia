import { Routes } from '@angular/router';

import { firstScreenGuard, permissionGuard } from '../guards/permission.guard';

export const KRATOS_ROUTES: Routes = [
    {
        path: '',
        pathMatch: 'full',
        canActivate: [firstScreenGuard('kratos')],
        children: [],
    },
    {
        path: 'identities',
        canActivate: [permissionGuard('identities:view')],
        loadComponent: () => import('./components/identity-list/identity-list').then((c) => c.IdentityList),
    },
    {
        path: 'identities/:identityId',
        canActivate: [permissionGuard('identities:view')],
        loadComponent: () => import('./components/identity-detail/identity-detail').then((c) => c.IdentityDetail),
    },
    {
        path: 'sessions',
        canActivate: [permissionGuard('sessions:view')],
        loadComponent: () => import('./components/session-list/session-list').then((c) => c.SessionList),
    },
    {
        path: 'messages',
        canActivate: [permissionGuard('messages:view')],
        loadComponent: () => import('./components/message-list/message-list').then((c) => c.MessageList),
    },
];
