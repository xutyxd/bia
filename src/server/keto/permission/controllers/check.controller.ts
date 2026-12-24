import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import {
    PermissionCheck,
    PermissionCheckBatch,
    PermissionCheckBatchResult,
    PermissionCheckResult,
} from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ICheckController, IPermissionService } from '../interfaces';
import { CheckBatchValidateBody } from '../middlewares/check-batch-validate-body.middleware';
import { CheckValidateBody } from '../middlewares/check-validate-body.middleware';
import { PermissionTokens } from '../permission.tokens';

@injectable()
export class CheckController implements ICheckController {
    public readonly path = '/check';
    public routes: IHTTPRoute[];

    constructor(
        @inject(PermissionTokens.IPermissionService) private readonly permissionService: IPermissionService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.POST,
                action: this.check.bind(this),
                path: '',
                permission: 'tuples:view',
                middlewares: {
                    before: [new CheckValidateBody()],
                },
            },
            {
                method: EHTTPMethod.POST,
                action: this.checkBatch.bind(this),
                path: '/batch',
                permission: 'tuples:view',
                middlewares: {
                    before: [new CheckBatchValidateBody()],
                },
            },
        ];
    }

    public async check(req: Request, res: Response) {
        let response: IHTTPResponse<PermissionCheckResult | BaseError>;

        try {
            response = new HTTPResponse(await this.permissionService.check(req.body as PermissionCheck), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async checkBatch(req: Request, res: Response) {
        let response: IHTTPResponse<PermissionCheckBatchResult | BaseError>;

        try {
            response = new HTTPResponse(
                await this.permissionService.checkBatch(req.body as PermissionCheckBatch),
                {},
            );
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
