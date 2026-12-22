import { UiText } from '@ory/kratos-client-fetch';

import { FlowMessage } from '../../../../package';

export function toFlowMessage({ id, type, text, context }: UiText): FlowMessage {
    return { id, type: type as FlowMessage['type'], text, context: context as FlowMessage['context'] };
}
