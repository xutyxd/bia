import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { Flow } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { EFlowType } from '../enums/flow-type.enum';
import { IFlowController, IFlowService } from '../interfaces';
import { FlowValidateParams } from '../middlewares/flow-validate-params.middleware';
import { SelfServiceTokens } from '../self-service.tokens';

@injectable()
export class FlowController implements IFlowController {
    public readonly path = '/api/self-service';
    public routes: IHTTPRoute[];

    constructor(
        @inject(SelfServiceTokens.IFlowService) private readonly flowService: IFlowService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '/:type/:flowId',
                middlewares: {
                    before: [new FlowValidateParams()],
                },
            },
        ];
    }

    public async get(req: Request, res: Response) {
        let response: IHTTPResponse<Flow | BaseError>;
        const { type, flowId } = req.params as { type: EFlowType; flowId: string };

        try {
            const flow = await this.flowService.get(type, flowId, req.headers.cookie);
            response = new HTTPResponse(flow, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
