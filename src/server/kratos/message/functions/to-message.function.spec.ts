import { getKratosMessage } from '@mocks/ory.mock';

import { toMessage } from './to-message.function';

describe('toMessage', () => {
    it('should never expose the codes sent to a user', () => {
        const message = toMessage(
            getKratosMessage({ subject: 'Use code 123456 to verify your account', body: 'Your code is 123456' }),
        );

        expect(JSON.stringify(message)).not.toContain('123456');
        expect(message.subject).toBe('Use code ······ to verify your account');
    });

    it('should map the message', () => {
        expect(toMessage(getKratosMessage())).toStrictEqual({
            id: 'message',
            recipient: 'ada@example.com',
            subject: 'Welcome',
            status: 'sent',
            template: 'verification_code_valid',
            sendCount: 1,
            createdAt: '2026-01-01T10:00:00.000Z',
        });
    });
});
