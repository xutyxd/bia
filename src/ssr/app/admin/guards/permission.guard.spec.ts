import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';

import { Permission } from '@package';

import { getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';

import { MeService } from '../services/me.service';

import { firstScreenGuard, permissionGuard } from './permission.guard';

function run(guard: CanActivateFn, permissions: Permission[]) {
    TestBed.configureTestingModule({
        providers: [provideRouter([]), { provide: MeService, useValue: getMeService(getMe({ permissions })) }],
    });
    const result = TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

    return result instanceof UrlTree ? result.toString() : result;
}

describe('permissionGuard', () => {
    it('should let in with the permission', () => {
        expect(run(permissionGuard('clients:view'), ['clients:view'])).toBe(true);
    });

    it.each<[Permission, boolean | string]>([
        ['keys:grant', true],
        ['keys:view', '/forbidden'],
    ])('should be enough with any of several (%s)', (permission, expected) => {
        expect(run(permissionGuard(['clients:grant', 'keys:grant']), [permission])).toBe(expected);
    });

    it('should not let in without it', () => {
        expect(run(permissionGuard('clients:manage'), ['clients:view'])).toBe('/forbidden');
    });
});

describe('firstScreenGuard', () => {
    it('should skip the screens the user can not see', () => {
        expect(run(firstScreenGuard(), ['keys:view', 'tuples:view'])).toBe('/admin/hydra/keys');
    });

    it('should stay in the group', () => {
        expect(run(firstScreenGuard('keto'), ['keys:view', 'tuples:view'])).toBe('/admin/keto/graph');
    });

    it('should say when there is nothing to see in the group', () => {
        expect(run(firstScreenGuard('kratos'), ['keys:view'])).toBe('/forbidden');
    });
});
