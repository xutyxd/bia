import { Request, Response } from 'express';

import { IHealthCheck } from '../interfaces/health-check.interface';
import { IHealthCheckService } from '../interfaces/health-check.service.interface';
import { HealthCheckService } from '../services/health-check.service';
import { HealthCheckController } from './health-check.controller';
import { ILoggerService } from '../../common';

describe('HealthCheckController', () => {
    let logService: ILoggerService;
    let healthCheckService: HealthCheckService;
    let request: Request;
    let response: Response;

    beforeEach(() => {
        logService = {
            info: () => {},
            warn: () => {},
            error: () => {},
            audit: () => {},
        };
        healthCheckService = new HealthCheckService({});
        request = {} as Request;
        response = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            header: vi.fn().mockReturnThis(),
            send: vi.fn().mockReturnThis(),
            emit: vi.fn(),
        } as Partial<Response> as Response;
    });

    describe('HealthCheckController instance', () => {
        it('should instance', () => {
            const instance = new HealthCheckController(logService, healthCheckService);

            expect(instance).toBeInstanceOf(HealthCheckController);
        });
    });

    describe('HealthCheckController get', () => {
        it('should return 500 code error when the service breaks', () => {
            const service: IHealthCheckService = new (class {
                get(): IHealthCheck {
                    throw new Error('Error');
                }
            })();
            const instance = new HealthCheckController(logService, service);

            instance.get(request, response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should return 200 code', () => {
            const instance = new HealthCheckController(logService, healthCheckService);

            instance.get(request, response);

            expect(response.status).toHaveBeenCalledWith(200);
        });
    });
});
