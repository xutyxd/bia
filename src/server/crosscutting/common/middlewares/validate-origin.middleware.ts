import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { ForbiddenHTTPResponse } from '../../http-server/classes/responses/forbidden-http-response.class';
import { IHTTPMiddleware } from '../../http-server/interfaces/http-middleware.interface';

import { CommonTokens } from '../common.tokens';
import { IEnvironmentService } from '../interfaces/environment.service.interface';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/**
 * CSRF protection. The session cookie is shared by every subdomain (SameSite=Lax does not stop them),
 * so only our own pages and the frontends of `ALLOWED_ORIGINS` are allowed to change anything.
 */
@injectable()
export class ValidateOrigin implements IHTTPMiddleware {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'allowedOrigins' | 'publicUrl'>,
    ) {}

    handle(request: Request, response: Response, next: NextFunction) {
        const { method, headers } = request;
        const { allowedOrigins, publicUrl } = this.environment;
        const allowed = [new URL(publicUrl).origin, ...allowedOrigins];

        if (!SAFE_METHODS.includes(method) && !allowed.includes(headers.origin ?? '')) {
            new ForbiddenHTTPResponse('Request origin is not allowed.').reply(response);
            return;
        }

        next();
    }
}
