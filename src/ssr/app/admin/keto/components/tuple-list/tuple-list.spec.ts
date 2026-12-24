import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { KetoNamespace, RelationTuple } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getKetoNamespaces, getRelationTuple } from '@mocks/keto-app.mock';
import { getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { TupleBatchDialog } from '../tuple-batch-dialog/tuple-batch-dialog';
import { TupleDialog } from '../tuple-dialog/tuple-dialog';

import { MeService } from '../../../services/me.service';

import { TupleList } from './tuple-list';

const BEA = getRelationTuple({ subjectId: 'bea' });
const NO_FILTERS = { namespace: undefined, object: undefined, relation: undefined, pageToken: undefined };

describe('TupleList', () => {
    let fixture: ComponentFixture<TupleList>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    let relationTuples: ReturnType<typeof getAuthApi>['admin']['keto']['relationTuples'];
    const confirmService = { ask: vi.fn() };

    const render = async (data: RelationTuple[] = [getRelationTuple(), BEA], namespaces: KetoNamespace[] = []) => {
        relationTuples.list.mockResolvedValue({ data });
        authApi.admin.keto.namespaces.mockResolvedValue(namespaces);
        fixture = TestBed.createComponent(TupleList);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const find = (text: string) =>
        [...element.querySelectorAll<HTMLElement>('button, [role=radio]')].find(
            (item) => textOf(item) === text,
        );
    const click = async (target: HTMLElement | null | undefined) => {
        target?.click();
        // Let the confirmation and the request end
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };
    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const check = (label: string) =>
        click(element.querySelector<HTMLInputElement>(`s84-checkbox[aria-label="${label}"] input`));

    beforeEach(() => {
        confirmService.ask.mockReset();
        authApi = getAuthApi();
        relationTuples = authApi.admin.keto.relationTuples;
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: ConfirmService, useValue: confirmService }],
        });
    });

    describe('TupleList instance', () => {
        it('should offer to retry when it fails', async () => {
            relationTuples.list.mockRejectedValueOnce(new Error('Any'));
            await render();
            expect(element.querySelector('[role=alert]')?.textContent).toContain('No se han podido cargar los datos.');

            await click(find('Reintentar'));

            expect(element.querySelectorAll('tbody tr')).toHaveLength(2);
        });

        it('should take to the graph around an object', async () => {
            await render();

            expect(element.querySelector('td:nth-child(3) a')?.getAttribute('href')).toBe(
                '/admin/keto/graph?namespace=Group&object=devs',
            );
        });

        it('should say when there are no tuples', async () => {
            await render([]);

            expect(element.querySelector('table')).toBeNull();
            expect(element.textContent).toContain('No hay tuplas.');
        });

        it('should show the tuples', async () => {
            await render([getRelationTuple(), getRelationTuple({ subjectId: undefined, subjectSet: BEA })]);

            const rows = [...element.querySelectorAll('tbody tr')];
            expect(relationTuples.list).toHaveBeenCalledWith(NO_FILTERS);
            expect(rows[0].textContent).toContain('Group');
            expect(rows[0].querySelector('td:nth-child(4) a')?.getAttribute('href')).toBe(
                '/admin/keto/expand?namespace=Group&object=devs&relation=members',
            );
            expect(rows[0].querySelector('app-tuple-subject')?.textContent).toBe('ada');
            expect(rows[1].querySelector('app-tuple-subject')?.textContent).toBe('Group:devs#members');
        });

        it('should offer the namespaces and relations of the model', async () => {
            await render([], getKetoNamespaces());

            expect(element.querySelector('s84-select[name=namespace]')).not.toBeNull();
            expect(element.querySelector('input[name=relation]')).not.toBeNull();
        });
    });

    describe('TupleList apply', () => {
        it('should filter by subject id', async () => {
            await render();
            relationTuples.list.mockResolvedValue({ data: [] });
            fill('object', 'devs');
            await click(find('Id'));

            fill('subjectId', 'ada');
            await click(find('Filtrar'));

            expect(relationTuples.list).toHaveBeenLastCalledWith({ ...NO_FILTERS, object: 'devs', subjectId: 'ada' });
            expect(element.textContent).toContain('Ninguna tupla coincide con el filtro.');
        });

        it('should filter by subject set, also its members', async () => {
            await render();
            await click(find('Conjunto (subject set)'));

            fill('subjectSetNamespace', 'Group');
            fill('subjectSetObject', 'devs');
            await click(find('Filtrar'));

            expect(relationTuples.list).toHaveBeenLastCalledWith({
                ...NO_FILTERS,
                subjectSetNamespace: 'Group',
                subjectSetObject: 'devs',
                subjectSetRelation: '',
            });
        });

        it('should offer the relations of the namespace chosen', async () => {
            await render([], getKetoNamespaces());
            element.querySelector<HTMLElement>('s84-select[name=namespace]')?.click();
            await fixture.whenStable();

            await click(
                [...document.querySelectorAll<HTMLElement>('.s84-select__panel s84-option')].find(
                    (option) => textOf(option) === 'Group',
                ),
            );
            await click(find('Filtrar'));

            expect(element.querySelector('s84-select[name=relation]')).not.toBeNull();
            expect(relationTuples.list).toHaveBeenLastCalledWith({ ...NO_FILTERS, namespace: 'Group' });
        });
    });

    describe('TupleList clear', () => {
        it('should list every tuple again', async () => {
            await render();
            fill('object', 'devs');
            await click(find('Filtrar'));

            await click(find('Limpiar'));

            expect(relationTuples.list).toHaveBeenLastCalledWith(NO_FILTERS);
            expect(element.querySelector<HTMLInputElement>('input[name=object]')?.value).toBe('');
            expect(find('Limpiar')).toBeUndefined();
        });
    });

    describe('TupleList select', () => {
        it('should choose tuples one by one', async () => {
            await render();

            await check('Group:devs#members@ada');
            await check('Group:devs#members@bea');
            await check('Group:devs#members@bea');

            expect(element.textContent).toContain('1 seleccionadas');
        });

        it('should choose every tuple of the page, or none', async () => {
            await render();

            await check('Seleccionar todas');
            expect(element.textContent).toContain('2 seleccionadas');

            await check('Seleccionar todas');
            expect(find('Borrar seleccionadas')).toBeUndefined();
        });
    });

    describe('TupleList delete', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click(element.querySelector<HTMLButtonElement>('tbody button[aria-label="Borrar tupla"]'));

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Se borrará Group:devs#members@ada.' }),
            );
            expect(relationTuples.patch).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            confirmService.ask.mockResolvedValue(true);
            relationTuples.patch.mockRejectedValue(new Error('Any'));
            await render();

            await click(element.querySelector<HTMLButtonElement>('tbody button[aria-label="Borrar tupla"]'));

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
        });

        it('should delete the tuples chosen together and load the list again', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();
            await check('Seleccionar todas');
            relationTuples.list.mockResolvedValue({ data: [] });

            await click(find('Borrar seleccionadas'));

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Se borrarán 2 tuplas a la vez.' }),
            );
            expect(relationTuples.patch).toHaveBeenCalledWith([
                { action: 'delete', tuple: getRelationTuple() },
                { action: 'delete', tuple: BEA },
            ]);
            expect(element.querySelector('[role=status]')?.textContent).toBe('Tuplas borradas.');
            expect(element.textContent).toContain('No hay tuplas.');
        });
    });

    describe('TupleList create', () => {
        it('should do nothing when nothing is created', async () => {
            const open = vi
                .spyOn(TestBed.inject(S84Dialog), 'open')
                .mockReturnValue({ closed: of(undefined) } as never);
            await render();

            await click(find('Nueva tupla'));

            expect(open).toHaveBeenCalledWith(TupleDialog, { width: '720px' });
            expect(relationTuples.list).toHaveBeenCalledOnce();
            expect(element.querySelector('[role=status]')).toBeNull();
        });

        it('should say what was created and load the list again', async () => {
            vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({ closed: of(BEA) } as never);
            await render();

            await click(find('Nueva tupla'));

            expect(element.querySelector('[role=status]')?.textContent).toBe('Tupla creada: Group:devs#members@bea');
            expect(relationTuples.list).toHaveBeenCalledTimes(2);
        });
    });

    describe('TupleList batch', () => {
        it('should do nothing when nothing is applied', async () => {
            const open = vi
                .spyOn(TestBed.inject(S84Dialog), 'open')
                .mockReturnValue({ closed: of(undefined) } as never);
            await render();

            await click(find('Cambios en lote'));

            expect(open).toHaveBeenCalledWith(TupleBatchDialog, { width: '720px' });
            expect(relationTuples.list).toHaveBeenCalledOnce();
        });

        it('should say the changes were applied and load the list again', async () => {
            vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({ closed: of(true) } as never);
            await render();

            await click(find('Cambios en lote'));

            expect(element.querySelector('[role=status]')?.textContent).toBe('Cambios aplicados.');
            expect(relationTuples.list).toHaveBeenCalledTimes(2);
        });
    });

    describe('TupleList permissions', () => {
        beforeEach(() => {
            TestBed.overrideProvider(MeService, { useValue: getMeService(getMe({ permissions: ['tuples:view'] })) });
        });

        it('should not offer changes to who is not administrator', async () => {
            await render();

            expect(element.querySelectorAll('tbody tr')).toHaveLength(2);
            expect(element.querySelector('s84-checkbox')).toBeNull();
            expect(element.querySelector('tbody button')).toBeNull();
            expect(find('Cambios en lote')).toBeUndefined();
        });
    });
});
