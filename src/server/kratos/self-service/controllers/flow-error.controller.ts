import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { FlowError } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IFlowErrorController, IFlowService } from '../interfaces';
import { FlowErrorValidateParams } from '../middlewares/flow-error-validate-params.middleware';
import { SelfServiceTokens } from '../self-service.tokens';

@injectable()
export class FlowErrorController implements IFlowErrorController {
    public readonly path = '/api/self-service-errors';
    public routes: IHTTPRoute[];

    constructor(
        @inject(SelfServiceTokens.IFlowService) private readonly flowService: IFlowService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '/:errorId',
                middlewares: {
                    before: [new FlowErrorValidateParams()],
                },
            },
        ];
    }

    public async get(req: Request, res: Response) {
        let response: IHTTPResponse<FlowError | BaseError>;
        const { errorId } = req.params as { errorId: string };

        try {
            const flowError = await this.flowService.error(errorId);
            response = new HTTPResponse(flowError, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
