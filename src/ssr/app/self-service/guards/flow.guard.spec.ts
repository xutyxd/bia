import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, RouterStateSnapshot } from '@angular/router';

import { NavigationService } from '@common/services/navigation.service';

import { flowGuard } from './flow.guard';

describe('flowGuard', () => {
    const navigationService = { toServer: vi.fn() };
    const run = (params: Record<string, string>) => {
        const route = { queryParamMap: convertToParamMap(params) } as ActivatedRouteSnapshot;

        return TestBed.runInInjectionContext(() => flowGuard(route, { url: '/settings' } as RouterStateSnapshot));
    };

    beforeEach(() => {
        navigationService.toServer.mockReset();
        TestBed.configureTestingModule({
            providers: [{ provide: NavigationService, useValue: navigationService }],
        });
    });

    it('should leave Angular to start a flow when there is none', () => {
        expect(run({})).toBe(false);
        expect(navigationService.toServer).toHaveBeenCalledWith('/settings');
    });

    it('should show the screen of a flow', () => {
        expect(run({ flow: 'id' })).toBe(true);
        expect(navigationService.toServer).not.toHaveBeenCalled();
    });
});
