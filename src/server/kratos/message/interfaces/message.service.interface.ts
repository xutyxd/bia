import { MessagePage } from '../../../../package';

import { IMessageListRequest } from './message-list-request.interface';

export interface IMessageService {
    list: (request: IMessageListRequest) => Promise<MessagePage>;
}
