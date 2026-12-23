import { getFlowService } from '@mocks/flow-service.mock';
import { getLoggerService } from '@mocks/logger-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { EFlowType } from '../enums/flow-type.enum';

import { SelfServiceController } from './self-service.controller';

describe('SelfServiceController', () => {
    const flowService = getFlowService();
    const controller = new SelfServiceController(getLoggerService(), flowService);

    describe('SelfServiceController instance', () => {
        it('should have a route for each screen of Kratos', () => {
            expect(controller.routes.map(({ path }) => path)).toStrictEqual([
                '/login',
                '/registration',
                '/recovery',
                '/verification',
                '/settings',
                '/logout',
            ]);
        });
    });

    describe('SelfServiceController start', () => {
        it('should send the browser to Kratos without flow', () => {
            const response = getResponse();
            const next = vi.fn();
            const query = { return_to: 'https://auth/admin' };
            flowService.startUrl.mockReturnValue('https://kratos/start');

            controller.start(EFlowType.LOGIN, getRequest({ query, headers: {} }), response, next);

            expect(flowService.startUrl).toHaveBeenCalledWith(EFlowType.LOGIN, query, 'es');
            expect(response.status).toHaveBeenCalledWith(303);
            expect(response.header).toHaveBeenCalledWith('Location', 'https://kratos/start');
            expect(next).not.toHaveBeenCalled();
        });

        it('should start it in the language of the screens', () => {
            const headers = { cookie: 'bia-lang=en', 'accept-language': 'es' };

            controller.start(EFlowType.RECOVERY, getRequest({ query: {}, headers }), getResponse(), vi.fn());

            expect(flowService.startUrl).toHaveBeenCalledWith(EFlowType.RECOVERY, {}, 'en');
        });

        it('should let Angular render the screen with flow', () => {
            const next = vi.fn();

            controller.start(EFlowType.LOGIN, getRequest({ query: { flow: 'id' } }), getResponse(), next);

            expect(next).toHaveBeenCalledOnce();
        });
    });

    describe('SelfServiceController logout', () => {
        it('should go to the login when there is no session', async () => {
            const response = getResponse();
            flowService.logoutUrl.mockRejectedValue(new Error('No session'));

            await controller.logout(getRequest(), response);

            expect(response.header).toHaveBeenCalledWith('Location', '/login');
        });

        it('should go to Kratos to close the session', async () => {
            const response = getResponse();
            flowService.logoutUrl.mockResolvedValue('https://kratos/logout');

            await controller.logout(getRequest({ headers: { cookie: 'cookie' } }), response);

            expect(flowService.logoutUrl).toHaveBeenCalledWith('cookie');
            expect(response.header).toHaveBeenCalledWith('Location', 'https://kratos/logout');
        });
    });
});
