import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { RelationTuple } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getRelationTuple } from '@mocks/keto-app.mock';
import { textOf } from '@mocks/text.mock';

import { TupleDialog } from '../tuple-dialog/tuple-dialog';

import { SubjectTuples } from './subject-tuples';

describe('SubjectTuples', () => {
    let fixture: ComponentFixture<SubjectTuples>;
    let element: HTMLElement;
    let relationTuples: ReturnType<typeof getAuthApi>['admin']['keto']['relationTuples'];
    const confirmService = { ask: vi.fn() };

    const render = async (data: RelationTuple[] = [getRelationTuple()]) => {
        relationTuples.list.mockResolvedValue({ data });
        fixture = TestBed.createComponent(SubjectTuples);
        fixture.componentRef.setInput('subjectId', 'ada');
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
        relationTuples = authApi.admin.keto.relationTuples;
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: ConfirmService, useValue: confirmService }],
        });
    });

    describe('SubjectTuples instance', () => {
        it('should say when they can not be loaded', async () => {
            relationTuples.list.mockRejectedValueOnce(new Error('Any'));

            await render();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se han podido cargar los datos.');
        });

        it('should take to the graph around the identity', async () => {
            await render();

            expect(element.querySelector('a[href="/admin/keto/graph?subjectId=ada"]')).not.toBeNull();
        });

        it('should say when the identity has no direct permissions', async () => {
            await render([]);

            expect(element.textContent).toContain('No tiene permisos directos.');
        });

        it('should show the tuples of the identity', async () => {
            await render();

            const row = element.querySelector('tbody tr');
            expect(relationTuples.list).toHaveBeenCalledWith({ subjectId: 'ada', pageToken: undefined });
            expect(row?.textContent).toContain('Group');
            expect(row?.textContent).toContain('devs');
            expect(row?.querySelector('a')?.getAttribute('href')).toBe(
                '/admin/keto/expand?namespace=Group&object=devs&relation=members',
            );
        });
    });

    describe('SubjectTuples create', () => {
        it('should not load the list again when nothing is given', async () => {
            const open = vi
                .spyOn(TestBed.inject(S84Dialog), 'open')
                .mockReturnValue({ closed: of(undefined) } as never);
            await render();

            await click('Dar permiso');

            expect(open).toHaveBeenCalledWith(TupleDialog, { data: { subjectId: 'ada' }, width: '720px' });
            expect(relationTuples.list).toHaveBeenCalledOnce();
        });

        it('should load the list again with the new permission', async () => {
            vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({ closed: of(getRelationTuple()) } as never);
            await render();

            await click('Dar permiso');

            expect(relationTuples.list).toHaveBeenCalledTimes(2);
        });
    });

    describe('SubjectTuples revoke', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Quitar');

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Se borrará Group:devs#members@ada.' }),
            );
            expect(relationTuples.delete).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            confirmService.ask.mockResolvedValue(true);
            relationTuples.delete.mockRejectedValue(new Error('Any'));
            await render();

            await click('Quitar');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
        });

        it('should delete the tuple and load the list again', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();
            relationTuples.list.mockResolvedValue({ data: [] });

            await click('Quitar');

            expect(relationTuples.delete).toHaveBeenCalledWith(getRelationTuple());
            expect(element.textContent).toContain('No tiene permisos directos.');
        });
    });
});
