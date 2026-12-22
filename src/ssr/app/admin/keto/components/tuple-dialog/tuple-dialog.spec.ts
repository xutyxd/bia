import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogRef } from '@angular/cdk/dialog';
import { S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { BiaApiError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getRelationTuple } from '@mocks/keto-app.mock';

import { ITupleDraft } from '../../interfaces/tuple-draft.interface';

import { TupleDialog } from './tuple-dialog';

describe('TupleDialog', () => {
    let fixture: ComponentFixture<TupleDialog>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    const dialogRef = { close: vi.fn() };

    const render = async (data?: Partial<ITupleDraft>) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: DialogRef, useValue: dialogRef },
                ...(data ? [{ provide: S84_DIALOG_DATA, useValue: data }] : []),
            ],
        });
        fixture = TestBed.createComponent(TupleDialog);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
        element.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
        await fixture.whenStable();
    };

    beforeEach(() => {
        dialogRef.close.mockReset();
        authApi = getAuthApi();
        authApi.admin.keto.namespaces.mockResolvedValue([]);
    });

    describe('TupleDialog instance', () => {
        it('should ask for the whole tuple', async () => {
            await render();

            expect(element.querySelector('[s84DialogTitle]')?.textContent).toContain('Nueva tupla');
            expect(element.querySelector('input[name=subjectId]')).not.toBeNull();
        });

        it('should give permission to the identity given', async () => {
            await render({ subjectId: 'ada' });

            expect(element.querySelector('[s84DialogTitle]')?.textContent).toContain('Dar permiso');
            expect(element.querySelector('.tuple-dialog__subject')?.textContent).toContain('Para');
            expect(element.querySelector('app-identity-ref')?.textContent).toBe('ada');
            expect(element.querySelector('input[name=subjectId]')).toBeNull();
        });
    });

    describe('TupleDialog save', () => {
        it('should stay open when it fails', async () => {
            authApi.admin.keto.relationTuples.create.mockRejectedValue(new BiaApiError(409));
            await render();

            await submit();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('Ya existe otro elemento con esos datos.');
            expect(dialogRef.close).not.toHaveBeenCalled();
        });

        it('should create the tuple and close with it', async () => {
            authApi.admin.keto.relationTuples.create.mockResolvedValue(getRelationTuple());
            await render();
            fill('namespace', ' Group ');
            fill('object', 'devs');
            fill('relation', 'members');
            fill('subjectId', 'ada');

            await submit();

            expect(authApi.admin.keto.relationTuples.create).toHaveBeenCalledWith(getRelationTuple());
            expect(dialogRef.close).toHaveBeenCalledWith(getRelationTuple());
        });

        it('should give the permission to the identity given', async () => {
            authApi.admin.keto.relationTuples.create.mockResolvedValue(getRelationTuple());
            await render({ subjectId: 'ada', namespace: 'Group' });
            fill('object', 'devs');
            fill('relation', 'members');

            await submit();

            expect(authApi.admin.keto.relationTuples.create).toHaveBeenCalledWith(getRelationTuple());
        });
    });
});
