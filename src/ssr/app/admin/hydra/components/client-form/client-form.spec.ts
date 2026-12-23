import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { BiaApiError } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getOAuth2Client } from '@mocks/hydra-app.mock';
import { getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { ClientSecretDialog } from '../client-secret-dialog/client-secret-dialog';

import { MeService } from '../../../services/me.service';

import { ClientForm } from './client-form';

describe('ClientForm', () => {
    let fixture: ComponentFixture<ClientForm>;
    let element: HTMLElement;
    let clients: ReturnType<typeof getAuthApi>['admin']['hydra']['clients'];
    let open: ReturnType<typeof vi.fn>;
    let meService: ReturnType<typeof getMeService>;
    let navigate: ReturnType<typeof vi.fn>;
    const confirmService = { ask: vi.fn() };

    const render = async (clientId?: string) => {
        fixture = TestBed.createComponent(ClientForm);
        fixture.componentRef.setInput('clientId', clientId);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const button = (text: string) =>
        [...element.querySelectorAll<HTMLElement>('button, [role=tab], [role=radio]')].find(
            (item) => textOf(item) === text,
        );
    const click = async (text: string) => {
        button(text)?.click();
        // Let the confirmation and the request end
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };
    const fill = (selector: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(selector)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const check = (text: string) =>
        [...element.querySelectorAll('s84-checkbox')]
            .find((item) => textOf(item) === text)
            ?.querySelector<HTMLInputElement>('input')
            ?.click();
    const submit = () => click(button('Crear cliente') ? 'Crear cliente' : 'Guardar');

    beforeEach(() => {
        confirmService.ask.mockReset();
        const authApi = getAuthApi();
        meService = getMeService();
        clients = authApi.admin.hydra.clients;
        clients.get.mockResolvedValue(getOAuth2Client());
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: MeService, useFactory: () => meService },
                { provide: ConfirmService, useValue: confirmService },
            ],
        });
        open = vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({} as never) as never;
        navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true) as never;
    });

    describe('ClientForm instance', () => {
        it('should say when the client can not be loaded', async () => {
            clients.get.mockRejectedValue(new BiaApiError(404));

            await render('portal');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se han podido cargar los datos.');
            expect(element.querySelector('form')).toBeNull();
        });

        it('should start a new client as a web application', async () => {
            await render();

            expect(clients.get).not.toHaveBeenCalled();
            expect(element.querySelector('h1')?.textContent.trim()).toBe('Nuevo cliente');
            expect(element.textContent).toContain('se mostrará una sola vez');
            expect(element.textContent).not.toContain('Rotar secreto');
            expect(element.textContent).not.toContain('Borrar cliente');
        });

        it('should not offer to rotate the secret of a public client', async () => {
            clients.get.mockResolvedValue(getOAuth2Client({ tokenEndpointAuthMethod: 'none' }));

            await render('portal');

            expect(button('Rotar secreto')).toBeUndefined();
            expect(button('Revocar sus tokens')).toBeDefined();
        });

        it('should show the client to edit', async () => {
            await render('portal');

            expect(clients.get).toHaveBeenCalledWith('portal');
            expect(element.querySelector('h1')?.textContent.trim()).toBe('Portal');
            expect(element.querySelector('.app-page-header .app-code')?.textContent).toBe('portal');
            expect(element.querySelector<HTMLInputElement>('input[name=owner]')?.value).toBe('energy');
            expect(element.textContent).toContain('Actualizado el');
        });
    });

    describe('ClientForm save', () => {
        it('should not send keys or metadata that are not a JSON object', async () => {
            await render();
            await click('Avanzado');

            fill('textarea[name=metadata]', '[1]');
            await submit();

            expect(clients.create).not.toHaveBeenCalled();
            expect(element.querySelector('[role=alert]')?.textContent).toBe(
                'Las claves o los metadatos no son un objeto JSON válido.',
            );
        });

        it('should show the error', async () => {
            clients.update.mockRejectedValue(new BiaApiError(409));
            await render('portal');

            await submit();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('Ya existe otro elemento con esos datos.');
            expect(element.querySelector('[role=status]')).toBeNull();
        });

        it('should create the client without showing a secret it does not have', async () => {
            clients.create.mockResolvedValue({ client: getOAuth2Client({ clientId: 'spa' }) });
            await render();

            await submit();

            expect(open).not.toHaveBeenCalled();
            expect(navigate).toHaveBeenCalledWith(['/admin/hydra/clients', 'spa']);
        });

        it('should create the client with the chosen flows, show its secret once and open it', async () => {
            clients.create.mockResolvedValue({ client: getOAuth2Client({ clientId: 'robot' }), clientSecret: 's3' });
            await render();
            await click('client_id propio');
            fill('input[name=clientId]', ' robot ');
            fill('input[name=clientName]', 'Robot');
            await click('Flujos y scopes');

            check('Código de autorización');
            check('Credenciales de cliente');
            check('Credenciales de cliente');
            check('Credenciales de cliente');
            await submit();

            expect(clients.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    clientId: 'robot',
                    clientName: 'Robot',
                    grantTypes: ['refresh_token', 'client_credentials'],
                    responseTypes: ['code'],
                    scope: ['openid', 'offline_access'],
                    metadata: undefined,
                }),
            );
            expect(open).toHaveBeenCalledWith(ClientSecretDialog, {
                data: { clientId: 'robot', clientSecret: 's3' },
                disableClose: true,
            });
            expect(navigate).toHaveBeenCalledWith(['/admin/hydra/clients', 'robot']);
        });

        it('should save the changes of the client', async () => {
            clients.update.mockResolvedValue(getOAuth2Client({ clientName: 'Portal 2' }));
            await render('portal');
            fill('input[name=clientName]', 'Portal 2');

            await submit();

            expect(clients.update).toHaveBeenCalledWith(
                'portal',
                expect.objectContaining({ clientId: 'portal', clientName: 'Portal 2', owner: 'energy' }),
            );
            expect(element.querySelector('[role=status]')?.textContent).toBe('Cambios guardados.');
            expect(element.querySelector('h1')?.textContent.trim()).toBe('Portal 2');
        });
    });

    describe('ClientForm rotateSecret', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render('portal');

            await click('Rotar secreto');

            expect(clients.rotateSecret).not.toHaveBeenCalled();
        });

        it('should show the new secret', async () => {
            confirmService.ask.mockResolvedValue(true);
            clients.rotateSecret.mockResolvedValue({ clientSecret: 'new' });
            await render('portal');

            await click('Rotar secreto');

            expect(clients.rotateSecret).toHaveBeenCalledWith('portal');
            expect(open).toHaveBeenCalledWith(ClientSecretDialog, {
                data: { clientId: 'portal', clientSecret: 'new' },
                disableClose: true,
            });
        });
    });

    describe('ClientForm revokeTokens', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render('portal');

            await click('Revocar sus tokens');

            expect(clients.revokeTokens).not.toHaveBeenCalled();
        });

        it('should revoke every token of the client', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render('portal');

            await click('Revocar sus tokens');

            expect(clients.revokeTokens).toHaveBeenCalledWith('portal');
            expect(element.querySelector('[role=status]')?.textContent).toBe('Cambios guardados.');
        });
    });

    describe('ClientForm delete', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render('portal');

            await click('Borrar cliente');

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: expect.stringContaining('Se borrará Portal.') }),
            );
            expect(clients.delete).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            confirmService.ask.mockResolvedValue(true);
            clients.delete.mockRejectedValue(new Error('Any'));
            await render('portal');

            await click('Borrar cliente');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
            expect(navigate).not.toHaveBeenCalled();
        });

        it('should delete the client and go back to the list', async () => {
            confirmService.ask.mockResolvedValue(true);
            clients.get.mockResolvedValue(getOAuth2Client({ clientName: undefined }));
            await render('portal');

            await click('Borrar cliente');

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: expect.stringContaining('Se borrará portal.') }),
            );
            expect(clients.delete).toHaveBeenCalledWith('portal');
            expect(navigate).toHaveBeenCalledWith(['/admin/hydra/clients']);
        });
    });

    describe('ClientForm permissions', () => {
        beforeEach(() => {
            meService.me.set(getMe({ permissions: ['clients:view'] }));
        });

        it('should be read only without permission to manage clients', async () => {
            await render('portal');

            const fields = [...element.querySelectorAll<HTMLInputElement>('input, textarea')];
            expect(fields.length).toBeGreaterThan(0);
            expect(fields.filter((field) => !field.disabled).map(({ name }) => name)).toStrictEqual([]);
            expect(button('Guardar')).toBeUndefined();
            expect(element.querySelector('header button')).toBeNull();
            expect(element.querySelector('button[color=error]')).toBeNull();
        });
    });
});
