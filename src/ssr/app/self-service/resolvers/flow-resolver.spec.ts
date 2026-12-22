import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, RouterStateSnapshot } from '@angular/router';

import { BiaApiError, Flow } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getFlow } from '@mocks/flow.mock';

import { flowResolver } from './flow-resolver';

describe('flowResolver', () => {
    const authApi = getAuthApi();
    const run = () => {
        const route = { data: { type: 'login' }, queryParamMap: convertToParamMap({ flow: 'id' }) };

        return TestBed.runInInjectionContext(
            () =>
                flowResolver(
                    route as unknown as ActivatedRouteSnapshot,
                    {} as RouterStateSnapshot,
                ) as Promise<Flow | null>,
        );
    };

    beforeEach(() => {
        authApi.selfService.flow.mockReset();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    it('should return null when the flow can not be read', async () => {
        authApi.selfService.flow.mockRejectedValue(new BiaApiError(404));

        await expect(run()).resolves.toBeNull();
    });

    it('should return the flow, and not ask for it again in the browser', async () => {
        const flow = getFlow();
        authApi.selfService.flow.mockResolvedValue(flow);

        await expect(run()).resolves.toStrictEqual(flow);
        await expect(run()).resolves.toStrictEqual(flow);
        expect(authApi.selfService.flow).toHaveBeenCalledExactlyOnceWith('login', 'id');
    });
});
