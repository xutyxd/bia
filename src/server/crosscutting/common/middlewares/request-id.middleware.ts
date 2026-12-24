import { NextFunction, Request, Response } from 'express';
import { injectable } from 'inversify';
import { randomUUID } from 'node:crypto';

import { IHTTPMiddleware } from '../../http-server/interfaces/http-middleware.interface';

import { requestContext } from '../functions/request-context.function';

const VALID = /^[\w.:-]{1,128}$/;

/** Every request has an id: the one of the proxy, if it sends it, joins its logs with ours. Must run first */
@injectable()
export class RequestId implements IHTTPMiddleware {
    handle(request: Request, response: Response, next: NextFunction) {
        const received = request.headers['x-request-id'];
        const requestId = typeof received === 'string' && VALID.test(received) ? received : randomUUID();

        response.header('X-Request-Id', requestId);
        requestContext.run({ requestId }, next);
    }
}
