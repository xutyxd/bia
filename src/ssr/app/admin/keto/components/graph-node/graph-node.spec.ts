import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';
import { textOf } from '@mocks/text.mock';

import { buildGraph } from '../../functions/build-graph.function';
import { foldGraph } from '../../functions/fold-graph.function';
import { IGraphNode } from '../../interfaces/relation-graph.interface';

import { GraphNode } from './graph-node';

describe('GraphNode', () => {
    let fixture: ComponentFixture<GraphNode>;
    let element: HTMLElement;

    const { nodes } = buildGraph(getGraphTuples(), getGraphNamespaces());
    const nodeOf = (key: string) => nodes.find((node) => node.key === key)!;

    const render = async (node: IGraphNode, inputs: Record<string, unknown> = {}) => {
        fixture = TestBed.createComponent(GraphNode);
        Object.entries({ node, names: new Map(), ...inputs }).forEach(([name, value]) =>
            fixture.componentRef.setInput(name, value),
        );
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const listen = (name: 'chosen' | 'started' | 'permissionChosen' | 'connected') => {
        const listener = vi.fn();
        fixture.componentInstance[name].subscribe(listener);

        return listener;
    };

    beforeEach(() => TestBed.configureTestingModule({ providers: provideAppTesting() }));

    it('should show an id as it is and an identity by its name', async () => {
        await render(nodeOf('@ada'));
        expect(textOf(element.querySelector('.graph-node__header'))).toBe('Id ada');

        await render(nodeOf('@ada'), { names: new Map([['@ada', 'ada@example.com']]) });
        expect(textOf(element.querySelector('.graph-node__header'))).toBe('Identidad ada@example.com');
    });

    it('should show a relation per port and warn about the unexpected one', async () => {
        await render(nodeOf('Resource:docs/2026'), { odd: new Set(['parents']) });

        expect([...element.querySelectorAll('.graph-node__relation')].map(textOf)).toStrictEqual(['editors_user', 'parents']);
        expect(element.querySelector('.graph-node__port--odd')?.getAttribute('data-relation')).toBe('parents');
    });

    it('should turn on the lights that Keto allows', async () => {
        await render(nodeOf('Resource:docs'), {
            lights: new Map([
                ['Resource:docs#read', 'allowed'],
                ['Resource:docs#update', 'denied'],
            ]),
        });

        expect([...element.querySelectorAll('.graph-node__light')].map(textOf)).toStrictEqual([
            'readpermitido',
            'updatedenegado',
        ]);
    });

    it('should tell what is pressed', async () => {
        await render(nodeOf('Resource:docs'), { editable: true });
        const [chosen, started, permissionChosen] = [listen('chosen'), listen('started'), listen('permissionChosen')];

        element.querySelector<HTMLElement>('.graph-node__header')?.click();
        element.querySelector<HTMLElement>('[data-output]')?.click();
        element.querySelector<HTMLElement>('.graph-node__light')?.click();

        expect(chosen).toHaveBeenCalledTimes(1);
        expect(started).toHaveBeenCalledTimes(1);
        expect(permissionChosen).toHaveBeenCalledWith('read');
    });

    it('should not offer to plug it to who can not', async () => {
        await render(nodeOf('Group:acme'));
        expect(element.querySelector('.graph-node__jack--output')).not.toBeNull();
        expect(element.querySelector('[data-output]')).toBeNull();

        await render(nodeOf('Application:portal'), { editable: true });
        expect(element.querySelector('.graph-node__jack--output')).toBeNull();
    });

    it('should offer the free relations with a cable over it', async () => {
        const [tuple] = getGraphTuples(['Resource:docs#viewers_user@ada']);
        const connection = { relation: 'viewers_user', tuple, loop: true };
        await render(nodeOf('Resource:docs'), { connections: [connection] });
        const connected = listen('connected');

        element.querySelector<HTMLElement>('app-graph-inputs button')?.click();

        expect(connected).toHaveBeenCalledWith(connection);
    });

    it('should show how many are folded and some of them', async () => {
        const people = Array.from({ length: 5 }, (_, index) => `Group:acme#members_user@user-${index}`);
        const graph = foldGraph(buildGraph(getGraphTuples(people), getGraphNamespaces()), new Set());

        await render(graph.nodes.find(({ members }) => members.length)!, { editable: true });

        expect(textOf(element.querySelector('.graph-node__header'))).toBe('Identidad ×5 user-0, user-1, user-2…');
        expect(element.querySelector('[data-output]')).toBeNull();
    });
});
