import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, RouterStateSnapshot } from '@angular/router';

import { BiaApiError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';

import { IOAuth2State } from '../interfaces/oauth2-state.interface';

import { oauth2RequestResolver } from './oauth2-request-resolver';

describe('oauth2RequestResolver', () => {
    const authApi = getAuthApi();
    const run = (type: 'login' | 'consent' | 'logout', params: Record<string, string>) => {
        const route = { queryParamMap: convertToParamMap(params) } as ActivatedRouteSnapshot;

        return TestBed.runInInjectionContext(
            () => oauth2RequestResolver(type)(route, {} as RouterStateSnapshot) as Promise<IOAuth2State<unknown>>,
        );
    };

    beforeEach(() => {
        authApi.oauth2.login.get.mockReset();
        authApi.oauth2.consent.get.mockReset();
        authApi.oauth2.logout.get.mockReset();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    it('should answer 400 without challenge', async () => {
        await expect(run('login', {})).resolves.toStrictEqual({ request: null, status: 400 });
        expect(authApi.oauth2.login.get).not.toHaveBeenCalled();
    });

    it('should answer the status of the API when the request can not be read', async () => {
        authApi.oauth2.consent.get.mockRejectedValue(new BiaApiError(403));

        await expect(run('consent', { consent_challenge: 'c' })).resolves.toStrictEqual({ request: null, status: 403 });
    });

    it('should answer 500 when the API can not be reached', async () => {
        authApi.oauth2.logout.get.mockRejectedValue(new TypeError('Failed to fetch'));

        await expect(run('logout', { logout_challenge: 'c' })).resolves.toStrictEqual({ request: null, status: 500 });
    });

    it('should return the request, and not ask for it again in the browser', async () => {
        authApi.oauth2.login.get.mockResolvedValue({ challenge: 'c' });

        await expect(run('login', { login_challenge: 'c' })).resolves.toStrictEqual({
            request: { challenge: 'c' },
            status: 200,
        });
        await expect(run('login', { login_challenge: 'c' })).resolves.toMatchObject({ status: 200 });
        expect(authApi.oauth2.login.get).toHaveBeenCalledExactlyOnceWith('c');
    });
});
