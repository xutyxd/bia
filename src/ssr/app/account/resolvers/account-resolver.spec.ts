import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

import { BiaApiError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getMe, getSession } from '@mocks/identity.mock';

import { accountResolver } from './account-resolver';

describe('accountResolver', () => {
    let authApi: ReturnType<typeof getAuthApi>;
    const sessions = { current: getSession(), others: [] };
    const run = () =>
        TestBed.runInInjectionContext(() => accountResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

    beforeEach(() => {
        authApi = getAuthApi();
        authApi.me.get.mockResolvedValue(getMe());
        authApi.me.sessions.mockResolvedValue(sessions);
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    it('should return what can be read', async () => {
        authApi.me.sessions.mockRejectedValue(new BiaApiError(500));

        await expect(run()).resolves.toStrictEqual({ me: getMe(), sessions: null });
    });

    it('should return the account, and not ask for it again in the browser', async () => {
        await expect(run()).resolves.toStrictEqual({ me: getMe(), sessions });
        await expect(run()).resolves.toStrictEqual({ me: getMe(), sessions });

        expect(authApi.me.get).toHaveBeenCalledOnce();
        expect(authApi.me.sessions).toHaveBeenCalledOnce();
    });
});
