import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getMe } from '@mocks/identity.mock';

import { MeService } from './me.service';

describe('MeService', () => {
    describe('MeService load', () => {
        it('should keep the identity of the session', async () => {
            const authApi = getAuthApi();
            authApi.me.get.mockResolvedValue(getMe());
            TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
            const service = TestBed.inject(MeService);

            await expect(service.load()).resolves.toStrictEqual(getMe());
            expect(service.me()).toStrictEqual(getMe());
        });
    });
});
