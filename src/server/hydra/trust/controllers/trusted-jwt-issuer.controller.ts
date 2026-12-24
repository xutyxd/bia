import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { TrustedJwtIssuer } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse, NoContentHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ITrustedJwtIssuerController, ITrustedJwtIssuerService } from '../interfaces';
import { TrustedJwtIssuerValidateParams } from '../middlewares/trusted-jwt-issuer-validate-params.middleware';
import { TrustTokens } from '../trust.tokens';

@injectable()
export class TrustedJwtIssuerController implements ITrustedJwtIssuerController {
    public readonly path = '/:issuerId';
    public middlewares = {
        before: [new TrustedJwtIssuerValidateParams()],
    };
    public routes: IHTTPRoute[];

    constructor(
        @inject(TrustTokens.ITrustedJwtIssuerService)
        private readonly trustedJwtIssuerService: ITrustedJwtIssuerService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '',
                permission: 'trusted-issuers:view',
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.delete.bind(this),
                path: '',
                audit: 'trusted_issuer.delete',
                permission: 'trusted-issuers:manage',
            },
        ];
    }

    public async get(req: Request, res: Response) {
        let response: IHTTPResponse<TrustedJwtIssuer | BaseError>;
        const { issuerId } = req.params as { issuerId: string };

        try {
            response = new HTTPResponse(await this.trustedJwtIssuerService.get(issuerId), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async delete(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { issuerId } = req.params as { issuerId: string };

        try {
            await this.trustedJwtIssuerService.delete(issuerId);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
