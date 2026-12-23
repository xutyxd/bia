import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getAdmin, getMe } from '@mocks/identity.mock';

import { MeService } from './me.service';

describe('MeService', () => {
    describe('MeService load', () => {
        it('should keep the identity of the session', async () => {
            const authApi = getAuthApi();
            authApi.me.get.mockResolvedValue(getMe());
            TestBed.configureTestingModule({ providers: [...provideAppTesting(authApi), MeService] });
            const service = TestBed.inject(MeService);

            expect(service.can('clients:view')).toBe(false);
            await expect(service.load()).resolves.toStrictEqual(getMe());
            expect(service.me()).toStrictEqual(getMe());
        });
    });

    describe('MeService can', () => {
        const load = async (me = getMe()) => {
            const authApi = getAuthApi();
            authApi.me.get.mockResolvedValue(me);
            TestBed.configureTestingModule({ providers: [...provideAppTesting(authApi), MeService] });
            const service = TestBed.inject(MeService);
            await service.load();

            return service;
        };

        it('should only allow what was granted', async () => {
            const service = await load(getMe({ permissions: ['clients:view'] }));

            expect(service.can('clients:view')).toBe(true);
            expect(service.can('clients:manage')).toBe(false);
            expect(service.admin()).toBe(false);
        });

        it('should know who is administrator', async () => {
            const service = await load(getAdmin());

            expect(service.can('clients:manage')).toBe(true);
            expect(service.admin()).toBe(true);
        });
    });
});
