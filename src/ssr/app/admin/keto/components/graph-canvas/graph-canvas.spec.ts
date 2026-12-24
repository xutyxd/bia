import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmService } from '@common/services/confirm.service';

import { MeService } from '@admin/services/me.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getAdmin, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';
import { textOf } from '@mocks/text.mock';

import { RelationGraphService } from '../../services/relation-graph.service';

import { GraphCanvas } from './graph-canvas';

describe('GraphCanvas', () => {
    let fixture: ComponentFixture<GraphCanvas>;
    let element: HTMLElement;
    let service: RelationGraphService;
    let meService: ReturnType<typeof getMeService>;
    let keto: ReturnType<typeof getAuthApi>['admin']['keto'];
    /** What is under the pointer: jsdom does not draw */
    let under: Element | null;
    const confirmService = { ask: vi.fn() };
    const scrollTo = vi.fn();

    const render = async (tuples = getGraphTuples(), me = getAdmin()) => {
        meService.me.set(me);
        keto.graph.mockResolvedValue({ tuples, truncated: false });
        service = TestBed.inject(RelationGraphService);
        fixture = TestBed.createComponent(GraphCanvas);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const settle = async () => {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };
    const node = (key: string) => element.querySelector<HTMLElement>(`[data-node="${key}"]`)!;
    const output = (key: string) => node(key).querySelector<HTMLElement>('[data-output]')!;
    const hand = () => element.querySelector('.graph-canvas__hand');
    const free = () => [...element.querySelectorAll<HTMLElement>('app-graph-inputs button')];
    const point = (type: string, target: EventTarget, init: PointerEventInit = {}) =>
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerType: 'mouse', ...init }));
    const press = async (target: Element) => {
        target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await settle();
    };
    const drag = async (from: string, to: Element | null) => {
        point('pointerdown', output(from));
        under = to;
        point('pointermove', document, { clientX: 200, clientY: 200, buttons: 1 });
        await fixture.whenStable();
        point('pointerup', document, { clientX: 200, clientY: 200 });
        await settle();
    };

    beforeEach(() => {
        confirmService.ask.mockReset();
        scrollTo.mockReset();
        under = null;
        document.elementFromPoint = () => under;
        Element.prototype.scrollTo = scrollTo;
        Element.prototype.scrollBy = vi.fn();
        const authApi = getAuthApi();
        meService = getMeService();
        keto = authApi.admin.keto;
        keto.namespaces.mockResolvedValue(getGraphNamespaces());
        keto.relationTuples.patch.mockResolvedValue(undefined);
        keto.checkBatch.mockResolvedValue([]);
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: MeService, useValue: meService },
                RelationGraphService,
                { provide: ConfirmService, useValue: confirmService },
            ],
        });
    });

    describe('GraphCanvas instance', () => {
        it('should draw every node and cable', async () => {
            await render();

            expect(element.querySelectorAll('[data-node]')).toHaveLength(7);
            expect(element.querySelectorAll('.cable')).toHaveLength(7);
            expect([...element.querySelectorAll('h2')].map(textOf)).toStrictEqual([
                '01 // Quién',
                '02 // A través de',
                '03 // Sobre qué',
            ]);
        });

        it('should make out loops and what the model does not expect', async () => {
            await render(getGraphTuples(['Group:a#members_group@Group:a', 'Application:portal#app.use@ada']));

            expect(element.querySelectorAll('.cable--loop')).toHaveLength(1);
            expect(element.querySelectorAll('.cable--odd')).toHaveLength(1);
            expect(node('Application:portal').querySelector('.graph-node__port--odd')).not.toBeNull();
        });
    });

    describe('GraphCanvas select', () => {
        it('should light what the node touches and dim the rest, until the background is pressed', async () => {
            await render();

            await press(node('@ada').querySelector('.graph-node__header')!);
            expect(service.selection().node).toBe('@ada');
            expect(node('@bea').classList).toContain('graph-node--dim');
            expect(node('Group:acme').classList).not.toContain('graph-node--dim');

            await press(element.querySelector('.graph-canvas')!);
            expect(service.selection()).toStrictEqual({});
        });

        it('should select a permission and a cable', async () => {
            await render();

            await press(node('Resource:docs').querySelector('.graph-node__light')!);
            expect(service.selection()).toMatchObject({ node: 'Resource:docs', permission: 'read' });

            await press(element.querySelector('[data-cable="Resource:docs#viewers_group Group:acme"]')!);
            expect(service.selection()).toStrictEqual({ edge: 'Resource:docs#viewers_group Group:acme' });
            expect(textOf(element.querySelector('.graph-canvas__chip'))).toBe('viewers_group Desconectar');
        });
    });

    describe('GraphCanvas plug', () => {
        it('should not let who can not change it', async () => {
            await render(undefined, getMe({ permissions: ['tuples:view'] }));

            expect(element.querySelector('[data-output]')).toBeNull();
        });

        it('should write the tuple when a cable is dropped where there is only one way', async () => {
            await render();

            await drag('@ada', node('Role:member'));

            expect(keto.relationTuples.patch).toHaveBeenCalledWith([
                { action: 'insert', tuple: getGraphTuples(['Role:member#members_user@ada'])[0] },
            ]);
            expect(hand()).toBeNull();
            expect(service.plugging()).toBe(false);
        });

        it('should ask for the relation when there are more', async () => {
            await render();

            await drag('@ada', node('Resource:docs'));
            expect(keto.relationTuples.patch).not.toHaveBeenCalled();
            expect(free().map(textOf)).toStrictEqual(['editors_user', 'viewers_user']);

            await press(free()[1]);

            expect(keto.relationTuples.patch).toHaveBeenCalledWith([
                { action: 'insert', tuple: getGraphTuples(['Resource:docs#viewers_user@ada'])[0] },
            ]);
        });

        it('should use the relation it is dropped on', async () => {
            await render(getGraphTuples(['Resource:docs#viewers_user@ada', 'Resource:docs#editors_user@bea']));

            await drag('@ada', node('Resource:docs').querySelector('[data-relation=editors_user]'));

            expect(keto.relationTuples.patch).toHaveBeenCalledWith([
                { action: 'insert', tuple: getGraphTuples(['Resource:docs#editors_user@ada'])[0] },
            ]);
        });

        it('should say why a node does not take it, and let go on the background', async () => {
            await render();

            await drag('@ada', node('Application:portal'));
            expect(textOf(hand())).toContain('Application:portal no admite ada');
            expect(node('Application:portal').classList).toContain('graph-node--dim');

            await press(element.querySelector('.graph-canvas')!);
            expect(hand()).toBeNull();

            await drag('@ada', null);
            expect(hand()).toBeNull();
            expect(keto.relationTuples.patch).not.toHaveBeenCalled();
        });

        it('should also plug by pressing an output and then a node', async () => {
            await render();

            await press(output('@ada'));
            expect(textOf(hand())).toContain('Conectando ada');
            expect(service.plugging()).toBe(true);
            await press(node('Role:member').querySelector('.graph-node__header')!);

            expect(keto.relationTuples.patch).toHaveBeenCalledTimes(1);
            expect(service.selection()).toStrictEqual({});
        });

        it('should go on scrolling while the cable is held at the border, as far as there is', async () => {
            await render();
            const scrollBy = vi.fn(function (this: Element, x: number) {
                this.scrollLeft = Math.min(20, this.scrollLeft + x);
            });
            Element.prototype.scrollBy = scrollBy as unknown as typeof Element.prototype.scrollBy;

            point('pointerdown', output('@ada'));
            point('pointermove', document, { clientX: 200, clientY: 200, buttons: 1 });
            await vi.waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(4));
            await new Promise((resolve) => requestAnimationFrame(resolve));

            expect(scrollBy).toHaveBeenCalledTimes(4);
        });

        it('should let go with Escape', async () => {
            await render();
            await press(output('@ada'));

            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            await fixture.whenStable();

            expect(hand()).toBeNull();
        });
    });

    describe('GraphCanvas unplug', () => {
        const edge = 'Role:member#members_group Group:acme';
        const unplug = async (confirmed: boolean) => {
            confirmService.ask.mockResolvedValue(confirmed);
            await render();
            service.select({ edge });
            await fixture.whenStable();
            await press(element.querySelector('.graph-canvas__chip button')!);
        };

        it('should do nothing without confirmation', async () => {
            await unplug(false);

            expect(keto.relationTuples.patch).not.toHaveBeenCalled();
        });

        it('should delete the tuple', async () => {
            await unplug(true);

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: 'Group:acme dejará de estar en members_group de Role:member. El cambio es inmediato.',
                }),
            );
            expect(keto.relationTuples.patch).toHaveBeenCalledWith([
                { action: 'delete', tuple: getGraphTuples(['Role:member#members_group@Group:acme'])[0] },
            ]);
        });
    });

    describe('GraphCanvas move', () => {
        const zoom = () => textOf(element.querySelector('.graph-canvas__zoom button:nth-child(2)'));

        it('should come closer and go away', async () => {
            await render();
            const [away, fit, closer] = [...element.querySelectorAll('.graph-canvas__zoom button')];

            await press(closer);
            expect(zoom()).toBe('120%');
            await press(away);
            expect(zoom()).toBe('100%');

            Object.defineProperty(element.querySelector('.graph-canvas'), 'clientWidth', { value: 600 });
            Object.defineProperty(element.querySelector('.graph-canvas'), 'clientHeight', { value: 5000 });
            await press(fit);
            expect(zoom()).toBe(`${((600 / service.layout().width) * 100).toFixed(0)}%`);
        });

        it('should zoom with ctrl and the wheel, and scroll without it', async () => {
            await render();
            const wheel = (ctrlKey: boolean) =>
                element
                    .querySelector('.graph-canvas')!
                    .dispatchEvent(new WheelEvent('wheel', { deltaY: -1, ctrlKey, cancelable: true }));

            expect(wheel(false)).toBe(true);
            expect(wheel(true)).toBe(false);
            await fixture.whenStable();

            expect(zoom()).toBe('110%');
        });

        it('should move the graph by dragging the background, without losing the selection', async () => {
            await render();
            service.select({ node: '@ada' });
            const canvas = element.querySelector('.graph-canvas')!;

            point('pointerdown', canvas, { clientX: 100, clientY: 100 });
            point('pointermove', document, { clientX: 60, clientY: 90 });
            point('pointerup', document);
            canvas.dispatchEvent(new MouseEvent('click', { bubbles: true }));

            expect(scrollTo).toHaveBeenCalledWith(40, 10);
            expect(service.selection().node).toBe('@ada');
        });

        it('should bring a node into view', async () => {
            await render();

            service.reveal('Application:portal');
            await fixture.whenStable();

            expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
        });
    });
});
