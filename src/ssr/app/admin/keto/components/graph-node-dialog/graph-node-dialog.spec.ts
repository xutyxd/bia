import { DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { IdentityPicker } from '@admin/components/identity-picker/identity-picker';
import { MeService } from '@admin/services/me.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { GraphNodeDialog, IGraphNodeDialogData } from './graph-node-dialog';

describe('GraphNodeDialog', () => {
    let fixture: ComponentFixture<GraphNodeDialog>;
    let element: HTMLElement;
    const dialogRef = { close: vi.fn() };

    const render = async (action: IGraphNodeDialogData['action'] = 'add', me = getMeService()) => {
        const authApi = getAuthApi();
        authApi.admin.keto.namespaces.mockResolvedValue([]);
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: MeService, useValue: me },
                { provide: DialogRef, useValue: dialogRef },
                { provide: S84_DIALOG_DATA, useValue: { action } },
            ],
        });
        fixture = TestBed.createComponent(GraphNodeDialog);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const choose = async (text: string) => {
        [...element.querySelectorAll<HTMLElement>('button, [role=radio]')].find((item) => textOf(item) === text)?.click();
        await fixture.whenStable();
    };
    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const submit = () => element.querySelector<HTMLButtonElement>('button[type=submit]')?.click();

    beforeEach(() => dialogRef.close.mockReset());

    it('should stay open until the object is complete', async () => {
        await render();
        fill('name', 'acme');

        submit();

        expect(dialogRef.close).not.toHaveBeenCalled();
    });

    it('should answer the object', async () => {
        await render('isolate');
        expect(textOf(element.querySelector('[s84DialogTitle]'))).toBe('Aislar');
        fill('namespace', ' Group ');
        fill('name', 'acme');

        submit();

        expect(dialogRef.close).toHaveBeenCalledWith({ namespace: 'Group', name: 'acme' });
    });

    it('should answer any other id', async () => {
        await render();
        await choose('Id');
        fill('name', 'machine');

        submit();

        expect(dialogRef.close).toHaveBeenCalledWith({ name: 'machine' });
    });

    it('should answer the identity that is picked', async () => {
        await render();
        await choose('Identidad');

        fixture.debugElement.query(By.directive(IdentityPicker)).componentInstance.picked.emit(getIdentity());

        expect(dialogRef.close).toHaveBeenCalledWith({ name: 'identity-id' });
    });

    it('should not search identities without permission to see them', async () => {
        await render('add', getMeService(getMe({ permissions: ['tuples:view'] })));

        await choose('Identidad');

        expect(element.querySelector('app-identity-picker')).toBeNull();
    });
});
