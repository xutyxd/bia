import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { BiaApiError, Session } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity, getIdentitySchema, getMe, getSession } from '@mocks/identity.mock';
import { textOf } from '@mocks/text.mock';

import { MeService } from '../../../services/me.service';

import { IdentityDetail } from './identity-detail';

describe('IdentityDetail', () => {
    let fixture: ComponentFixture<IdentityDetail>;
    let element: HTMLElement;
    let identities: ReturnType<typeof getAuthApi>['admin']['kratos']['identities'];
    const confirmService = { ask: vi.fn() };
    const me = signal(getMe());

    const render = async (data: Session[] = []) => {
        identities.sessions.mockResolvedValue({ data });
        fixture = TestBed.createComponent(IdentityDetail);
        fixture.componentRef.setInput('identityId', 'identity-id');
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const click = async (text: string) => {
        const button = [...element.querySelectorAll('button')].find((item) => textOf(item) === text);
        button?.click();
        // Let the confirmation and the request end
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };

    beforeEach(() => {
        confirmService.ask.mockReset();
        me.set(getMe({ id: 'admin', admin: true }));
        const authApi = getAuthApi();
        identities = authApi.admin.kratos.identities;
        identities.get.mockResolvedValue(getIdentity());
        authApi.admin.kratos.schemas.list.mockResolvedValue([getIdentitySchema()]);
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: ConfirmService, useValue: confirmService },
                { provide: MeService, useValue: { me } },
            ],
        });
    });

    describe('IdentityDetail instance', () => {
        it('should say when it can not be loaded', async () => {
            identities.get.mockRejectedValue(new BiaApiError(404));

            await render();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se han podido cargar los datos.');
        });

        it('should not allow administrators to delete themselves', async () => {
            me.set(getMe({ id: 'identity-id', admin: true }));

            await render();

            expect(element.textContent).not.toContain('Eliminar');
            expect(element.textContent).toContain('Es tu propia identidad');
        });

        it('should show the data of the identity', async () => {
            await render();

            expect(element.querySelector('h1')?.textContent).toBe('ada@example.com');
            expect(element.querySelector<HTMLInputElement>('input[type=email]')?.value).toBe('ada@example.com');
            expect(element.textContent).toContain('No hay sesiones');
        });
    });

    describe('IdentityDetail save', () => {
        it('should show the error', async () => {
            identities.update.mockRejectedValue(new BiaApiError(409));
            await render();

            await click('Guardar');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('Ya existe otro elemento con esos datos.');
        });

        it('should save traits and state', async () => {
            identities.update.mockResolvedValue(getIdentity({ traits: { email: 'new@example.com', username: 'ada' } }));
            await render();

            await click('Guardar');

            expect(identities.update).toHaveBeenCalledWith('identity-id', {
                traits: { email: 'ada@example.com', username: 'ada', newsletter: false },
                state: 'active',
            });
            expect(element.textContent).toContain('Cambios guardados.');
            expect(element.querySelector('h1')?.textContent).toBe('new@example.com');
        });
    });

    describe('IdentityDetail recover', () => {
        it('should show the code', async () => {
            const open = vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({} as never);
            const data = { code: '123456', link: 'http://localhost' };
            identities.createRecoveryCode.mockResolvedValue(data);
            await render();

            await click('Generar código de recuperación');

            expect(open).toHaveBeenCalledWith(expect.anything(), { data });
        });
    });

    describe('IdentityDetail revokeSessions', () => {
        it('should revoke every session after confirming', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render([getSession()]);
            identities.sessions.mockResolvedValue({ data: [] });

            await click('Cerrar todas');

            expect(identities.revokeSessions).toHaveBeenCalledWith('identity-id');
            expect(element.textContent).toContain('No hay sesiones');
        });
    });

    describe('IdentityDetail delete', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Eliminar');

            expect(identities.delete).not.toHaveBeenCalled();
        });

        it('should delete the identity and go back to the list', async () => {
            confirmService.ask.mockResolvedValue(true);
            const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
            await render();

            await click('Eliminar');

            expect(identities.delete).toHaveBeenCalledWith('identity-id');
            expect(navigate).toHaveBeenCalledWith(['/admin/kratos/identities']);
        });
    });
});
