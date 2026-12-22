import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogRef } from '@angular/cdk/dialog';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';

import { TupleBatchDialog } from './tuple-batch-dialog';

describe('TupleBatchDialog', () => {
    let fixture: ComponentFixture<TupleBatchDialog>;
    let element: HTMLElement;
    let relationTuples: ReturnType<typeof getAuthApi>['admin']['keto']['relationTuples'];
    const dialogRef = { close: vi.fn() };

    const write = async (text: string) => {
        const textarea = element.querySelector('textarea')!;
        textarea.value = text;
        textarea.dispatchEvent(new Event('input'));
        await fixture.whenStable();
    };
    const apply = async () => {
        // The form, as Enter would: the button may be disabled
        element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
        await fixture.whenStable();
    };
    const submitButton = () => element.querySelector<HTMLButtonElement>('button[type=submit]');

    beforeEach(async () => {
        dialogRef.close.mockReset();
        const authApi = getAuthApi();
        relationTuples = authApi.admin.keto.relationTuples;
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: DialogRef, useValue: dialogRef }],
        });
        fixture = TestBed.createComponent(TupleBatchDialog);
        element = fixture.nativeElement;
        await fixture.whenStable();
    });

    describe('TupleBatchDialog apply', () => {
        it('should not apply nothing', async () => {
            await write('// only a comment\n\n');

            await apply();

            expect(submitButton()?.disabled).toBe(true);
            expect(submitButton()?.textContent.trim()).toBe('Aplicar 0');
            expect(element.querySelector('ul')).toBeNull();
            expect(relationTuples.patch).not.toHaveBeenCalled();
        });

        it('should not apply lines that are not tuples', async () => {
            await write('+ Group:devs#members@ada\nnot a tuple\n- Group:devs#members@Role:#x');

            await apply();

            const items = [...element.querySelectorAll('li')].map((item) => item.textContent);
            expect(items[1]).toContain('Línea 2');
            expect(items[2]).toContain('Línea 3');
            expect(element.querySelector('[role=alert]')?.textContent).toBe('Hay líneas que no son tuplas.');
            expect(submitButton()?.disabled).toBe(true);
            expect(relationTuples.patch).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            relationTuples.patch.mockRejectedValue(new Error('Any'));
            await write('Group:devs#members@ada');

            await apply();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
            expect(dialogRef.close).not.toHaveBeenCalled();
        });

        it('should apply every change in one patch and close', async () => {
            relationTuples.patch.mockResolvedValue(undefined);
            await write('+ Group:devs#members@ada\n// comment\n-Resource:doc#viewers@Group:devs#members\nRole:x#y@bea');

            const items = [...element.querySelectorAll('li')].map((item) => item.textContent.replace(/\s+/g, ' '));
            expect(items).toStrictEqual([
                ' Añadir Group:devs#members@ada',
                ' Borrar Resource:doc#viewers@Group:devs#members',
                ' Añadir Role:x#y@bea',
            ]);
            expect(submitButton()?.textContent.trim()).toBe('Aplicar 3');

            submitButton()?.click();
            await fixture.whenStable();

            expect(relationTuples.patch).toHaveBeenCalledWith([
                {
                    action: 'insert',
                    tuple: { namespace: 'Group', object: 'devs', relation: 'members', subjectId: 'ada' },
                },
                {
                    action: 'delete',
                    tuple: {
                        namespace: 'Resource',
                        object: 'doc',
                        relation: 'viewers',
                        subjectSet: { namespace: 'Group', object: 'devs', relation: 'members' },
                    },
                },
                { action: 'insert', tuple: { namespace: 'Role', object: 'x', relation: 'y', subjectId: 'bea' } },
            ]);
            expect(dialogRef.close).toHaveBeenCalledWith(true);
        });
    });
});
