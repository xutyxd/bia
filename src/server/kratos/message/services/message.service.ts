import { inject, injectable } from 'inversify';

import { CourierApi } from '@ory/kratos-client-fetch';

import { KratosTokens } from '../../kratos.tokens';
import { nextPageToken } from '../../../crosscutting/ory/functions/next-page-token.function';

import { toMessage } from '../functions/to-message.function';
import { IMessageListRequest, IMessageService } from '../interfaces';

const PAGE_SIZE = 25;

@injectable()
export class MessageService implements IMessageService {
    constructor(@inject(KratosTokens.CourierApi) private readonly courierApi: CourierApi) {}

    public async list({ status, pageToken }: IMessageListRequest) {
        const response = await this.courierApi.listCourierMessagesRaw({ pageSize: PAGE_SIZE, pageToken, status });
        const messages = await response.value();

        return { data: messages.map(toMessage), nextPageToken: nextPageToken(response.raw) };
    }
}
