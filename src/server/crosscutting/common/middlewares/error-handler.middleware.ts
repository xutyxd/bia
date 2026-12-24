import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { ErrorHTTPResponse } from '../../http-server/classes/responses/error-http-response.class';

import { CommonTokens } from '../common.tokens';
import { InternalServerError } from '../errors/internal-server-error';
import { IErrorHandler } from '../interfaces/error-handler.interface';
import { ILoggerService } from '../interfaces/logger.service.interface';

/** Whatever nobody handled. Express would answer it too, but writing the stack out of the logger */
@injectable()
export class ErrorHandler implements IErrorHandler {
    constructor(@inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService) {}

    // Express knows that it handles errors by its 4 parameters
    handle(error: unknown, { method, path }: Request, response: Response, next: NextFunction) {
        const status = Number((error as { status?: unknown } | undefined)?.status);

        // Malformed requests: a body that is not JSON, too large...
        if (status >= 400 && status < 500 && !response.headersSent) {
            this.loggerService.warn('Request rejected', { method, path, status, error });
            response.sendStatus(status);
            return;
        }

        this.loggerService.error('Unhandled error', { method, path, error });

        if (response.headersSent) {
            // Too late to answer: Express closes the connection
            next(error);
            return;
        }

        new ErrorHTTPResponse(new InternalServerError()).reply(response);
    }
}
