import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BiaApiError, OAuth2ClientPage } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getOAuth2Client } from '@mocks/hydra-app.mock';
import { textOf } from '@mocks/text.mock';

import { ClientList } from './client-list';

describe('ClientList', () => {
    let fixture: ComponentFixture<ClientList>;
    let element: HTMLElement;
    let clients: ReturnType<typeof getAuthApi>['admin']['hydra']['clients'];

    const render = async (page: OAuth2ClientPage = { data: [getOAuth2Client()] }) => {
        clients.list.mockResolvedValue(page);
        fixture = TestBed.createComponent(ClientList);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const click = async (text: string) => {
        [...element.querySelectorAll('button')].find((button) => textOf(button) === text)?.click();
        await fixture.whenStable();
    };

    beforeEach(() => {
        const authApi = getAuthApi();
        clients = authApi.admin.hydra.clients;
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    describe('ClientList instance', () => {
        it('should offer to retry when it fails', async () => {
            clients.list.mockRejectedValueOnce(new Error('Any'));
            await render();
            expect(element.querySelector('[role=alert]')?.textContent).toContain('No se han podido cargar los datos.');

            await click('Reintentar');

            expect(element.querySelectorAll('tbody tr')).toHaveLength(1);
        });

        it('should say when there are no clients', async () => {
            await render({ data: [] });

            expect(element.querySelector('table')).toBeNull();
            expect(element.textContent).toContain('Todavía no hay clientes.');
        });

        it('should show the clients', async () => {
            const unnamed = getOAuth2Client({ clientId: 'robot', clientName: undefined, owner: undefined });

            await render({ data: [getOAuth2Client(), unnamed] });

            const rows = [...element.querySelectorAll('tbody tr')].map((row) => row.textContent);
            expect(clients.list).toHaveBeenCalledWith({
                clientName: undefined,
                owner: undefined,
                pageToken: undefined,
            });
            expect(rows[0]).toContain('Portal');
            expect(rows[0]).toContain('energy');
            expect(rows[0]).toContain('Credenciales de cliente');
            expect(rows[0]).toContain('client_secret_basic');
            expect(element.querySelector('tbody a')?.getAttribute('href')).toBe('/portal');
            expect(rows[1]).toContain('Sin nombre');
            expect(rows[1]).toContain('—');
        });
    });

    describe('ClientList apply', () => {
        it('should filter by name and owner', async () => {
            await render();
            clients.list.mockResolvedValue({ data: [] });

            fill('clientName', ' Portal ');
            fill('owner', 'energy');
            await click('Filtrar');

            expect(clients.list).toHaveBeenLastCalledWith({
                clientName: 'Portal',
                owner: 'energy',
                pageToken: undefined,
            });
            expect(element.textContent).toContain('Ningún cliente coincide con el filtro.');
        });

        it('should say when there is no client with that id', async () => {
            clients.get.mockRejectedValue(new BiaApiError(404));
            await render();

            fill('clientId', 'robot');
            await click('Filtrar');

            expect(clients.get).toHaveBeenCalledWith('robot');
            expect(element.textContent).toContain('Ningún cliente coincide con el filtro.');
        });

        it('should fail when the client can not be looked up', async () => {
            clients.get.mockRejectedValue(new BiaApiError(500));
            await render();

            fill('clientId', 'robot');
            await click('Filtrar');

            expect(element.querySelector('[role=alert]')?.textContent).toContain('No se han podido cargar los datos.');
        });

        it('should look up the client by its id', async () => {
            clients.get.mockResolvedValue(getOAuth2Client({ clientId: 'robot' }));
            await render({ data: [] });

            fill('clientId', 'robot');
            await click('Filtrar');

            expect(element.querySelector('tbody tr')?.textContent).toContain('robot');
        });
    });

    describe('ClientList clear', () => {
        it('should list every client again', async () => {
            await render();
            fill('owner', 'energy');
            await click('Filtrar');

            await click('Limpiar');

            expect(clients.list).toHaveBeenLastCalledWith({
                clientName: undefined,
                owner: undefined,
                pageToken: undefined,
            });
            expect(element.querySelector<HTMLInputElement>('input[name=owner]')?.value).toBe('');
            expect(element.textContent).not.toContain('Limpiar');
        });
    });
});
