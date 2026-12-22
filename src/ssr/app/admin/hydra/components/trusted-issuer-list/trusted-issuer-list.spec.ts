import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { TrustedJwtIssuer } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getTrustedJwtIssuer } from '@mocks/hydra-app.mock';
import { textOf } from '@mocks/text.mock';

import { TrustedIssuerDialog } from '../trusted-issuer-dialog/trusted-issuer-dialog';

import { TrustedIssuerList } from './trusted-issuer-list';

describe('TrustedIssuerList', () => {
    let fixture: ComponentFixture<TrustedIssuerList>;
    let element: HTMLElement;
    let trustedIssuers: ReturnType<typeof getAuthApi>['admin']['hydra']['trustedIssuers'];
    const confirmService = { ask: vi.fn() };

    const render = async (data: TrustedJwtIssuer[] = [getTrustedJwtIssuer()]) => {
        trustedIssuers.list.mockResolvedValue({ data });
        fixture = TestBed.createComponent(TrustedIssuerList);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const click = async (text: string) => {
        [...element.querySelectorAll('button')].find((button) => textOf(button) === text)?.click();
        // Let the confirmation and the request end
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };

    beforeEach(() => {
        confirmService.ask.mockReset();
        const authApi = getAuthApi();
        trustedIssuers = authApi.admin.hydra.trustedIssuers;
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: ConfirmService, useValue: confirmService }],
        });
    });

    describe('TrustedIssuerList instance', () => {
        it('should say when they can not be loaded', async () => {
            trustedIssuers.list.mockRejectedValueOnce(new Error('Any'));

            await render();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se han podido cargar los datos.');
        });

        it('should say when there are none', async () => {
            await render([]);

            expect(element.querySelector('table')).toBeNull();
            expect(element.textContent).toContain('No hay emisores de confianza.');
        });

        it('should show the issuers and who they can act for', async () => {
            await render([
                getTrustedJwtIssuer(),
                getTrustedJwtIssuer({ id: 'any', allowAnySubject: true, subject: undefined, publicKey: undefined }),
            ]);

            const rows = [...element.querySelectorAll('tbody tr')];
            expect(trustedIssuers.list).toHaveBeenCalledWith({ issuer: undefined, pageToken: undefined });
            expect(rows[0].textContent).toContain('https://idp.test');
            expect(rows[0].querySelector('app-identity-ref')?.textContent).toBe('robot');
            expect(rows[0].textContent).toContain('reports:read');
            expect(rows[0].textContent).toContain('idp-key');
            expect(rows[1].querySelector('app-identity-ref')).toBeNull();
            expect(rows[1].textContent).toContain('Cualquier sujeto');
        });
    });

    describe('TrustedIssuerList filter', () => {
        it('should list only the issuer written', async () => {
            await render();
            const input = element.querySelector<HTMLInputElement>('input[name=issuer]')!;
            input.value = ' https://idp.test ';
            input.dispatchEvent(new Event('input'));

            await click('Filtrar');

            expect(trustedIssuers.list).toHaveBeenLastCalledWith({ issuer: 'https://idp.test', pageToken: undefined });
        });
    });

    describe('TrustedIssuerList create', () => {
        it('should not load the list again when nothing is created', async () => {
            const open = vi
                .spyOn(TestBed.inject(S84Dialog), 'open')
                .mockReturnValue({ closed: of(undefined) } as never);
            await render();

            await click('Confiar en un emisor');

            expect(open).toHaveBeenCalledWith(TrustedIssuerDialog, { width: '720px' });
            expect(trustedIssuers.list).toHaveBeenCalledOnce();
        });

        it('should load the list again with the new issuer', async () => {
            vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({
                closed: of(getTrustedJwtIssuer()),
            } as never);
            await render();

            await click('Confiar en un emisor');

            expect(trustedIssuers.list).toHaveBeenCalledTimes(2);
        });
    });

    describe('TrustedIssuerList delete', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Dejar de confiar');

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Los JWTs de https://idp.test dejarán de aceptarse.' }),
            );
            expect(trustedIssuers.delete).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            confirmService.ask.mockResolvedValue(true);
            trustedIssuers.delete.mockRejectedValue(new Error('Any'));
            await render();

            await click('Dejar de confiar');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
        });

        it('should stop trusting the issuer and load the list again', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();
            trustedIssuers.list.mockResolvedValue({ data: [] });

            await click('Dejar de confiar');

            expect(trustedIssuers.delete).toHaveBeenCalledWith('trusted-id');
            expect(element.textContent).toContain('No hay emisores de confianza.');
        });
    });
});
