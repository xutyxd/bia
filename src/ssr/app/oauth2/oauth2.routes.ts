import { Routes } from '@angular/router';

import { OAuth2Tokens } from './oauth2.tokens';
import { oauth2RequestResolver } from './resolvers/oauth2-request-resolver';

/** Screens configured in Hydra as `urls.login`, `urls.consent` and `urls.logout` (see `ory/hydra.yml`) */
export const OAUTH2_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () =>
            import('../self-service/components/self-service-layout/self-service-layout').then(
                (c) => c.SelfServiceLayout,
            ),
        children: [
            {
                path: 'login',
                loadComponent: () =>
                    import('./components/oauth2-login-page/oauth2-login-page').then((c) => c.OAuth2LoginPage),
                resolve: {
                    [OAuth2Tokens.STATE]: oauth2RequestResolver('login'),
                },
            },
            {
                path: 'consent',
                loadComponent: () =>
                    import('./components/oauth2-consent-page/oauth2-consent-page').then((c) => c.OAuth2ConsentPage),
                resolve: {
                    [OAuth2Tokens.STATE]: oauth2RequestResolver('consent'),
                },
            },
            {
                path: 'logout',
                loadComponent: () =>
                    import('./components/oauth2-logout-page/oauth2-logout-page').then((c) => c.OAuth2LogoutPage),
                resolve: {
                    [OAuth2Tokens.STATE]: oauth2RequestResolver('logout'),
                },
            },
        ],
    },
];
