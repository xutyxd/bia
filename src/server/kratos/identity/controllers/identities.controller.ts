import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { Identity, IdentityCreate, IdentityPage } from '../../../../package';

import { audit } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { CreatedHTTPResponse, HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPController, IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IdentityTokens } from '../identity.tokens';
import { IIdentitiesController, IIdentityController, IIdentityListRequest, IIdentityService } from '../interfaces';
import { IdentitiesValidateQuery } from '../middlewares/identities-validate-query.middleware';
import { IdentityCreateValidateBody } from '../middlewares/identity-create-validate-body.middleware';

@injectable()
export class IdentitiesController implements IIdentitiesController {
    public readonly path = '/identities';
    public routes: IHTTPRoute[];
    public subControllers: IHTTPController[];

    constructor(
        @inject(IdentityTokens.IIdentityService) private readonly identityService: IIdentityService,
        @inject(IdentityTokens.IIdentityController) readonly identityController: IIdentityController,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                permission: 'identities:view',
                middlewares: {
                    before: [new IdentitiesValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.POST,
                action: this.create.bind(this),
                path: '',
                audit: 'identity.create',
                permission: 'identities:manage',
                middlewares: {
                    before: [new IdentityCreateValidateBody()],
                },
            },
        ];
        this.subControllers = [identityController];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<IdentityPage | BaseError>;

        try {
            const page = await this.identityService.list(req.query as IIdentityListRequest);
            response = new HTTPResponse(page, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async create(req: Request, res: Response) {
        let response: IHTTPResponse<Identity | BaseError>;

        try {
            const identity = await this.identityService.create(req.body as IdentityCreate);

            audit(res, { target_identity_id: identity.id });
            response = new CreatedHTTPResponse(identity);
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
