import { Message as KratosMessage } from '@ory/kratos-client-fetch';

import { Message } from '../../../../package';

/** One-time codes of Kratos have 6 digits */
const CODE = /\b\d{6}\b/g;

/**
 * An administrator must not be able to use the codes sent to a user: body is left out, and the subject
 * ("Use code 123456 to verify your account") goes without it
 */
export function toMessage(message: KratosMessage): Message {
    return {
        id: message.id,
        recipient: message.recipient,
        subject: message.subject.replace(CODE, '······'),
        status: message.status as Message['status'],
        template: message.template_type,
        sendCount: message.send_count,
        createdAt: message.created_at.toISOString(),
    };
}
