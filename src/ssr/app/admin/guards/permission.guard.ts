import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Permission } from '@package';

import { ADMIN_MENU } from '../consts/admin-menu.const';
import { MeService } from '../services/me.service';

/** Screens below `adminGuard`, which already loaded who the user is. The API checks the permission again */
export function permissionGuard(permission: Permission | Permission[]): CanActivateFn {
    return () => inject(MeService).can(permission) || inject(Router).parseUrl('/forbidden');
}

/** Sends to the first screen the user can see, of all of them or of one group */
export function firstScreenGuard(group?: string): CanActivateFn {
    return () => {
        const meService = inject(MeService);
        const item = ADMIN_MENU.filter((section) => !group || section.group === group)
            .flatMap(({ items }) => items)
            .find(({ permission }) => meService.can(permission));

        return inject(Router).parseUrl(item ? `/admin/${item.path}` : '/forbidden');
    };
}
