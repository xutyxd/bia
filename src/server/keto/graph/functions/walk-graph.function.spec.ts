import { RelationTuple } from '../../../../package';

import { ITupleSource } from '../interfaces';

import { nodeKey, objectOf, subjectOf, walkGraph } from './walk-graph.function';

const LIMITS = { tuples: 100, nodes: 100 };

const group = (object: string, member: string): RelationTuple => ({
    namespace: 'Group',
    object,
    relation: 'members_group',
    subjectSet: { namespace: 'Group', object: member, relation: '' },
});
const user = (object: string, subjectId: string): RelationTuple => ({
    namespace: 'Group',
    object,
    relation: 'members_user',
    subjectId,
});

function sourceOf(tuples: RelationTuple[], truncated = false) {
    return {
        into: vi.fn<ITupleSource['into']>(async (node) => ({
            tuples: tuples.filter((tuple) => nodeKey(objectOf(tuple)) === nodeKey(node)),
            truncated,
        })),
        from: vi.fn<ITupleSource['from']>(async (node) => ({
            tuples: tuples.filter((tuple) => nodeKey(subjectOf(tuple)) === nodeKey(node)),
            truncated,
        })),
    };
}

describe('walkGraph', () => {
    it('should answer nothing around a node without tuples', async () => {
        const graph = await walkGraph(sourceOf([]), { namespace: 'Group', object: 'devs' }, LIMITS);

        expect(graph).toStrictEqual({ tuples: [], truncated: false });
    });

    it('should bring what leads to the node and what it leads to, and nothing else', async () => {
        const tuples = [user('devs', 'ada'), group('staff', 'devs'), group('company', 'staff'), user('staff', 'bea')];

        const graph = await walkGraph(sourceOf(tuples), { namespace: 'Group', object: 'devs' }, LIMITS);

        expect(graph).toStrictEqual({ tuples: tuples.slice(0, 3), truncated: false });
    });

    it('should start in a subject id', async () => {
        const tuples = [user('devs', 'ada'), group('staff', 'devs'), user('devs', 'bea')];

        const graph = await walkGraph(sourceOf(tuples), { subjectId: 'ada' }, LIMITS);

        expect(graph.tuples).toStrictEqual(tuples.slice(0, 2));
    });

    it('should visit once the groups that contain each other', async () => {
        const tuples = [group('a', 'b'), group('b', 'a')];
        const source = sourceOf(tuples);

        const graph = await walkGraph(source, { namespace: 'Group', object: 'a' }, LIMITS);

        expect(graph).toStrictEqual({ tuples, truncated: false });
        expect(source.into).toHaveBeenCalledTimes(2);
        expect(source.from).toHaveBeenCalledTimes(2);
    });

    it('should stop when there are too many tuples', async () => {
        const tuples = ['ada', 'bea', 'cai'].map((id) => user('devs', id));

        const graph = await walkGraph(
            sourceOf(tuples),
            { namespace: 'Group', object: 'devs' },
            { ...LIMITS, tuples: 2 },
        );

        expect(graph).toStrictEqual({ tuples: tuples.slice(0, 2), truncated: true });
    });

    it('should stop when there are too many nodes', async () => {
        const tuples = [group('a', 'b'), group('b', 'c'), group('c', 'd'), group('d', 'e')];
        const source = sourceOf(tuples);

        const graph = await walkGraph(source, { namespace: 'Group', object: 'a' }, { ...LIMITS, nodes: 2 });

        expect(graph).toStrictEqual({ tuples: tuples.slice(0, 2), truncated: true });
    });

    it('should not count the subjects as nodes to visit', async () => {
        const tuples = [...['ada', 'bea', 'cai'].map((id) => user('devs', id)), group('devs', 'ops')];

        const graph = await walkGraph(
            sourceOf(tuples),
            { namespace: 'Group', object: 'devs' },
            { ...LIMITS, nodes: 2 },
        );

        expect(graph).toStrictEqual({ tuples, truncated: false });
    });

    it('should say when the source did not bring everything', async () => {
        const graph = await walkGraph(sourceOf([user('devs', 'ada')], true), { subjectId: 'ada' }, LIMITS);

        expect(graph.truncated).toBe(true);
    });
});
