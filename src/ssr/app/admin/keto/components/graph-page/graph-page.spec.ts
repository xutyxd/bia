import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { of } from 'rxjs';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { MeService } from '@admin/services/me.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getAdmin, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';
import { textOf } from '@mocks/text.mock';

import { RelationGraphService } from '../../services/relation-graph.service';

import { GraphNodeDialog } from '../graph-node-dialog/graph-node-dialog';

import { GraphPage } from './graph-page';

describe('GraphPage', () => {
    let fixture: ComponentFixture<GraphPage>;
    let element: HTMLElement;
    let service: RelationGraphService;
    let meService: ReturnType<typeof getMeService>;
    let keto: ReturnType<typeof getAuthApi>['admin']['keto'];

    const render = async (inputs: Record<string, string> = {}, me = getAdmin()) => {
        meService.me.set(me);
        fixture = TestBed.createComponent(GraphPage);
        Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
        element = fixture.nativeElement;
        service = fixture.debugElement.injector.get(RelationGraphService);
        await fixture.whenStable();
    };
    const button = (text: string) =>
        [...element.querySelectorAll<HTMLElement>('button')].find(
            (item) => textOf(item) === text || item.getAttribute('aria-label') === text,
        );
    const click = async (text: string) => {
        button(text)?.click();
        await fixture.whenStable();
    };
    const search = async (text: string) => {
        const input = element.querySelector<HTMLInputElement>('app-search-field input')!;
        input.value = text;
        input.dispatchEvent(new Event('input'));
        // The field waits until the typing ends
        await new Promise((resolve) => setTimeout(resolve, 400));
        await fixture.whenStable();
    };
    const escape = async (event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) => {
        document.dispatchEvent(event);
        await fixture.whenStable();
    };

    beforeEach(() => {
        Element.prototype.scrollTo = vi.fn();
        const authApi = getAuthApi();
        meService = getMeService();
        keto = authApi.admin.keto;
        keto.namespaces.mockResolvedValue(getGraphNamespaces());
        keto.graph.mockResolvedValue({ tuples: getGraphTuples(), truncated: false });
        keto.checkBatch.mockResolvedValue([]);
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: MeService, useValue: meService }],
        });
    });

    describe('GraphPage instance', () => {
        it('should ask for the graph only once', async () => {
            await render();

            expect(keto.graph.mock.calls).toStrictEqual([[{}]]);
        });

        it('should offer to retry when it fails', async () => {
            keto.graph.mockRejectedValueOnce(new Error('Any'));
            await render();
            expect(textOf(element.querySelector('[role=alert]'))).toContain('No se han podido cargar los datos.');
            expect(textOf(element)).toContain('Sin conexión');

            await click('Reintentar');

            expect(element.querySelectorAll('[data-node]')).toHaveLength(7);
            expect(textOf(element)).toContain('En vivo');
        });

        it('should say that there is nothing', async () => {
            keto.graph.mockResolvedValue({ tuples: [], truncated: false });

            await render();
            expect(textOf(element.querySelector('.graph-page__empty'))).toContain('No hay relaciones todavía.');

            await render({ subjectId: 'ada' });
            expect(textOf(element.querySelector('.graph-page__empty'))).toContain('de este nodo');
        });

        it('should say that not everything is shown', async () => {
            keto.graph.mockResolvedValue({ tuples: getGraphTuples(), truncated: true });

            await render();

            expect(textOf(element.querySelector('[role=status]'))).toContain('se muestran 7');
        });

        it('should not offer to add nodes to who can not plug them', async () => {
            await render({}, getMe({ permissions: ['tuples:view'] }));

            expect(button('Añadir módulo')).toBeUndefined();
            expect(button('Aislar…')).toBeDefined();
        });

        it('should show only what is around the node of the url, selected', async () => {
            await render({ namespace: 'Group', object: 'acme' });

            expect(keto.graph).toHaveBeenLastCalledWith({ namespace: 'Group', object: 'acme' });
            expect(service.selection().node).toBe('Group:acme');
            expect(textOf(element.querySelector('.graph-page__strip'))).toContain('Alrededor de Group:acme');
        });

        it('should name who the graph is around', async () => {
            await render({ subjectId: 'ada' });

            expect(keto.graph).toHaveBeenLastCalledWith({ subjectId: 'ada' });
            expect(textOf(element.querySelector('.graph-page__strip'))).toContain('Alrededor de ada');
        });
    });

    describe('GraphPage search', () => {
        it('should go from one found to the next', async () => {
            await render();
            const submit = async () => {
                element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
                await fixture.whenStable();
            };

            await search('docs');
            expect(textOf(element.querySelector('.graph-page__search'))).toContain('2 encontrados');

            await submit();
            expect(service.selection().node).toBe('Resource:docs');
            await submit();
            expect(service.selection().node).toBe('Resource:docs/2026');
            await submit();
            expect(service.selection().node).toBe('Resource:docs');

            await search('nobody');
            await submit();
            expect(service.selection().node).toBe('Resource:docs');
        });
    });

    describe('GraphPage controls', () => {
        it('should pause and go on', async () => {
            await render();

            await click('Pausar');
            expect(service.live()).toBe(false);
            expect(textOf(element)).toContain('En pausa');

            await click('Reanudar');
            expect(service.live()).toBe(true);
        });

        it('should group again what was unfolded', async () => {
            await render();
            service.unfold('any');
            await fixture.whenStable();

            await click('Agrupar iguales');

            expect(service.hasUnfolded()).toBe(false);
        });

        it('should fill the window until Escape, unless it was for something else', async () => {
            await render();
            const expanded = () => element.querySelector('.app-expanded') !== null;

            await click('Ampliar a toda la ventana');
            expect(expanded()).toBe(true);

            service.plugging.set(true);
            await escape();
            expect(expanded()).toBe(true);

            service.plugging.set(false);
            await escape();
            expect(expanded()).toBe(false);
        });
    });

    describe('GraphPage choose', () => {
        const answer = (ref: unknown) =>
            vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({ closed: of(ref) } as never);

        it('should do nothing without an answer', async () => {
            const open = answer(undefined);
            await render();

            await click('Añadir módulo');

            expect(open).toHaveBeenCalledWith(GraphNodeDialog, { data: { action: 'add' }, width: '520px' });
            expect(service.graph().nodes).toHaveLength(7);
        });

        it('should put the node on the table', async () => {
            answer({ namespace: 'Role', name: 'new' });
            await render();

            await click('Añadir módulo');

            expect(service.selection().node).toBe('Role:new');
        });

        it.each([
            [{ name: 'ada' }, { subjectId: 'ada' }],
            [
                { namespace: 'Group', name: 'acme' },
                { namespace: 'Group', object: 'acme' },
            ],
        ])('should isolate %o in the url, to share it', async (ref, queryParams) => {
            answer(ref);
            await render();
            const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

            await click('Aislar…');

            expect(navigate).toHaveBeenCalledWith([], { queryParams });
        });
    });
});
