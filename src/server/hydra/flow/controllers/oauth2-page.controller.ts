import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { AuthTokens, IAuthService } from '../../../auth';
import { audit, redirectClient } from '../../../crosscutting/audit';
import { CommonTokens, ILoggerService } from '../../../crosscutting/common';

import { RedirectHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPRoute } from '../../../crosscutting/http-server/interfaces';

import { FlowTokens } from '../flow.tokens';
import { handledRedirect } from '../functions/handled-redirect.function';
import { IOAuth2FlowService, IOAuth2PageController } from '../interfaces';

/**
 * Screens configured in Hydra as `urls.login`, `urls.consent`, `urls.logout` and `urls.registration`. Whatever needs no decision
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
            { method: EHTTPMethod.GET, path: '/login', action: this.login.bind(this), audit: 'oauth2.login.accept' },
            { method: EHTTPMethod.GET, path: '/registration', action: this.registration.bind(this) },
            { method: EHTTPMethod.GET, path: '/consent', action: this.consent.bind(this), audit: 'oauth2.consent.accept' },
            { method: EHTTPMethod.GET, path: '/logout', action: this.logout.bind(this), audit: 'oauth2.logout.accept' },
        ];
    }

    private param(req: Request, name: string) {
        const value = req.query[name];

        return typeof value === 'string' && value ? value : undefined;
    }

    /** Goes where the flow continues. Only the addresses of Hydra mean that something was accepted, ours ask for a login */
    private redirect(redirectTo: string, res: Response) {
        audit(res, ...(redirectTo.startsWith('/') ? [] : [{ target_client_id: redirectClient(redirectTo) }]));
        new RedirectHTTPResponse(redirectTo).reply(res);
    }

    /** Hydra already answered this request: continue where it says. Anything else, Angular explains it */
    private async fail(error: unknown, res: Response, next: NextFunction) {
        const redirectTo = await handledRedirect(error);

        if (redirectTo) {
            // It was accepted, and written, before
            audit(res);
            new RedirectHTTPResponse(redirectTo).reply(res);
            return;
        }

        this.loggerService.warn('OAuth2 request failed', { error });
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
            res.locals['session'] = session;
            this.redirect(await this.flowService.login(challenge, session), res);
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
            res.locals['session'] = session;
            const redirectTo = await this.flowService.consent(challenge, session);

            if (redirectTo) {
                this.redirect(redirectTo, res);
                return;
            }

            next();
        } catch (error) {
            await this.fail(error, res, next);
        }
    }

    public async logout(req: Request, res: Response, next: NextFunction) {
        const challenge = this.param(req, 'logout_challenge');

        if (!challenge) {
            next();
            return;
        }

        try {
            const session = await this.authService.session(req.headers.cookie);
            res.locals['session'] = session;
            const redirectTo = await this.flowService.logout(challenge, session);

            if (redirectTo) {
                this.redirect(redirectTo, res);
                return;
            }

            next();
        } catch (error) {
            await this.fail(error, res, next);
        }
    }
}
