import { inject, injectable } from 'inversify';

import { CommonTokens, ILoggerService } from '../../common';
import { InternalServerError } from '../../common/errors/internal-server-error';

import {
    BadRequestHTTPResponse,
    ConflictHTTPResponse,
    ErrorHTTPResponse,
    ForbiddenHTTPResponse,
    NotFoundHTTPResponse,
    UnauthenticatedHTTPResponse,
} from '../../http-server/classes/responses';

import { IOryErrorService } from '../interfaces/ory-error.service.interface';

/** Translates errors of the Ory APIs to the error responses of this API */
@injectable()
export class OryErrorService implements IOryErrorService {
    constructor(@inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService) {}

    /** Each SDK has its own ResponseError class: all of them carry the response */
    private isResponseError(error: unknown): error is Error & { response: Response } {
        return error instanceof Error && error.name === 'ResponseError' && 'response' in error;
    }

    /** Kratos and Keto answer `{ error: { reason, message } }`, Hydra `{ error, error_description }` */
    private async reason(response: Response) {
        const body = await response.json().catch(() => undefined);

        return (body?.error?.reason ||
            body?.error?.message ||
            body?.error_description ||
            response.statusText) as string;
    }

    public async toResponse(error: unknown): Promise<ErrorHTTPResponse> {
        let reason: string | undefined;

        if (this.isResponseError(error)) {
            reason = await this.reason(error.response);

            switch (error.response.status) {
                case 400:
                    return new BadRequestHTTPResponse([], reason);

                case 401:
                    return new UnauthenticatedHTTPResponse();

                case 403:
                    return new ForbiddenHTTPResponse(reason);

                case 404:
                // Flow expired: for us it does not exist anymore
                case 410:
                    return new NotFoundHTTPResponse(reason);

                case 409:
                    return new ConflictHTTPResponse(reason);
            }
        }

        this.loggerService.error('Request to Ory failed', { reason, error });

        return new ErrorHTTPResponse(new InternalServerError());
    }
}
