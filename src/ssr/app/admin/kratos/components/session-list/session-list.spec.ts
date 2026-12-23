import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Session } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getMe, getSession } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';

import { MeService } from '../../../services/me.service';

import { SessionList } from './session-list';

describe('SessionList', () => {
    let fixture: ComponentFixture<SessionList>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    const confirmService = { ask: vi.fn() };

    const render = async (data: Session[] = [getSession()]) => {
        authApi.admin.kratos.sessions.list.mockResolvedValue({ data });
        fixture = TestBed.createComponent(SessionList);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const revoke = async () => {
        element.querySelector<HTMLButtonElement>('tbody button')?.click();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };

    beforeEach(() => {
        confirmService.ask.mockReset();
        authApi = getAuthApi();
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: ConfirmService, useValue: confirmService }],
        });
    });

    describe('SessionList instance', () => {
        it('should offer to retry when it fails', async () => {
            authApi.admin.kratos.sessions.list.mockRejectedValueOnce(new Error('Any'));
            await render();
            expect(element.querySelector('[role=alert]')).not.toBeNull();

            element.querySelector<HTMLButtonElement>('[role=alert] button')?.click();
            await fixture.whenStable();

            expect(element.querySelectorAll('tbody tr')).toHaveLength(1);
        });

        it('should show active sessions with their owner', async () => {
            await render();

            const row = element.querySelector('tbody tr');
            expect(authApi.admin.kratos.sessions.list).toHaveBeenCalledWith({ active: 'true', pageToken: undefined });
            expect(row?.textContent).toContain('ada@example.com');
            expect(row?.textContent).toContain('10.0.0.1');
        });
    });

    describe('SessionList filter', () => {
        it('should show every session', async () => {
            await render([]);
            authApi.admin.kratos.sessions.list.mockResolvedValue({ data: [getSession({ active: false })] });

            element.querySelectorAll<HTMLElement>('.s84-button-toggle__button')[1].click();
            await fixture.whenStable();

            expect(authApi.admin.kratos.sessions.list).toHaveBeenLastCalledWith({
                active: undefined,
                pageToken: undefined,
            });
            expect(element.querySelector('tbody tr')?.textContent).toContain('Cerrada');
            expect(element.querySelector('tbody button')).toBeNull();
        });
    });

    describe('SessionList revoke', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await revoke();

            expect(authApi.admin.kratos.sessions.revoke).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            confirmService.ask.mockResolvedValue(true);
            authApi.admin.kratos.sessions.revoke.mockRejectedValue(new Error('Any'));
            await render();

            await revoke();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
        });

        it('should revoke the session and load the list again', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();
            authApi.admin.kratos.sessions.list.mockResolvedValue({ data: [] });

            await revoke();

            expect(authApi.admin.kratos.sessions.revoke).toHaveBeenCalledWith('session-id');
            expect(element.querySelector('tbody')).toBeNull();
        });
    });

    describe('SessionList permissions', () => {
        beforeEach(() => {
            TestBed.overrideProvider(MeService, { useValue: getMeService(getMe({ permissions: ['sessions:view'] })) });
        });

        it('should only show the sessions without permission to manage them', async () => {
            await render();

            expect(element.querySelector('tbody')?.textContent).toContain('ada@example.com');
            expect(element.querySelector('tbody a')).toBeNull();
            expect(element.querySelector('tbody button')).toBeNull();
        });
    });
});
