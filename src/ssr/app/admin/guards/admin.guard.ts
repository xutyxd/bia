import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { BiaApiError } from '@package';

import { NavigationService } from '@common/services/navigation.service';

import { MeService } from '../services/me.service';

interface IAdminGuardOptions {
    /** Where to send who can use some screen of the administration. By default they stay in the route */
    granted?: string;
    /** Where to send the rest of the users */
    denied: string;
}

/** Only decides which screen to show: the API checks the permission again on every request */
export function adminGuard({ granted, denied }: IAdminGuardOptions): CanActivateFn {
    return async (_route, state) => {
        const router = inject(Router);
        const navigationService = inject(NavigationService);
        const meService = inject(MeService);

        try {
            const { permissions } = await meService.load();

            if (!permissions.length) {
                return router.parseUrl(denied);
            }

            return granted ? router.parseUrl(granted) : true;
        } catch (error) {
            if (error instanceof BiaApiError && error.status === 401) {
                navigationService.toLogin(state.url);
                return false;
            }

            return router.parseUrl('/error');
        }
    };
}
