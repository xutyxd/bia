import { MessageStatus } from '../../../../package';

export interface IMessageListRequest {
    status?: MessageStatus;
    pageToken?: string;
}
