import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, RouterStateSnapshot } from '@angular/router';

import { BiaApiError, FlowError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';

import { flowErrorResolver } from './flow-error-resolver';

describe('flowErrorResolver', () => {
    const authApi = getAuthApi();
    const run = (params: Record<string, string>) => {
        const route = { queryParamMap: convertToParamMap(params) } as ActivatedRouteSnapshot;

        return TestBed.runInInjectionContext(
            () => flowErrorResolver(route, {} as RouterStateSnapshot) as Promise<FlowError | null>,
        );
    };

    beforeEach(() => {
        authApi.selfService.error.mockReset();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    it('should return null without id', async () => {
        await expect(run({})).resolves.toBeNull();
        expect(authApi.selfService.error).not.toHaveBeenCalled();
    });

    it('should return null when the error can not be read', async () => {
        authApi.selfService.error.mockRejectedValue(new BiaApiError(404));

        await expect(run({ id: 'error' })).resolves.toBeNull();
    });

    it('should return the error, and not ask for it again in the browser', async () => {
        const flowError = { id: 'error', message: 'Forbidden' };
        authApi.selfService.error.mockResolvedValue(flowError);

        await expect(run({ id: 'error' })).resolves.toStrictEqual(flowError);
        await expect(run({ id: 'error' })).resolves.toStrictEqual(flowError);
        expect(authApi.selfService.error).toHaveBeenCalledExactlyOnceWith('error');
    });
});
