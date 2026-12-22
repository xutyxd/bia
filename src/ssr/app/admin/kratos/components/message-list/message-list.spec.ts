import { TestBed } from '@angular/core/testing';

import { Message } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';

import { MessageList } from './message-list';

const MESSAGE: Message = {
    id: 'message',
    recipient: 'ada@example.com',
    subject: 'Verifica tu cuenta',
    status: 'sent',
    template: 'verification_code_valid',
    sendCount: 1,
    createdAt: '2026-01-01T10:00:00.000Z',
};

describe('MessageList', () => {
    let authApi: ReturnType<typeof getAuthApi>;
    const render = async () => {
        const fixture = TestBed.createComponent(MessageList);
        await fixture.whenStable();

        return { fixture, element: fixture.nativeElement as HTMLElement };
    };

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    describe('MessageList instance', () => {
        it('should offer to retry when it fails', async () => {
            authApi.admin.kratos.messages.list.mockRejectedValue(new Error('Any'));

            const { element } = await render();

            expect(element.querySelector('[role=alert]')).not.toBeNull();
        });

        it('should show the messages', async () => {
            authApi.admin.kratos.messages.list.mockResolvedValue({ data: [MESSAGE] });

            const { element } = await render();

            const row = element.querySelector('tbody tr');
            expect(row?.textContent).toContain('ada@example.com');
            expect(row?.textContent).toContain('Verifica tu cuenta');
            expect(row?.textContent).toContain('Enviado');
        });
    });

    describe('MessageList filter', () => {
        it('should filter by status', async () => {
            authApi.admin.kratos.messages.list
                .mockResolvedValueOnce({ data: [MESSAGE] })
                .mockResolvedValue({ data: [] });
            const { fixture, element } = await render();

            element.querySelectorAll<HTMLElement>('.s84-button-toggle__button')[3].click();
            await fixture.whenStable();

            expect(authApi.admin.kratos.messages.list).toHaveBeenLastCalledWith({
                status: 'abandoned',
                pageToken: undefined,
            });
            expect(element.querySelector('table')).toBeNull();
        });
    });
});
