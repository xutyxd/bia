import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';

import { NavigationService } from '@common/services/navigation.service';

/** A flow is created by Kratos, after a redirect of the server: Angular can not open the screen by itself */
export const flowGuard: CanActivateFn = (route, state) => {
    if (route.queryParamMap.has('flow')) {
        return true;
    }

    inject(NavigationService).toServer(state.url);

    return false;
};
