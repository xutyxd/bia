import { FrontendApi } from '@ory/kratos-client-fetch';

import { FLOW_ID, getKratosFlow } from '@mocks/ory.mock';

import { EFlowType } from '../enums/flow-type.enum';

import { FlowService } from './flow.service';

describe('FlowService', () => {
    const frontendApi = {
        getLoginFlow: vi.fn(),
        getRegistrationFlow: vi.fn(),
        getRecoveryFlow: vi.fn(),
        getVerificationFlow: vi.fn(),
        getSettingsFlow: vi.fn(),
        getFlowError: vi.fn(),
        createBrowserLogoutFlow: vi.fn(),
    };
    const environment = { kratosBrowserUrl: 'https://kratos', publicUrl: 'https://auth' };
    const service = new FlowService(environment, frontendApi as unknown as FrontendApi);

    describe('FlowService get', () => {
        it.each([
            [EFlowType.LOGIN, 'getLoginFlow'],
            [EFlowType.REGISTRATION, 'getRegistrationFlow'],
            [EFlowType.RECOVERY, 'getRecoveryFlow'],
            [EFlowType.VERIFICATION, 'getVerificationFlow'],
            [EFlowType.SETTINGS, 'getSettingsFlow'],
        ] as const)('should read a %s flow with the cookie of the browser', async (type, method) => {
            frontendApi[method].mockResolvedValue(getKratosFlow());

            const flow = await service.get(type, FLOW_ID, 'cookie');

            expect(flow.id).toBe(FLOW_ID);
            expect(frontendApi[method]).toHaveBeenCalledWith({ id: FLOW_ID, cookie: 'cookie' });
        });
    });

    describe('FlowService error', () => {
        it('should use a default message when Kratos gives nothing', async () => {
            frontendApi.getFlowError.mockResolvedValue({ id: 'error' });

            const error = await service.error('error');

            expect(error).toStrictEqual({ id: 'error', code: undefined, message: 'Unknown error', reason: undefined });
        });

        it('should return code, message and reason', async () => {
            frontendApi.getFlowError.mockResolvedValue({
                id: 'error',
                error: { code: 403, message: 'Forbidden', reason: 'CSRF', debug: 'internal' },
            });

            const error = await service.error('error');

            expect(error).toStrictEqual({ id: 'error', code: 403, message: 'Forbidden', reason: 'CSRF' });
        });
    });

    describe('FlowService startUrl', () => {
        it('should ignore params that Kratos does not need', () => {
            const url = service.startUrl(EFlowType.LOGIN, { other: 'x', refresh: ['true'] }, 'es');

            expect(url).toBe('https://kratos/self-service/login/browser?lang=es');
        });

        it('should keep where to return', () => {
            const url = service.startUrl(EFlowType.LOGIN, { return_to: 'https://auth/admin', refresh: 'true' }, 'es');

            expect(url).toBe(
                'https://kratos/self-service/login/browser?refresh=true&return_to=https%3A%2F%2Fauth%2Fadmin&lang=es',
            );
        });

        it('should say the language for the emails of the flow, not the one of the query', () => {
            const url = service.startUrl(EFlowType.RECOVERY, { lang: 'es' }, 'en');

            expect(url).toBe('https://kratos/self-service/recovery/browser?lang=en');
        });
    });

    describe('FlowService logoutUrl', () => {
        it('should return to the login', async () => {
            frontendApi.createBrowserLogoutFlow.mockResolvedValue({ logout_url: 'https://kratos/logout' });

            await expect(service.logoutUrl('cookie')).resolves.toBe('https://kratos/logout');
            expect(frontendApi.createBrowserLogoutFlow).toHaveBeenCalledWith({
                cookie: 'cookie',
                returnTo: 'https://auth/login',
            });
        });
    });
});
