import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogRef } from '@angular/cdk/dialog';
import { S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { BiaApiError } from '@package';

import { getAccess } from '@mocks/access.mock';
import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getAdmin, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { MeService } from '../../../services/me.service';

import { AccessDialog, IAccessDialogData } from './access-dialog';

const BEA = { id: 'bea', name: 'bea@example.com' };

describe('AccessDialog', () => {
    let fixture: ComponentFixture<AccessDialog>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    const dialogRef = { close: vi.fn() };

    const render = async (data: Partial<IAccessDialogData> = {}, me = getAdmin()) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: MeService, useValue: getMeService(me) },
                { provide: DialogRef, useValue: dialogRef },
                { provide: S84_DIALOG_DATA, useValue: { access: getAccess(), ...data } },
            ],
        });
        fixture = TestBed.createComponent(AccessDialog);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const choose = async (area: number, level: string) => {
        const buttons = element.querySelectorAll('s84-button-toggle-group')[area].querySelectorAll('button');
        [...buttons].find((button) => textOf(button) === level)!.click();
        await fixture.whenStable();
    };
    const submit = async () => {
        element.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
        await fixture.whenStable();
    };

    beforeEach(() => {
        dialogRef.close.mockReset();
        authApi = getAuthApi();
    });

    describe('AccessDialog pick', () => {
        it('should start by choosing who, and edit what it already has', async () => {
            authApi.admin.access.search.mockResolvedValue([BEA]);
            await render();
            expect(element.querySelector('button[type=submit]')).toBeNull();

            const input = element.querySelector<HTMLInputElement>('app-search-field input')!;
            input.value = 'bea';
            input.dispatchEvent(new Event('input'));
            await vi.waitFor(() => expect(authApi.admin.access.search).toHaveBeenCalledWith('bea'));
            await fixture.whenStable();
            element.querySelector<HTMLButtonElement>('li button')!.click();
            await fixture.whenStable();

            expect(element.querySelector('[s84DialogTitle]')?.textContent).toBe('Acceso de bea@example.com');
            expect(element.querySelector<HTMLInputElement>('s84-checkbox input')?.checked).toBe(true);
            expect(element.textContent).toContain('El perfil support ya le da: Ver.');
        });
    });

    describe('AccessDialog save', () => {
        it('should only send what changes', async () => {
            await render({ identity: BEA });

            await choose(1, 'Responsable');
            await submit();

            expect(authApi.admin.access.update).toHaveBeenCalledExactlyOnceWith('bea', { levels: { clients: 'grant' } });
            expect(dialogRef.close).toHaveBeenCalledWith(true);
        });

        it('should take profiles away', async () => {
            await render({ identity: BEA });

            element.querySelector<HTMLInputElement>('s84-checkbox input')!.click();
            await fixture.whenStable();
            await submit();

            expect(authApi.admin.access.update).toHaveBeenCalledWith('bea', { profiles: [] });
        });

        it('should not call the API when nothing changes', async () => {
            await render({ identity: BEA });

            await choose(1, 'Ver');
            await choose(1, 'Gestionar');
            await submit();

            expect(authApi.admin.access.update).not.toHaveBeenCalled();
            expect(dialogRef.close).toHaveBeenCalledWith(false);
        });

        it('should stay open when it fails', async () => {
            authApi.admin.access.update.mockRejectedValue(new BiaApiError(403));
            await render({ identity: { id: 'new' } });

            await choose(1, 'Ver');
            await submit();

            expect(element.querySelector('[role=alert]')?.textContent).toContain('No tienes permiso');
            expect(dialogRef.close).not.toHaveBeenCalled();
        });

        it('should not offer profiles nor naming who is responsible to who is not an administrator', async () => {
            await render(
                { identity: BEA, access: getAccess({ profiles: [], administrators: [] }) },
                getMe({ permissions: ['clients:grant'] }),
            );

            expect(element.querySelector('s84-checkbox')).toBeNull();
            expect(element.textContent).not.toContain('Responsable');
        });
    });
});
