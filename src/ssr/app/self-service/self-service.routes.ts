import { Routes } from '@angular/router';

import { flowGuard } from './guards/flow.guard';
import { flowErrorResolver } from './resolvers/flow-error-resolver';
import { flowResolver } from './resolvers/flow-resolver';
import { SelfServiceTokens } from './self-service.tokens';

/** Paths configured in Kratos as `ui_url` of each flow. The one of settings is in `account.routes.ts` */
const FLOW_TYPES = ['login', 'registration', 'recovery', 'verification'];

export const SELF_SERVICE_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () =>
            import('./components/self-service-layout/self-service-layout').then((c) => c.SelfServiceLayout),
        children: [
            ...FLOW_TYPES.map((type) => ({
                path: type,
                loadComponent: () => import('./components/flow-page/flow-page').then((c) => c.FlowPage),
                canActivate: [flowGuard],
                data: {
                    [SelfServiceTokens.TYPE]: type,
                },
                resolve: {
                    [SelfServiceTokens.FLOW]: flowResolver,
                },
            })),
            {
                path: 'forbidden',
                loadComponent: () => import('./components/forbidden-page/forbidden-page').then((c) => c.ForbiddenPage),
            },
            {
                path: 'error',
                loadComponent: () =>
                    import('./components/flow-error-page/flow-error-page').then((c) => c.FlowErrorPage),
                resolve: {
                    [SelfServiceTokens.FLOW_ERROR]: flowErrorResolver,
                },
            },
            {
                path: '**',
                redirectTo: 'error',
            },
        ],
    },
];
