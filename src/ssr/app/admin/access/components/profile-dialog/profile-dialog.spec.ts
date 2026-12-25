import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogRef } from '@angular/cdk/dialog';
import { S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { AccessProfile, BiaApiError } from '@package';

import { getAccess } from '@mocks/access.mock';
import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { textOf } from '@mocks/text.mock';

import { ProfileDialog } from './profile-dialog';

describe('ProfileDialog', () => {
    let fixture: ComponentFixture<ProfileDialog>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    const dialogRef = { close: vi.fn() };

    const render = async (profile?: AccessProfile) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: DialogRef, useValue: dialogRef },
                { provide: S84_DIALOG_DATA, useValue: { access: getAccess(), profile } },
            ],
        });
        fixture = TestBed.createComponent(ProfileDialog);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const write = async (name: string) => {
        const input = element.querySelector<HTMLInputElement>('input[name=name]')!;
        input.value = name;
        input.dispatchEvent(new Event('input'));
        await fixture.whenStable();
    };
    const choose = async (area: number, level: string) => {
        const buttons = element.querySelectorAll('s84-button-toggle-group')[area].querySelectorAll('button');
        [...buttons].find((button) => textOf(button) === level)!.click();
        await fixture.whenStable();
    };
    const button = () => element.querySelector<HTMLButtonElement>('button[type=submit]')!;

    beforeEach(() => {
        dialogRef.close.mockReset();
        authApi = getAuthApi();
    });

    it('should need a name and some area', async () => {
        await render();
        expect(button().disabled).toBe(true);

        await write('Atención al cliente');
        expect(element.textContent).toContain('Se guardará como atencion-al-cliente.');
        expect(button().disabled).toBe(true);

        await choose(1, 'Gestionar');
        button().click();
        await fixture.whenStable();

        expect(authApi.admin.access.saveProfile).toHaveBeenCalledWith('atencion-al-cliente', {
            levels: { clients: 'manage' },
        });
        expect(dialogRef.close).toHaveBeenCalledWith(true);
    });

    it('should not write over another profile', async () => {
        await render();

        await write('Support');
        await choose(1, 'Ver');

        expect(element.querySelector('[role=alert]')?.textContent).toContain('Ya hay un perfil con ese nombre.');
        expect(button().disabled).toBe(true);
    });

    it('should edit one, saying who it affects, and stay open when it fails', async () => {
        authApi.admin.access.saveProfile.mockRejectedValue(new BiaApiError(500));
        await render(getAccess().profiles[0]);

        expect(element.querySelector('input[name=name]')).toBeNull();
        expect(element.textContent).toContain('a quien tiene este perfil (2)');
        await choose(1, 'Ver');
        button().click();
        await fixture.whenStable();

        expect(authApi.admin.access.saveProfile).toHaveBeenCalledWith('support', {
            levels: { messages: 'view', clients: 'view' },
        });
        expect(element.querySelector('[role=alert]')?.textContent).toContain('No se ha podido');
        expect(dialogRef.close).not.toHaveBeenCalled();
    });
});
