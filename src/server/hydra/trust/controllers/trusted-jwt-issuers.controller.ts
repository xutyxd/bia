import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { TrustedJwtIssuer, TrustedJwtIssuerCreate, TrustedJwtIssuerPage } from '../../../../package';

import { audit } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { CreatedHTTPResponse, HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPController, IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import {
    ITrustedJwtIssuerController,
    ITrustedJwtIssuerListRequest,
    ITrustedJwtIssuersController,
    ITrustedJwtIssuerService,
} from '../interfaces';
import { TrustedJwtIssuerCreateValidateBody } from '../middlewares/trusted-jwt-issuer-create-validate-body.middleware';
import { TrustedJwtIssuersValidateQuery } from '../middlewares/trusted-jwt-issuers-validate-query.middleware';
import { TrustTokens } from '../trust.tokens';

@injectable()
export class TrustedJwtIssuersController implements ITrustedJwtIssuersController {
    public readonly path = '/trusted-issuers';
    public routes: IHTTPRoute[];
    public subControllers: IHTTPController[];

    constructor(
        @inject(TrustTokens.ITrustedJwtIssuerService)
        private readonly trustedJwtIssuerService: ITrustedJwtIssuerService,
        @inject(TrustTokens.ITrustedJwtIssuerController)
        readonly trustedJwtIssuerController: ITrustedJwtIssuerController,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                permission: 'trusted-issuers:view',
                middlewares: {
                    before: [new TrustedJwtIssuersValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.POST,
                action: this.create.bind(this),
                path: '',
                audit: 'trusted_issuer.create',
                permission: 'trusted-issuers:manage',
                middlewares: {
                    before: [new TrustedJwtIssuerCreateValidateBody()],
                },
            },
        ];
        this.subControllers = [trustedJwtIssuerController];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<TrustedJwtIssuerPage | BaseError>;

        try {
            const page = await this.trustedJwtIssuerService.list(req.query as ITrustedJwtIssuerListRequest);
            response = new HTTPResponse(page, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async create(req: Request, res: Response) {
        let response: IHTTPResponse<TrustedJwtIssuer | BaseError>;

        try {
            const issuer = await this.trustedJwtIssuerService.create(req.body as TrustedJwtIssuerCreate);

            audit(res, { target_issuer_id: issuer.id });
            response = new CreatedHTTPResponse(issuer);
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
