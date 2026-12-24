import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { SessionPage } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse, NoContentHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ISessionService, SessionTokens } from '../../session';

import { IIdentitySessionsController } from '../interfaces';
import { IdentitySessionsValidateQuery } from '../middlewares/identity-sessions-validate-query.middleware';

@injectable()
export class IdentitySessionsController implements IIdentitySessionsController {
    public readonly path = '/sessions';
    public routes: IHTTPRoute[];

    constructor(
        @inject(SessionTokens.ISessionService) private readonly sessionService: ISessionService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                audit: 'session.list',
                permission: 'sessions:view',
                middlewares: {
                    before: [new IdentitySessionsValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.revoke.bind(this),
                path: '',
                audit: 'session.revoke_all',
                permission: 'sessions:manage',
            },
        ];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<SessionPage | BaseError>;
        const { identityId } = req.params as { identityId: string };
        const { pageToken } = req.query as { pageToken?: string };

        try {
            const page = await this.sessionService.listByIdentity(identityId, pageToken);
            response = new HTTPResponse(page, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async revoke(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { identityId } = req.params as { identityId: string };

        try {
            await this.sessionService.revokeByIdentity(identityId);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
