import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { CommonTokens, IEnvironmentService, ILoggerService } from '../../crosscutting/common';
import { RedirectHTTPResponse } from '../../crosscutting/http-server/classes/responses';
import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';

import { AuthTokens } from '../auth.tokens';
import { IAuthService } from '../interfaces/auth.service.interface';

/**
 * Requires an administrator to open a page. Unlike ValidateSession and ValidateAdmin, made for the API, it answers
 * with the screen that explains what happens. Without a clear yes, nobody gets in
 */
@injectable()
export class ValidateAdminPage implements IHTTPMiddleware {
    constructor(
        @inject(CommonTokens.IEnvironmentService) private readonly environment: Pick<IEnvironmentService, 'publicUrl'>,
        @inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService,
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
    ) {}

    /** Screen to send the user to, or none for an administrator */
    private async redirectTo({ headers, originalUrl }: Request) {
        try {
            const session = await this.authService.session(headers.cookie);

            if (!session) {
                const params = new URLSearchParams({ return_to: `${this.environment.publicUrl}${originalUrl}` });

                return `/login?${params}`;
            }

            return (await this.authService.isAdmin(session.identity.id)) ? undefined : '/forbidden';
        } catch (error) {
            this.loggerService.error(error);

            return '/error';
        }
    }

    public async handle(request: Request, response: Response, next: NextFunction) {
        const redirectTo = await this.redirectTo(request);

        if (redirectTo) {
            new RedirectHTTPResponse(redirectTo).reply(response);
            return;
        }

        next();
    }
}
