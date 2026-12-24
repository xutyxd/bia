import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';

import { GRAPH_SIZE } from '../consts/graph-size.const';

import { buildGraph } from './build-graph.function';
import { layoutGraph, nodeHeight, portOffset } from './layout-graph.function';

describe('layoutGraph', () => {
    const graph = (texts?: string[]) => buildGraph(getGraphTuples(texts), getGraphNamespaces());
    const node = (key: string) => graph().nodes.find((other) => other.key === key)!;

    describe('nodeHeight', () => {
        it('should be only the header when it has nothing else', () => {
            expect(nodeHeight(node('@ada'))).toBe(GRAPH_SIZE.header);
        });

        it('should make room for the ports and the permissions, two in a row', () => {
            const { header, port, light, padding } = GRAPH_SIZE;

            expect(nodeHeight(node('Application:portal'))).toBe(header + port + light + padding * 4);
        });
    });

    describe('portOffset', () => {
        it('should be the header without a relation, or with one that is not there', () => {
            expect(portOffset(node('Group:acme'))).toBe(GRAPH_SIZE.header / 2);
            expect(portOffset(node('Group:acme'), 'unknown')).toBe(GRAPH_SIZE.header / 2);
        });

        it('should be the middle of the row of the relation', () => {
            const { header, port, padding } = GRAPH_SIZE;

            expect(portOffset(node('Resource:docs/2026'), 'parents')).toBe(header + padding + port * 1.5);
        });
    });

    describe('layoutGraph', () => {
        it('should have nothing to draw without nodes', () => {
            const { boxes, cables, sections } = layoutGraph(graph([]));

            expect([boxes.size, cables.size, sections.length]).toStrictEqual([0, 0, 0]);
        });

        it('should always draw the same', () => {
            expect(layoutGraph(graph())).toStrictEqual(layoutGraph(graph()));
        });

        it('should place every node inside, without overlapping', () => {
            const { boxes, width, height } = layoutGraph(graph());
            const all = [...boxes.values()];

            expect(boxes.size).toBe(graph().nodes.length);
            all.forEach((box, index) => {
                expect(box.x + GRAPH_SIZE.width).toBeLessThan(width);
                expect(box.y + box.height).toBeLessThan(height);
                all.slice(index + 1)
                    .filter(({ x }) => x === box.x)
                    .forEach(({ y, height: other }) => expect(y >= box.y + box.height || y + other <= box.y).toBe(true));
            });
        });

        it('should tell the story from left to right', () => {
            const { boxes, sections } = layoutGraph(graph());

            expect(sections.map(({ kind }) => kind)).toStrictEqual(['who', 'via', 'what']);
            expect(boxes.get('@ada')!.x).toBeLessThan(boxes.get('Group:acme')!.x);
            expect(boxes.get('Role:member')!.x).toBeLessThan(boxes.get('Application:portal')!.x);
        });

        it('should start and end each cable in its jacks', () => {
            const whole = graph();
            const { boxes, cables } = layoutGraph(whole);

            whole.edges.forEach((edge) => {
                const numbers = cables.get(edge.key)!.path.match(/-?[\d.]+/g)!.map(Number);
                const [source, target] = [boxes.get(edge.source)!, boxes.get(edge.target)!];
                const targetNode = whole.nodes.find(({ key }) => key === edge.target)!;

                expect(numbers[0]).toBeCloseTo(source.x + GRAPH_SIZE.width, 0);
                expect(numbers[1]).toBeCloseTo(source.y + GRAPH_SIZE.header / 2, 0);
                expect(numbers.at(-2)).toBeCloseTo(target.x, 0);
                expect(numbers.at(-1)).toBeCloseTo(target.y + portOffset(targetNode, edge.relation), 0);
            });
        });

        it('should untangle what can be untangled', () => {
            // In alphabetical order, each person would cross all the others
            const texts = ['a', 'b', 'c', 'd'].map((name, index) => `Group:g${9 - index}#members_user@${name}`);
            const { boxes } = layoutGraph(
                graph([...texts, ...['g9', 'g8', 'g7', 'g6'].map((name) => `Role:all#members_group@Group:${name}`)]),
            );
            const order = (keys: string[]) => keys.sort((one, other) => boxes.get(one)!.y - boxes.get(other)!.y);

            expect(order(['@a', '@b', '@c', '@d']).map((key) => key.slice(1))).toStrictEqual(
                order(['Group:g9', 'Group:g8', 'Group:g7', 'Group:g6']).map((key) => 'abcd'[9 - Number(key.at(-1))]),
            );
        });

        it('should draw apart what has nothing to do with each other', () => {
            const { boxes } = layoutGraph(
                graph(['Group:a#members_user@ada', 'Group:a#members_user@bea', 'Group:b#members_user@cid']),
            );
            const end = Math.max(...['@ada', '@bea', 'Group:a'].map((key) => boxes.get(key)!.y + boxes.get(key)!.height));

            expect(Math.min(boxes.get('@cid')!.y, boxes.get('Group:b')!.y)).toBeGreaterThan(end);
        });

        it('should bring a loop back below its nodes', () => {
            const loop = graph(['Group:a#members_group@Group:b', 'Group:b#members_group@Group:a']);
            const { boxes, cables } = layoutGraph(loop);
            const back = cables.get(loop.edges.find((edge) => edge.loop)!.key)!;
            const bottoms = [...boxes.values()].map(({ y, height }) => y + height);

            expect(back.middle.y).toBeGreaterThan(Math.max(...bottoms));
        });
    });
});
