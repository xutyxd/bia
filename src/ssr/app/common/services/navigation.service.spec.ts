import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { NavigationService } from './navigation.service';

describe('NavigationService', () => {
    const location = {
        origin: 'http://localhost',
        pathname: '/admin/kratos/sessions',
        search: '?a=1',
        assign: vi.fn(),
    };
    let service: NavigationService;

    beforeEach(() => {
        location.assign.mockReset();
        TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: { location } }] });
        service = TestBed.inject(NavigationService);
    });

    describe('NavigationService toLogin', () => {
        it('should return to the current screen by default', () => {
            service.toLogin();

            expect(location.assign).toHaveBeenCalledWith(
                '/login?return_to=http%3A%2F%2Flocalhost%2Fadmin%2Fkratos%2Fsessions%3Fa%3D1',
            );
        });

        it('should return to the given path', () => {
            service.toLogin('/admin/kratos/messages');

            expect(location.assign).toHaveBeenCalledWith(
                '/login?return_to=http%3A%2F%2Flocalhost%2Fadmin%2Fkratos%2Fmessages',
            );
        });
    });

    describe('NavigationService toServer', () => {
        it('should leave Angular', () => {
            service.toServer('/settings');

            expect(location.assign).toHaveBeenCalledWith('/settings');
        });
    });
});
