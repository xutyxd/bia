import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { Permission } from '../../../package';

import { ForbiddenHTTPResponse } from '../../crosscutting/http-server/classes/responses';
import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../crosscutting/ory';

import { AuthTokens } from '../auth.tokens';
import { IAuthService } from '../interfaces/auth.service.interface';
import { ICurrentSession } from '../interfaces/current-session.interface';
import { IValidatePermission } from '../interfaces/validate-permission.interface';

/** Requires a permission of the administration. Must run after ValidateSession */
@injectable()
export class ValidatePermission implements IValidatePermission {
    constructor(
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {}

    public for(permission?: Permission | Permission[]): IHTTPMiddleware {
        return {
            handle: (_request: Request, response: Response, next: NextFunction) =>
                this.validate(response, next, permission),
        };
    }

    private async validate(response: Response, next: NextFunction, permission?: Permission | Permission[]) {
        const { identity } = response.locals['session'] as ICurrentSession;

        try {
            const allowed = permission
                ? await this.authService.can(identity.id, permission)
                : await this.authService.isAdmin(identity.id);

            if (!allowed) {
                new ForbiddenHTTPResponse(
                    permission
                        ? `The permission ${[permission].flat().join(' or ')} is required.`
                        : 'Administrator permission is required.',
                ).reply(response);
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
