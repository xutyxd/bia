import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';

import { buildGraph } from './build-graph.function';
import { joinTraces, traceEdge, traceNode, tracePath } from './trace-graph.function';

describe('traceGraph', () => {
    const graph = (texts?: string[]) => buildGraph(getGraphTuples(texts), getGraphNamespaces());

    describe('traceNode', () => {
        it('should be only the node when nothing goes that way', () => {
            const trace = traceNode(graph(), '@ada', 'up');

            expect([...trace.nodes]).toStrictEqual(['@ada']);
            expect(trace.edges.size).toBe(0);
        });

        it('should follow the cables down', () => {
            const { nodes } = traceNode(graph(), '@ada', 'down');

            expect([...nodes].sort()).toStrictEqual([
                '@ada',
                'Application:portal',
                'Group:acme',
                'Resource:docs',
                'Resource:docs/2026',
                'Role:member',
            ]);
        });

        it('should follow the cables up', () => {
            expect([...traceNode(graph(), 'Application:portal', 'up').nodes].sort()).toStrictEqual([
                '@ada',
                '@bea',
                'Application:portal',
                'Group:acme',
                'Role:member',
            ]);
        });

        it('should only let through a gate what enters by its relation', () => {
            const gated = graph([
                'Group:acme#members_user@ada',
                'Group:acme#owners@bea',
                'Role:boss#members_group@Group:acme#owners',
            ]);

            expect(traceNode(gated, '@ada', 'down').nodes).not.toContain('Role:boss');
            expect(traceNode(gated, '@bea', 'down').nodes).toContain('Role:boss');
            expect(traceNode(gated, 'Role:boss', 'up').nodes).not.toContain('@ada');
        });

        it('should end in a graph with loops', () => {
            const loop = graph(['Group:a#members_group@Group:b', 'Group:b#members_group@Group:a']);

            expect(traceNode(loop, 'Group:a', 'down').nodes.size).toBe(2);
        });
    });

    describe('traceEdge', () => {
        it('should have who goes through the cable and where it ends up', () => {
            const whole = graph();
            const edge = whole.edges.find(({ source }) => source === 'Role:member')!;

            expect([...traceEdge(whole, edge).nodes].sort()).toStrictEqual([
                '@ada',
                '@bea',
                'Application:portal',
                'Group:acme',
                'Role:member',
            ]);
        });
    });

    describe('tracePath', () => {
        it('should be empty when there is no way', () => {
            expect(tracePath(graph(), 'Application:portal', '@ada').edges.size).toBe(0);
        });

        it('should have only what is between both', () => {
            expect([...tracePath(graph(), '@ada', 'Application:portal').nodes].sort()).toStrictEqual([
                '@ada',
                'Application:portal',
                'Group:acme',
                'Role:member',
            ]);
        });
    });

    describe('joinTraces', () => {
        it('should have what is in any of them', () => {
            const joined = joinTraces(
                { nodes: new Set(['a']), edges: new Set(['1']) },
                { nodes: new Set(['a', 'b']), edges: new Set() },
            );

            expect(joined).toStrictEqual({ nodes: new Set(['a', 'b']), edges: new Set(['1']) });
        });
    });
});
