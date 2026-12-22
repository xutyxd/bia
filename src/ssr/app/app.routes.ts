import { Routes } from '@angular/router';

import { adminGuard } from '@admin/guards/admin.guard';

import { translationResolver } from '@common/resolvers/translation-resolver';

export const routes: Routes = [
    {
        path: '',
        resolve: {
            translation: translationResolver,
        },
        children: [
            {
                path: '',
                pathMatch: 'full',
                // Kratos sends here after the login: administrators to their screens, the rest to their account
                canActivate: [adminGuard({ granted: '/admin', denied: '/settings' })],
                children: [],
            },
            {
                path: 'admin',
                loadChildren: () => import('./admin/admin.routes').then((r) => r.ADMIN_ROUTES),
            },
            {
                // Configured in Kratos as `ui_url` of the settings flow
                path: 'settings',
                loadChildren: () => import('./account/account.routes').then((r) => r.ACCOUNT_ROUTES),
            },
            {
                // Configured in Hydra as `urls.login`, `urls.consent` and `urls.logout`
                path: 'oauth2',
                loadChildren: () => import('./oauth2/oauth2.routes').then((r) => r.OAUTH2_ROUTES),
            },
            {
                path: '',
                loadChildren: () => import('./self-service/self-service.routes').then((r) => r.SELF_SERVICE_ROUTES),
            },
        ],
    },
];
