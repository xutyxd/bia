import { Routes } from '@angular/router';

import { flowGuard } from '../self-service/guards/flow.guard';
import { flowResolver } from '../self-service/resolvers/flow-resolver';
import { SelfServiceTokens } from '../self-service/self-service.tokens';

import { AccountTokens } from './account.tokens';
import { accountResolver } from './resolvers/account-resolver';

export const ACCOUNT_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./components/account-page/account-page').then((c) => c.AccountPage),
        canActivate: [flowGuard],
        data: {
            [SelfServiceTokens.TYPE]: 'settings',
        },
        resolve: {
            [SelfServiceTokens.FLOW]: flowResolver,
            [AccountTokens.ACCOUNT]: accountResolver,
        },
    },
];
