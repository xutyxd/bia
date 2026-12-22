import { DOCUMENT, FactoryProvider, inject } from '@angular/core';

import { BiaApiClient } from '@package';

import { CommonTokens } from '../common.tokens';
import { NavigationService } from '../services/navigation.service';

/** What needs a session to work: losing it sends the user to the login. The rest decide what to do by themselves */
const PRIVATE_PATHS = ['/api/admin/', '/api/me/'];

/** Client for the browser */
export function provideAuthApi(): FactoryProvider {
    return {
        provide: CommonTokens.AUTH_API,
        useFactory: () => {
            const navigationService = inject(NavigationService);

            return new BiaApiClient(inject(DOCUMENT).location.origin, {
                // The session can expire or be revoked while the user works
                onUnauthenticated: (path) => {
                    if (PRIVATE_PATHS.some((prefix) => path.startsWith(prefix))) {
                        navigationService.toLogin();
                    }
                },
            });
        },
    };
}
