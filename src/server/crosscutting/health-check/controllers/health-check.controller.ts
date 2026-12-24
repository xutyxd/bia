import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import type { components } from '../../../../openapi/specification';

import { BaseError } from '../../common/errors/base-error';

import { ErrorHTTPResponse } from '../../http-server/classes/responses/error-http-response.class';
import { HTTPResponse } from '../../http-server/classes/responses/http-response.class';

import { EHTTPMethod } from '../../http-server/enums/http-method.enum';
import { IHTTPResponse } from '../../http-server/interfaces/http-response.interface';
import { IHTTPRoute } from '../../http-server/interfaces/http-route.interface';

import { CommonTokens, ILoggerService } from '../../common';
import { InternalServerError } from '../../common/errors/internal-server-error';

import { HealthCheckTokens } from '../health-check.tokens';
import { IHealthCheckController } from '../interfaces/health-check.controller.interface';
import { IHealthCheckService } from '../interfaces/health-check.service.interface';

@injectable()
export class HealthCheckController implements IHealthCheckController {
    public readonly path = '/health-check';

    public routes: IHTTPRoute[];

    constructor(
        @inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService,
        @inject(HealthCheckTokens.IHealthCheckService)
        private readonly healthCheckService: IHealthCheckService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '',
            },
        ];
    }

    public get(req: Request, res: Response) {
        let response: IHTTPResponse<components['schemas']['health-check.model'] | BaseError>;

        try {
            const healthCheck = this.healthCheckService.get();
            response = new HTTPResponse({ code: 200, ...healthCheck }, {});
        } catch (error) {
            this.loggerService.error('Health check failed', { error });

            const err = new InternalServerError();
            response = new ErrorHTTPResponse(err);
        }

        response.reply(res);
    }
}
