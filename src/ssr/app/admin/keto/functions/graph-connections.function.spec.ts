import { KetoNamespace } from '@package';

import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';

import { buildGraph } from './build-graph.function';
import { foldGraph } from './fold-graph.function';
import { graphConnections } from './graph-connections.function';

describe('graphConnections', () => {
    const connect = (source: string, target: string, model: KetoNamespace[] = getGraphNamespaces(), texts?: string[]) => {
        const graph = buildGraph(getGraphTuples(texts), model);
        const node = (key: string) => graph.nodes.find((other) => other.key === key)!;

        return graphConnections(graph, model, node(source), node(target));
    };

    it('should have nowhere to plug a node in itself or in a person', () => {
        expect(connect('Group:acme', 'Group:acme')).toStrictEqual([]);
        expect(connect('Group:acme', '@ada')).toStrictEqual([]);
    });

    it('should have nowhere when the model does not accept it', () => {
        expect(connect('@ada', 'Application:portal')).toStrictEqual([]);
    });

    it('should not repeat the tuples there are', () => {
        expect(connect('@bea', 'Resource:docs/2026').map(({ relation }) => relation)).toStrictEqual(['viewers_user']);
    });

    it('should not plug a folded node: its tuples are of its members', () => {
        const texts = Array.from({ length: 5 }, (_, index) => `Group:acme#members_user@${index}`);
        const model = getGraphNamespaces();
        const graph = foldGraph(buildGraph(getGraphTuples([...texts, 'Group:other#members_user@ada']), model), new Set());
        const fold = graph.nodes.find(({ members }) => members.length)!;
        const other = graph.nodes.find(({ key }) => key === 'Group:other')!;

        expect(graphConnections(graph, model, fold, other)).toStrictEqual([]);
    });

    it('should write a person as a subject id and an object as a subject set', () => {
        expect(connect('@ada', 'Role:member')).toStrictEqual([
            {
                relation: 'members_user',
                tuple: { namespace: 'Role', object: 'member', relation: 'members_user', subjectId: 'ada' },
                loop: false,
            },
        ]);
        expect(connect('Group:acme', 'Resource:docs/2026')[0].tuple).toStrictEqual({
            namespace: 'Resource',
            object: 'docs/2026',
            relation: 'viewers_group',
            subjectSet: { namespace: 'Group', object: 'acme', relation: '' },
        });
    });

    it('should write the relation of the subject the model asks for', () => {
        const model: KetoNamespace[] = [
            { name: 'Group', relations: [{ name: 'members', subjects: [] }], permissions: [] },
            {
                name: 'Doc',
                relations: [{ name: 'viewers', subjects: [{ namespace: 'Group', relation: 'members' }] }],
                permissions: [],
            },
        ];
        const [connection] = connect('Group:acme', 'Doc:a', model, ['Group:acme#members@ada', 'Doc:a#owners@ada']);

        expect(connection.tuple.subjectSet).toStrictEqual({ namespace: 'Group', object: 'acme', relation: 'members' });
    });

    it('should warn when it would close a loop', () => {
        const texts = ['Group:a#members_group@Group:b'];

        expect(connect('Group:a', 'Group:b', getGraphNamespaces(), texts)).toMatchObject([
            { relation: 'members_group', loop: true },
        ]);
    });

    it('should offer the relations in use when there is no model', () => {
        const texts = ['Group:a#members@ada', 'Group:b#owners@bea'];

        expect(connect('@ada', 'Group:b', [], texts).map(({ relation }) => relation)).toStrictEqual(['members', 'owners']);
    });
});
