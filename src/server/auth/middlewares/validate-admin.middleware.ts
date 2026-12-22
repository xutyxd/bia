import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { ForbiddenHTTPResponse } from '../../crosscutting/http-server/classes/responses';
import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../crosscutting/ory';

import { AuthTokens } from '../auth.tokens';
import { IAuthService } from '../interfaces/auth.service.interface';
import { ICurrentSession } from '../interfaces/current-session.interface';

/** Requires the administrator permission. Must run after ValidateSession */
@injectable()
export class ValidateAdmin implements IHTTPMiddleware {
    constructor(
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {}

    public async handle(_request: Request, response: Response, next: NextFunction) {
        const { identity } = response.locals['session'] as ICurrentSession;

        try {
            const isAdmin = await this.authService.isAdmin(identity.id);

            if (!isAdmin) {
                new ForbiddenHTTPResponse('Administrator permission is required.').reply(response);
                return;
            }
        } catch (error) {
            const errorResponse = await this.oryErrorService.toResponse(error);
            errorResponse.reply(response);
            return;
        }

        next();
    }
}
