import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { MessagePage } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IMessageListRequest, IMessagesController, IMessageService } from '../interfaces';
import { MessageTokens } from '../message.tokens';
import { MessagesValidateQuery } from '../middlewares/messages-validate-query.middleware';

@injectable()
export class MessagesController implements IMessagesController {
    public readonly path = '/messages';
    public routes: IHTTPRoute[];

    constructor(
        @inject(MessageTokens.IMessageService) private readonly messageService: IMessageService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                audit: 'message.list',
                permission: 'messages:view',
                middlewares: {
                    before: [new MessagesValidateQuery()],
                },
            },
        ];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<MessagePage | BaseError>;

        try {
            const page = await this.messageService.list(req.query as IMessageListRequest);
            response = new HTTPResponse(page, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
