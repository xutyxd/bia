import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { ConsentSessionPage } from '../../../../package';

import { audit } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse, NoContentHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ISubjectController, ISubjectService } from '../interfaces';
import { SubjectConsentsValidateQuery } from '../middlewares/subject-consents-validate-query.middleware';
import { SubjectRevokeConsentsValidateQuery } from '../middlewares/subject-revoke-consents-validate-query.middleware';
import { SubjectValidateParams } from '../middlewares/subject-validate-params.middleware';
import { SubjectTokens } from '../subject.tokens';

/** The subject of Hydra is the id of the identity in Kratos */
@injectable()
export class SubjectController implements ISubjectController {
    public readonly path = '/subjects/:subject';
    public middlewares = {
        before: [new SubjectValidateParams()],
    };
    public routes: IHTTPRoute[];

    constructor(
        @inject(SubjectTokens.ISubjectService) private readonly subjectService: ISubjectService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.listConsents.bind(this),
                path: '/consents',
                permission: 'consents:view',
                middlewares: {
                    before: [new SubjectConsentsValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.revokeConsents.bind(this),
                path: '/consents',
                audit: 'consent.revoke',
                permission: 'consents:manage',
                middlewares: {
                    before: [new SubjectRevokeConsentsValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.revokeLoginSessions.bind(this),
                path: '/login-sessions',
                audit: 'login_session.revoke',
                permission: 'consents:manage',
            },
        ];
    }

    private subject(req: Request) {
        return (req.params as { subject: string }).subject;
    }

    public async listConsents(req: Request, res: Response) {
        let response: IHTTPResponse<ConsentSessionPage | BaseError>;
        const { pageToken } = req.query as { pageToken?: string };

        try {
            response = new HTTPResponse(await this.subjectService.listConsents(this.subject(req), pageToken), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async revokeConsents(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { clientId } = req.query as { clientId?: string };

        // Without it, the ones of every application
        audit(res, { target_client_id: clientId });

        try {
            await this.subjectService.revokeConsents(this.subject(req), clientId);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async revokeLoginSessions(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;

        try {
            await this.subjectService.revokeLoginSessions(this.subject(req));
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
