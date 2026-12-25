import { ComponentFixture, TestBed } from '@angular/core/testing';

import { S84Dialog } from '@xutyxd/shell-84/dialog';
import { of } from 'rxjs';

import { getAccess, getAccessArea } from '@mocks/access.mock';
import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getAdmin, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { ConfirmService } from '@common/services/confirm.service';

import { MeService } from '../../../services/me.service';

import { AccessPage } from './access-page';

describe('AccessPage', () => {
    let fixture: ComponentFixture<AccessPage>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    const dialog = { open: vi.fn() };
    const confirmService = { ask: vi.fn() };

    const render = async (me = getAdmin()) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: MeService, useValue: getMeService(me) },
                { provide: S84Dialog, useValue: dialog },
                { provide: ConfirmService, useValue: confirmService },
            ],
        });
        fixture = TestBed.createComponent(AccessPage);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const tabs = () => [...element.querySelectorAll<HTMLElement>('[role=tab]')];
    const open = async (name: string) => {
        tabs()
            .find((tab) => textOf(tab) === name)!
            .click();
        await fixture.whenStable();
    };
    const press = async (name: string) => {
        [...element.querySelectorAll('button')].find((button) => textOf(button).endsWith(name))!.click();
        await fixture.whenStable();
    };

    beforeEach(() => {
        dialog.open.mockReset().mockReturnValue({ closed: of(true) });
        confirmService.ask.mockReset().mockResolvedValue(true);
        authApi = getAuthApi();
        authApi.admin.access.get.mockResolvedValue(getAccess());
    });

    describe('AccessPage areas', () => {
        it('should say when it can not be loaded', async () => {
            authApi.admin.access.get.mockRejectedValue(new Error('Any'));
            await render();

            expect(element.querySelector('[role=alert]')?.textContent).toContain('No se han podido cargar');
        });

        it('should show every area, also the levels nobody has', async () => {
            await render();

            const clients = element.querySelector('[data-area=clients]')!;
            expect([...clients.querySelectorAll('dd')].map((level) => textOf(level))).toStrictEqual([
                expect.stringContaining('ada@example.com'),
                expect.stringContaining('Group:sales'),
                'Nadie todavía',
            ]);
            expect(element.textContent).toContain('root@example.com');
            expect(element.querySelector('[data-area=messages]')?.textContent).toContain('Perfil support');
        });

        it('should say what an area inherits from', async () => {
            authApi.admin.access.get.mockResolvedValue(
                getAccess({ areas: [getAccessArea({ parents: ['Resource:bia'] })] }),
            );
            await render();

            expect(element.textContent).toContain('También quien tenga ese nivel en: Resource:bia.');
        });

        it('should be simpler for who is only responsible for an area', async () => {
            authApi.admin.access.get.mockResolvedValue({
                areas: [getAccessArea()],
                profiles: [],
                administrators: [],
            });
            await render(getMe({ permissions: ['clients:view', 'clients:manage', 'clients:grant'] }));

            expect(tabs().map((tab) => textOf(tab))).toStrictEqual(['Secciones', 'Personas']);
            expect(element.textContent).not.toContain('Administradores');
            expect(element.querySelector('a')).toBeNull();
        });
    });

    describe('AccessPage people', () => {
        it('should say what each one has, and edit it', async () => {
            await render();
            await open('Personas');

            const rows = [...element.querySelectorAll('tbody tr')].map((row) => textOf(row));
            expect(rows).toHaveLength(2);
            expect(rows[1]).toContain('Clientes OAuth2: Gestionar');

            await press('Cambiar');

            expect(dialog.open.mock.calls[0][1].data).toStrictEqual({
                access: getAccess(),
                identity: { id: 'ada', name: 'ada@example.com' },
            });
            expect(authApi.admin.access.get).toHaveBeenCalledTimes(2);
        });

        it('should start without anybody', async () => {
            dialog.open.mockReturnValue({ closed: of(false) });
            await render();

            await press('Dar acceso');

            expect(dialog.open.mock.calls[0][1].data.identity).toBeUndefined();
            expect(authApi.admin.access.get).toHaveBeenCalledOnce();
        });
    });

    describe('AccessPage profiles', () => {
        it('should create and edit them', async () => {
            await render();
            await open('Perfiles');

            await press('Nuevo perfil');
            await press('Cambiar');

            expect(dialog.open.mock.calls.map(([, { data }]) => data.profile?.name)).toStrictEqual([
                undefined,
                'support',
            ]);
        });

        it('should delete one only when it is confirmed', async () => {
            confirmService.ask.mockResolvedValueOnce(false);
            await render();
            await open('Perfiles');

            await press('Eliminar perfil');
            expect(authApi.admin.access.deleteProfile).not.toHaveBeenCalled();

            await press('Eliminar perfil');
            expect(authApi.admin.access.deleteProfile).toHaveBeenCalledWith('support');
            expect(authApi.admin.access.get).toHaveBeenCalledTimes(2);
        });

        it('should say when it can not be deleted', async () => {
            authApi.admin.access.deleteProfile.mockRejectedValue(new Error('Any'));
            await render();
            await open('Perfiles');

            await press('Eliminar perfil');

            expect(element.querySelector('.app-message--error')?.textContent).toContain('No se ha podido');
        });
    });
});
