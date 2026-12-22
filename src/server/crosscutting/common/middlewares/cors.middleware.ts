import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { NoContentHTTPResponse } from '../../http-server/classes/responses/no-content-http-response.class';
import { IHTTPMiddleware } from '../../http-server/interfaces/http-middleware.interface';

import { CommonTokens } from '../common.tokens';
import { IEnvironmentService } from '../interfaces/environment.service.interface';

/** Lets the frontends of `ALLOWED_ORIGINS` call the API from the browser, with the session of the user */
@injectable()
export class CORS implements IHTTPMiddleware {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'allowedOrigins'>,
    ) {}

    handle(request: Request, response: Response, next: NextFunction) {
        const { method, headers, path } = request;

        if (!path.startsWith('/api/')) {
            next();
            return;
        }

        response.header('Vary', 'Origin');

        if (!headers.origin || !this.environment.allowedOrigins.includes(headers.origin)) {
            next();
            return;
        }

        response.header('Access-Control-Allow-Origin', headers.origin);
        response.header('Access-Control-Allow-Credentials', 'true');

        if (method === 'OPTIONS') {
            response.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
            response.header('Access-Control-Allow-Headers', 'Content-Type');
            new NoContentHTTPResponse().reply(response);
            return;
        }

        next();
    }
}
