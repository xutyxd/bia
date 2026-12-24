import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import {
    OAuth2ConsentAccept,
    OAuth2ConsentRequest,
    OAuth2LoginRequest,
    OAuth2LogoutRequest,
    OAuth2Redirect,
} from '../../../../package';

import { AuthTokens, IAuthService, ICurrentSession } from '../../../auth';
import { audit, redirectClient } from '../../../crosscutting/audit';
import { CommonTokens } from '../../../crosscutting/common';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { ForbiddenHTTPResponse, HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPMiddleware, IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { FlowTokens } from '../flow.tokens';
import { IOAuth2FlowController, IOAuth2FlowService } from '../interfaces';
import { OAuth2ChallengeValidateBody } from '../middlewares/oauth2-challenge-validate-body.middleware';
import { OAuth2ChallengeValidateQuery } from '../middlewares/oauth2-challenge-validate-query.middleware';
import { OAuth2ConsentAcceptValidateBody } from '../middlewares/oauth2-consent-accept-validate-body.middleware';

const NOT_YOURS = 'The consent request belongs to another user.';

/**
 * Login, consent and logout requests of Hydra, for the screens of the OAuth2 provider.
 * Changes only from our own origins (CSRF); consents only for the user they belong to.
 */
@injectable()
export class OAuth2FlowController implements IOAuth2FlowController {
    public readonly path = '/api/oauth2';
    public middlewares: { before: IHTTPMiddleware[] };
    public routes: IHTTPRoute[];

    constructor(
        @inject(FlowTokens.IOAuth2FlowService) private readonly flowService: IOAuth2FlowService,
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
        @inject(CommonTokens.IValidateOrigin) readonly validateOrigin: IHTTPMiddleware,
        @inject(AuthTokens.IValidateSession) readonly validateSession: IHTTPMiddleware,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        const query = new OAuth2ChallengeValidateQuery();
        const body = new OAuth2ChallengeValidateBody();

        this.middlewares = { before: [validateOrigin] };
        this.routes = [
            {
                method: EHTTPMethod.GET,
                path: '/login',
                action: this.getLogin.bind(this),
                middlewares: { before: [query] },
            },
            {
                method: EHTTPMethod.POST,
                path: '/login/accept',
                action: this.acceptLogin.bind(this),
                audit: 'oauth2.login.accept',
                middlewares: { before: [body, validateSession] },
            },
            {
                method: EHTTPMethod.POST,
                path: '/login/reject',
                action: this.rejectLogin.bind(this),
                audit: 'oauth2.login.reject',
                middlewares: { before: [body] },
            },
            {
                method: EHTTPMethod.GET,
                path: '/consent',
                action: this.getConsent.bind(this),
                middlewares: { before: [query, validateSession] },
            },
            {
                method: EHTTPMethod.POST,
                path: '/consent/accept',
                action: this.acceptConsent.bind(this),
                audit: 'oauth2.consent.accept',
                middlewares: { before: [new OAuth2ConsentAcceptValidateBody(), validateSession] },
            },
            {
                method: EHTTPMethod.POST,
                path: '/consent/reject',
                action: this.rejectConsent.bind(this),
                audit: 'oauth2.consent.reject',
                middlewares: { before: [body] },
            },
            {
                method: EHTTPMethod.GET,
                path: '/logout',
                action: this.getLogout.bind(this),
                middlewares: { before: [query] },
            },
            {
                method: EHTTPMethod.POST,
                path: '/logout/accept',
                action: this.acceptLogout.bind(this),
                audit: 'oauth2.logout.accept',
                middlewares: { before: [body] },
            },
            {
                method: EHTTPMethod.POST,
                path: '/logout/reject',
                action: this.rejectLogout.bind(this),
                audit: 'oauth2.logout.reject',
                middlewares: { before: [body] },
            },
        ];
    }

    /** Runs the call and answers its result, or the error of Ory */
    private async reply<T>(res: Response, call: () => Promise<T | IHTTPResponse<BaseError>>) {
        let response: IHTTPResponse<T | BaseError>;

        try {
            const result = await call();
            response = result instanceof HTTPResponse ? result : new HTTPResponse(result as T, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        await response.reply(res);
    }

    /** Hydra took the answer of the user: the audit says for which application */
    private redirect(res: Response, redirectTo: string, details: object = {}): OAuth2Redirect {
        audit(res, { target_client_id: redirectClient(redirectTo), ...details });

        return { redirectTo };
    }

    private challenge(req: Request) {
        return (req.body as { challenge: string }).challenge;
    }

    private queryChallenge(req: Request) {
        return (req.query as { challenge: string }).challenge;
    }

    private session(res: Response) {
        return res.locals['session'] as ICurrentSession;
    }

    public async getLogin(req: Request, res: Response) {
        await this.reply<OAuth2LoginRequest>(res, () => this.flowService.getLogin(this.queryChallenge(req)));
    }

    public async acceptLogin(req: Request, res: Response) {
        await this.reply<OAuth2Redirect>(res, async () =>
            this.redirect(res, await this.flowService.acceptLogin(this.challenge(req), this.session(res))),
        );
    }

    public async rejectLogin(req: Request, res: Response) {
        await this.reply<OAuth2Redirect>(res, async () =>
            this.redirect(res, await this.flowService.rejectLogin(this.challenge(req))),
        );
    }

    public async getConsent(req: Request, res: Response) {
        await this.reply<OAuth2ConsentRequest>(res, async () => {
            const request = await this.flowService.getConsent(this.queryChallenge(req));

            return request.subject === this.session(res).identity.id ? request : new ForbiddenHTTPResponse(NOT_YOURS);
        });
    }

    public async acceptConsent(req: Request, res: Response) {
        const { challenge, grantScope, remember } = req.body as OAuth2ConsentAccept;
        const { identity } = this.session(res);

        await this.reply<OAuth2Redirect>(res, async () => {
            const request = await this.flowService.getConsent(challenge);

            if (request.subject !== identity.id) {
                return new ForbiddenHTTPResponse(NOT_YOURS);
            }

            const redirectTo = await this.flowService.acceptConsent(request, identity, grantScope, remember);
            const scopes = request.requestedScopes.filter((scope) => grantScope.includes(scope));

            return this.redirect(res, redirectTo, {
                target_client_id: request.client.clientId,
                scopes: scopes.join(' '),
                remember,
            });
        });
    }

    public async rejectConsent(req: Request, res: Response) {
        await this.reply<OAuth2Redirect>(res, async () =>
            this.redirect(res, await this.flowService.rejectConsent(this.challenge(req))),
        );
    }

    public async getLogout(req: Request, res: Response) {
        await this.reply<OAuth2LogoutRequest>(res, () => this.flowService.getLogout(this.queryChallenge(req)));
    }

    public async acceptLogout(req: Request, res: Response) {
        await this.reply<OAuth2Redirect>(res, async () => {
            // There may be no session anymore: Hydra is logged out anyway
            const session = await this.authService.session(req.headers.cookie);

            res.locals['session'] = session;

            return this.redirect(res, await this.flowService.acceptLogout(this.challenge(req), session));
        });
    }

    public async rejectLogout(req: Request, res: Response) {
        await this.reply<OAuth2Redirect>(res, async () =>
            this.redirect(res, await this.flowService.rejectLogout(this.challenge(req))),
        );
    }
}
