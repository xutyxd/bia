import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { ForbiddenHTTPResponse } from '../../crosscutting/http-server/classes/responses';
import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../crosscutting/ory';

import { AuthTokens } from '../auth.tokens';
import { IAuthService } from '../interfaces/auth.service.interface';
import { ICurrentSession } from '../interfaces/current-session.interface';

/**
 * Nobody changes the account of someone who can do more in Bia: with another email it could be recovered, and its
 * permissions taken. Must run after ValidateSession, in a route with the param `identityId`
 */
@injectable()
export class ValidateTarget implements IHTTPMiddleware {
    constructor(
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {}

    public async handle(request: Request, response: Response, next: NextFunction) {
        const { identity } = response.locals['session'] as ICurrentSession;
        const { identityId } = request.params as { identityId: string };

        try {
            if (!(await this.authService.covers(identity.id, identityId))) {
                new ForbiddenHTTPResponse('The identity has permissions you do not have.').reply(response);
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
