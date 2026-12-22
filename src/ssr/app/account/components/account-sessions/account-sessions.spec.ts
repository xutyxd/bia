import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MeSessions } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getSession } from '@mocks/identity.mock';
import { textOf } from '@mocks/text.mock';

import { AccountSessions } from './account-sessions';

const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';

describe('AccountSessions', () => {
    let fixture: ComponentFixture<AccountSessions>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    const confirmService = { ask: vi.fn() };

    const current = getSession({ devices: [{ userAgent: CHROME, ipAddress: '10.0.0.1', location: 'Valencia' }] });
    const other = getSession({ id: 'other', devices: [] });

    const render = async (sessions: MeSessions | null) => {
        fixture = TestBed.createComponent(AccountSessions);
        fixture.componentRef.setInput('sessions', sessions);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const rows = () => [...element.querySelectorAll('tbody tr')].map((row) => textOf(row));
    const click = async (text: string) => {
        [...element.querySelectorAll('button')].find((button) => textOf(button) === text)?.click();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };

    beforeEach(() => {
        confirmService.ask.mockReset();
        authApi = getAuthApi();
        authApi.me.sessions.mockResolvedValue({ current, others: [] });
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: ConfirmService, useValue: confirmService }],
        });
    });

    describe('AccountSessions instance', () => {
        it('should offer to retry when they could not be loaded', async () => {
            await render(null);
            expect(rows()).toHaveLength(0);

            await click('Reintentar');

            expect(rows()).toHaveLength(1);
        });

        it('should not offer to close this device', async () => {
            await render({ current, others: [] });

            expect(rows()[0]).toMatch(/^ses_\S{1,8} Chrome en macOS 10\.0\.0\.1 · Valencia .* Este dispositivo\s*ESTA SESIÓN$/);
            expect(element.querySelector('button')).toBeNull();
        });

        it('should show the other ones', async () => {
            await render({ current, others: [other] });

            expect(rows()[1]).toMatch(/^ses_other Dispositivo desconocido .* ACTIVA Cerrar$/);
        });
    });

    describe('AccountSessions revoke', () => {
        it('should keep the list and show the error', async () => {
            authApi.me.revokeSession.mockRejectedValue(new Error('Any'));
            await render({ current, others: [other] });

            await click('Cerrar');

            expect(textOf(element.querySelector('s84-alert'))).toBe('No se ha podido completar la acción.');
            expect(rows()).toHaveLength(2);
        });

        it('should close the session and load the list again', async () => {
            await render({ current, others: [other] });

            await click('Cerrar');

            expect(authApi.me.revokeSession).toHaveBeenCalledWith('other');
            expect(rows()).toHaveLength(1);
        });
    });

    describe('AccountSessions revokeOthers', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render({ current, others: [other] });

            await click('Cerrar las demás');

            expect(authApi.me.revokeOtherSessions).not.toHaveBeenCalled();
        });

        it('should close them after confirming', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render({ current, others: [other] });

            await click('Cerrar las demás');

            expect(authApi.me.revokeOtherSessions).toHaveBeenCalledOnce();
            expect(rows()).toHaveLength(1);
        });
    });
});
