import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { AuthTokens, IAuthService } from '../../../auth';
import { CommonTokens, ILoggerService } from '../../../crosscutting/common';

import { RedirectHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPRoute } from '../../../crosscutting/http-server/interfaces';

import { FlowTokens } from '../flow.tokens';
import { handledRedirect } from '../functions/handled-redirect.function';
import { IOAuth2FlowService, IOAuth2PageController } from '../interfaces';

/**
 * Screens configured in Hydra as `urls.login`, `urls.consent` and `urls.registration`. Whatever needs no decision
 * of the user is answered here with a redirect; the rest, and any error, is rendered by Angular.
 */
@injectable()
export class OAuth2PageController implements IOAuth2PageController {
    public readonly path = '/oauth2';
    public routes: IHTTPRoute[];

    constructor(
        @inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService,
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
        @inject(FlowTokens.IOAuth2FlowService) private readonly flowService: IOAuth2FlowService,
    ) {
        this.routes = [
            { method: EHTTPMethod.GET, path: '/login', action: this.login.bind(this) },
            { method: EHTTPMethod.GET, path: '/registration', action: this.registration.bind(this) },
            { method: EHTTPMethod.GET, path: '/consent', action: this.consent.bind(this) },
        ];
    }

    private param(req: Request, name: string) {
        const value = req.query[name];

        return typeof value === 'string' && value ? value : undefined;
    }

    /** Hydra already answered this request: continue where it says. Anything else, Angular explains it */
    private async fail(error: unknown, res: Response, next: NextFunction) {
        const redirectTo = await handledRedirect(error);

        if (redirectTo) {
            new RedirectHTTPResponse(redirectTo).reply(res);
            return;
        }

        this.loggerService.warn(error);
        next();
    }

    public async login(req: Request, res: Response, next: NextFunction) {
        const challenge = this.param(req, 'login_challenge');

        if (!challenge) {
            next();
            return;
        }

        try {
            const session = await this.authService.session(req.headers.cookie);
            new RedirectHTTPResponse(await this.flowService.login(challenge, session)).reply(res);
        } catch (error) {
            await this.fail(error, res, next);
        }
    }

    /** `prompt=registration`: the account is created in Kratos, and then the login goes on */
    public registration(req: Request, res: Response) {
        new RedirectHTTPResponse(this.flowService.registrationUrl(this.param(req, 'login_challenge'))).reply(res);
    }

    public async consent(req: Request, res: Response, next: NextFunction) {
        const challenge = this.param(req, 'consent_challenge');

        if (!challenge) {
            next();
            return;
        }

        try {
            const session = await this.authService.session(req.headers.cookie);
            const redirectTo = await this.flowService.consent(challenge, session);

            if (redirectTo) {
                new RedirectHTTPResponse(redirectTo).reply(res);
                return;
            }

            next();
        } catch (error) {
            await this.fail(error, res, next);
        }
    }
}
