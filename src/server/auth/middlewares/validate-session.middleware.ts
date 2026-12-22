import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { UnauthenticatedHTTPResponse } from '../../crosscutting/http-server/classes/responses';
import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../crosscutting/ory';

import { AuthTokens } from '../auth.tokens';
import { IAuthService } from '../interfaces/auth.service.interface';

/** Requires a Kratos session and leaves it on `response.locals` */
@injectable()
export class ValidateSession implements IHTTPMiddleware {
    constructor(
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {}

    public async handle(request: Request, response: Response, next: NextFunction) {
        try {
            const session = await this.authService.session(request.headers.cookie);

            if (!session) {
                new UnauthenticatedHTTPResponse().reply(response);
                return;
            }

            response.locals['session'] = session;
        } catch (error) {
            const errorResponse = await this.oryErrorService.toResponse(error);
            errorResponse.reply(response);
            return;
        }

        next();
    }
}
