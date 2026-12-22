import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';

import { BiaApiError } from '@package';

import { NavigationService } from '@common/services/navigation.service';

import { MeService } from '../services/me.service';

import { adminGuard } from './admin.guard';

describe('adminGuard', () => {
    const meService = { load: vi.fn() };
    const navigationService = { toLogin: vi.fn() };
    const run = async (options: Parameters<typeof adminGuard>[0]) => {
        const result = await TestBed.runInInjectionContext(() =>
            adminGuard(options)({} as ActivatedRouteSnapshot, { url: '/admin/kratos/sessions' } as RouterStateSnapshot),
        );

        return result instanceof UrlTree ? result.toString() : result;
    };

    beforeEach(() => {
        meService.load.mockReset();
        navigationService.toLogin.mockReset();
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                { provide: MeService, useValue: meService },
                { provide: NavigationService, useValue: navigationService },
            ],
        });
    });

    it('should go to the login without session, to come back later', async () => {
        meService.load.mockRejectedValue(new BiaApiError(401));

        await expect(run({ denied: '/forbidden' })).resolves.toBe(false);
        expect(navigationService.toLogin).toHaveBeenCalledWith('/admin/kratos/sessions');
    });

    it('should go to the error screen when the permission can not be checked', async () => {
        meService.load.mockRejectedValue(new BiaApiError(500));

        await expect(run({ denied: '/forbidden' })).resolves.toBe('/error');
    });

    it('should send away users that are not administrators', async () => {
        meService.load.mockResolvedValue({ admin: false });

        await expect(run({ granted: '/admin', denied: '/settings' })).resolves.toBe('/settings');
    });

    it('should let administrators in', async () => {
        meService.load.mockResolvedValue({ admin: true });

        await expect(run({ denied: '/forbidden' })).resolves.toBe(true);
    });

    it('should send administrators to the given screen', async () => {
        meService.load.mockResolvedValue({ admin: true });

        await expect(run({ granted: '/admin', denied: '/settings' })).resolves.toBe('/admin');
    });
});
