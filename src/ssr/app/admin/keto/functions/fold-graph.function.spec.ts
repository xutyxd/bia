import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';

import { buildGraph } from './build-graph.function';
import { foldGraph } from './fold-graph.function';

describe('foldGraph', () => {
    const people = (count: number, group = 'acme') =>
        Array.from({ length: count }, (_, index) => `Group:${group}#members_user@${group}-${index}`);
    const graph = (texts: string[]) => buildGraph(getGraphTuples(texts), getGraphNamespaces());

    it('should leave a few alone', () => {
        const small = graph(people(4));

        expect(foldGraph(small, new Set())).toStrictEqual(small);
    });

    it('should fold the ones with exactly the same cables', () => {
        const { nodes, edges } = foldGraph(
            graph([...people(6), 'Resource:docs#viewers_user@acme-0', 'Role:member#members_group@Group:acme']),
            new Set(),
        );
        const [fold] = nodes.filter(({ members }) => members.length);

        // The one that also reads the folder stays out
        expect(fold.members.map(({ name }) => name)).toStrictEqual(['acme-1', 'acme-2', 'acme-3', 'acme-4', 'acme-5']);
        expect(edges.find(({ source }) => source === fold.key)).toMatchObject({ target: 'Group:acme', tuples: { length: 5 } });
        expect(nodes.map(({ key }) => key)).toContain('@acme-0');
    });

    it('should fold the objects that are given to the same ones', () => {
        const objects = Array.from({ length: 5 }, (_, index) => `Resource:doc-${index}#viewers_group@Group:acme`);
        const { nodes } = foldGraph(graph(['Group:acme#members_user@ada', ...objects]), new Set());

        expect(nodes.find(({ members }) => members.length)?.namespace).toBe('Resource');
    });

    it('should not fold what is in the middle', () => {
        const groups = Array.from({ length: 6 }, (_, index) => [
            `Group:g${index}#members_user@ada`,
            `Role:member#members_group@Group:g${index}`,
        ]).flat();

        expect(foldGraph(graph(groups), new Set()).nodes.every(({ members }) => !members.length)).toBe(true);
    });

    it('should show open the ones asked for', () => {
        const whole = graph(people(5));
        const [fold] = foldGraph(whole, new Set()).nodes.filter(({ members }) => members.length);

        expect(foldGraph(whole, new Set([fold.key]))).toStrictEqual(whole);
    });
});
