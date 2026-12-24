import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { RelationTuple } from '@package';

import { MeService } from '@admin/services/me.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getAdmin, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';
import { textOf } from '@mocks/text.mock';

import { IGraphSelection } from '../../interfaces/relation-graph.interface';
import { RelationGraphService } from '../../services/relation-graph.service';

import { TupleDialog } from '../tuple-dialog/tuple-dialog';

import { GraphPanel } from './graph-panel';

describe('GraphPanel', () => {
    let fixture: ComponentFixture<GraphPanel>;
    let element: HTMLElement;
    let service: RelationGraphService;
    let meService: ReturnType<typeof getMeService>;
    let keto: ReturnType<typeof getAuthApi>['admin']['keto'];

    const render = async (selection: IGraphSelection = {}, tuples = getGraphTuples(), me = getAdmin()) => {
        meService.me.set(me);
        keto.graph.mockResolvedValue({ tuples, truncated: false });
        service = TestBed.inject(RelationGraphService);
        fixture = TestBed.createComponent(GraphPanel);
        element = fixture.nativeElement;
        await fixture.whenStable();
        service.select(selection);
        await fixture.whenStable();
    };
    const button = (text: string) =>
        [...element.querySelectorAll<HTMLElement>('button, a')].find((item) => textOf(item) === text);
    const click = async (text: string) => {
        button(text)?.click();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };

    beforeEach(() => {
        const authApi = getAuthApi();
        meService = getMeService();
        keto = authApi.admin.keto;
        keto.namespaces.mockResolvedValue(getGraphNamespaces());
        keto.relationTuples.patch.mockResolvedValue(undefined);
        keto.checkBatch.mockImplementation(async (tuples: RelationTuple[]) =>
            tuples.map(({ relation }) => ({ allowed: relation === 'read' })),
        );
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: MeService, useValue: meService },
                RelationGraphService,
            ],
        });
    });

    describe('GraphPanel without selection', () => {
        it('should not teach how to change it to who can not', async () => {
            await render({}, undefined, getMe({ permissions: ['tuples:view'] }));

            expect(element.querySelectorAll('.graph-panel__tips li')).toHaveLength(2);
        });

        it('should say how to read the graph', async () => {
            await render();

            expect(textOf(element.querySelector('h2'))).toBe('Cómo leerlo');
            expect(element.querySelectorAll('.graph-panel__tips li')).toHaveLength(4);
            expect(element.textContent).not.toContain('Avisos');
        });

        it('should take to what is worth a look', async () => {
            await render({}, getGraphTuples(['Application:portal#app.use@ada', 'Group:a#members_group@Group:a']));
            expect(textOf(element)).toContain('Avisos (2)');

            await click('No encaja con el modelo Application:portal#app.use@ada');

            expect(service.selectedEdge()?.expected).toBe(false);
            expect(textOf(element.querySelector('.app-message--error'))).toContain('El modelo no espera esto aquí');
        });
    });

    describe('GraphPanel node', () => {
        it('should say what somebody can do', async () => {
            await render({ node: '@ada' });

            const abilities = [...element.querySelectorAll('.graph-panel__ability')].map(textOf);

            expect(abilities).toStrictEqual([
                'Application:portal Llega, pero Keto no le da ningún permiso.',
                'Resource:docs read',
                'Resource:docs/2026 read',
            ]);
        });

        it('should say that somebody gets nowhere', async () => {
            await render({ node: '@ada' }, getGraphTuples(['Group:acme#members_user@ada']));

            expect(element.textContent).toContain('No llega a ningún objeto.');
        });

        it('should say what a group leads to and who is in it', async () => {
            await render({ node: 'Group:acme' });

            const names = [...element.querySelectorAll('.graph-panel__list button')].map(textOf);

            expect(names.slice(0, 5)).toStrictEqual([
                'Application:portal',
                'Resource:docs',
                'Resource:docs/2026',
                'ada',
                'bea',
            ]);
        });

        it('should say who has a permission', async () => {
            await render({ node: 'Resource:docs', permission: 'read' });
            expect(textOf(element)).toContain('Quién puede read');
            expect(button('ada')).toBeDefined();

            await render({ node: 'Resource:docs', permission: 'update' });
            expect(element.textContent).toContain('Nadie tiene este permiso.');
        });

        it('should offer to isolate it, unless it already is', async () => {
            await render({ node: 'Group:acme' });
            expect(button('Aislar')?.getAttribute('href')).toBe('/?namespace=Group&object=acme');

            service.focus.set({ namespace: 'Group', object: 'acme' });
            await fixture.whenStable();

            expect(button('Aislar')).toBeUndefined();
        });

        it('should unfold the ones that are the same', async () => {
            const people = Array.from({ length: 5 }, (_, index) => `Group:acme#members_user@user-${index}`);
            await render({}, getGraphTuples(people));
            service.select({ node: service.graph().nodes.find(({ members }) => members.length)!.key });
            await fixture.whenStable();

            await click('Desplegar los 5');

            expect(service.graph().nodes).toHaveLength(6);
        });

        it('should take a draft off the table', async () => {
            await render();
            service.put({ namespace: 'Role', name: 'new' });
            await fixture.whenStable();
            expect(element.textContent).toContain('Keto no lo conoce todavía');

            await click('Quitar de la mesa');

            expect(service.nodes().has('Role:new')).toBe(false);
        });

        it.each([
            ['@ada', 'Conectarlo a…', { subjectId: 'ada' }],
            [
                'Group:acme',
                'Conectarlo a…',
                { subjectMode: 'set', subjectSetNamespace: 'Group', subjectSetObject: 'acme' },
            ],
            ['Group:acme', 'Conectarle algo…', { namespace: 'Group', object: 'acme' }],
        ])('should plug %s with a form (%s)', async (node, text, data) => {
            const open = vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({ closed: of({}) } as never);
            await render({ node });

            await click(text);

            expect(open).toHaveBeenCalledWith(TupleDialog, { data, width: '720px' });
            expect(keto.graph).toHaveBeenCalledTimes(2);
        });
    });

    describe('GraphPanel edge', () => {
        it('should say what the cable means', async () => {
            await render({ edge: 'Role:member#members_group Group:acme' });

            expect(textOf(element.querySelector('h2'))).toBe('Group:acme está en members_group de Role:member');
            expect(element.querySelector('s84-select')).toBeNull();
        });

        it('should move it to another relation without a moment without it', async () => {
            await render({ edge: 'Resource:docs/2026#editors_user @bea' });

            element.querySelector<HTMLElement>('s84-select [role=combobox], s84-select')?.click();
            await fixture.whenStable();
            [...document.querySelectorAll<HTMLElement>('s84-option')]
                .find((option) => textOf(option) === 'viewers_user')
                ?.click();
            await fixture.whenStable();

            const [before, after] = getGraphTuples([
                'Resource:docs/2026#editors_user@bea',
                'Resource:docs/2026#viewers_user@bea',
            ]);
            expect(keto.relationTuples.patch).toHaveBeenCalledWith([
                { action: 'insert', tuple: after },
                { action: 'delete', tuple: before },
            ]);
        });
    });

    describe('GraphPanel changes', () => {
        it('should undo a change', async () => {
            await render({}, getGraphTuples(['Group:acme#members_user@ada']));
            keto.graph.mockResolvedValue({ tuples: getGraphTuples(['Group:acme#members_user@bea']), truncated: false });
            service.refresh();
            await fixture.whenStable();
            const changes = [...element.querySelectorAll('.graph-panel__changes li')];
            expect(changes.map((change) => textOf(change.querySelector('p')))).toStrictEqual([
                'beaGroup:acmemembers_user',
                'adaGroup:acmemembers_user',
            ]);

            changes[1].querySelector('button')?.click();
            await fixture.whenStable();

            expect(keto.relationTuples.patch).toHaveBeenCalledWith([
                { action: 'insert', tuple: getGraphTuples(['Group:acme#members_user@ada'])[0] },
            ]);
        });
    });
});
